import { TILE, allAround, blurLight, paintSteps, stepAt, stepsFromPixels, tilePoint } from './lightSteps.js'
import { PROTOCOL, readTileUrl } from './lightUrls.js'



// SETTINGS

const NIGHT_LIGHTS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8'
const SPOT_ZOOM = 7
const KEEP = 256
const BLUR = { local: [0.11, 0.8, 40], wide: [0.44, 3.2, 84] }
const TINT = { normal: 'rgb(36 31 94 / 0.55)', red: 'rgb(70 12 10 / 0.55)' }

const images = new Map()
const steps = new Map()
let registered = false



// HELPERS

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

function remember(cache, key, made) {
  cache.set(key, made.then(found => {
    if (!found) cache.delete(key)
    return found
  }))

  if (cache.size > KEEP) cache.delete(cache.keys().next().value)

  return cache.get(key)
}

async function encode(canvas) {
  const blob = await canvas.convertToBlob({ type: 'image/png' })

  return blob.arrayBuffer()
}



// NIGHT LIGHTS

function nightLights(z, x, y) {
  const n = 2 ** z

  if (y < 0 || y >= n) return Promise.resolve(null)

  const wrapped = ((x % n) + n) % n
  const key = `${z}/${wrapped}/${y}`

  if (images.has(key)) return images.get(key)

  const made = fetch(`${NIGHT_LIGHTS}/${z}/${y}/${wrapped}.png`)
    .then(response => (response.ok ? response.blob() : null))
    .then(blob => (blob ? createImageBitmap(blob) : null))
    .catch(() => null)

  return remember(images, key, made)
}



// STEPS

function softened(sharp, blur) {
  const shrink = 2 ** clamp(Math.floor(Math.log2(blur / 3)), 0, 3)
  const side = (TILE * 3) / shrink
  const small = new OffscreenCanvas(side, side)
  const smallPen = small.getContext('2d', { willReadFrequently: true })
  const soft = new OffscreenCanvas(TILE * 3, TILE * 3)
  const softPen = soft.getContext('2d', { willReadFrequently: true })

  smallPen.imageSmoothingQuality = 'high'
  smallPen.drawImage(sharp, 0, 0, side, side)
  smallPen.putImageData(new ImageData(blurLight(smallPen.getImageData(0, 0, side, side).data, side, blur / shrink), side, side), 0, 0)
  softPen.imageSmoothingQuality = 'high'
  softPen.drawImage(small, 0, 0, TILE * 3, TILE * 3)

  return softPen.getImageData(TILE, TILE, TILE, TILE).data
}

async function makeSteps(z, x, y) {
  const around = await Promise.all([-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => nightLights(z, x + dx, y + dy))))

  if (!allAround(around, z, y)) return null

  const sharp = new OffscreenCanvas(TILE * 3, TILE * 3)
  const sharpPen = sharp.getContext('2d', { willReadFrequently: true })

  around.forEach((image, i) => image && sharpPen.drawImage(image, (i % 3) * TILE, Math.floor(i / 3) * TILE))

  const [local, wide] = [BLUR.local, BLUR.wide].map(([size, low, high]) => softened(sharp, clamp(size * 2 ** z, low, high)))

  return stepsFromPixels(local, wide, sharpPen.getImageData(TILE, TILE, TILE, TILE).data)
}

function buildSteps(z, x, y) {
  const key = `${z}/${x}/${y}`

  return steps.get(key) ?? remember(steps, key, makeSteps(z, x, y))
}

export async function skyStepAt(lon, lat) {
  const { x, y, px, py } = tilePoint(lon, lat, SPOT_ZOOM)

  return stepAt(await buildSteps(SPOT_ZOOM, x, y), px, py)
}



// TILES

async function nightTile(z, x, y, light) {
  const image = await nightLights(z, x, y)
  const canvas = new OffscreenCanvas(TILE, TILE)
  const pen = canvas.getContext('2d', { willReadFrequently: light === 'red' })

  if (!image) return encode(canvas)

  pen.drawImage(image, 0, 0)
  pen.globalCompositeOperation = 'screen'
  pen.fillStyle = TINT[light] ?? TINT.normal
  pen.fillRect(0, 0, TILE, TILE)

  if (light === 'red') {
    const picture = pen.getImageData(0, 0, TILE, TILE)
    const pixels = picture.data

    for (let i = 0; i < pixels.length; i += 4) {
      const k = Math.pow((0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255, 0.85)

      pixels[i] = 255 * k
      pixels[i + 1] = 143 * k
      pixels[i + 2] = 112 * k
    }

    pen.putImageData(picture, 0, 0)
  }

  return encode(canvas)
}

async function stepsTile(z, x, y, light) {
  const found = await buildSteps(z, x, y)
  const canvas = new OffscreenCanvas(TILE, TILE)

  if (found) canvas.getContext('2d').putImageData(new ImageData(paintSteps(found, light), TILE, TILE), 0, 0)

  return encode(canvas)
}



// PROTOCOL

export function registerLightTiles(maplibregl) {
  if (registered) return

  registered = true
  maplibregl.addProtocol(PROTOCOL, async ({ url }) => {
    const { kind, z, x, y, light } = readTileUrl(url)
    const paint = kind === 'steps' ? stepsTile : nightTile

    return { data: await paint(z, x, y, light) }
  })
}
