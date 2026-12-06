import { NIGHT_LIGHTS, STEPS_MAX_ZOOM, TILE, ancestorSquare, borderedSquare, paintSteps, smoothSteps, stepAt, stepTileUrl, stepsFromGray, tilePoint } from './lightSteps.js'
import { PROTOCOL, readTileUrl } from './lightUrls.js'



// SETTINGS

const SPOT_ZOOM = STEPS_MAX_ZOOM
const KEEP = 256
const TINT = { normal: 'rgb(36 31 94 / 0.55)', red: 'rgb(70 12 10 / 0.55)' }

const images = new Map()
const steps = new Map()
let registered = false



// HELPERS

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

async function readSteps(z, x, y) {
  const url = stepTileUrl(import.meta.env.BASE_URL, z, x, y)

  if (!url) return null

  try {
    const response = await fetch(url)

    if (!response.ok) return null

    const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })

    try {
      const canvas = new OffscreenCanvas(TILE, TILE)
      const pen = canvas.getContext('2d', { willReadFrequently: true })

      pen.drawImage(image, 0, 0, TILE, TILE)

      return stepsFromGray(pen.getImageData(0, 0, TILE, TILE).data)
    } finally {
      image.close()
    }
  } catch {
    return null
  }
}

function buildSteps(z, x, y) {
  const key = `${z}/${x}/${y}`

  return steps.get(key) ?? remember(steps, key, readSteps(z, x, y))
}

async function closeSteps(z, x, y) {
  const { x: ax, y: ay, left, top, side } = ancestorSquare(z, x, y)
  const n = 2 ** STEPS_MAX_ZOOM
  const across = [...new Set([left === 0 ? -1 : 0, 0, left + side === TILE ? 1 : 0])]
  const down = [...new Set([top === 0 ? -1 : 0, 0, top + side === TILE ? 1 : 0])]
  const tiles = new Map()

  await Promise.all(down.flatMap(dy => across.map(async dx => tiles.set(`${dx},${dy}`, await buildSteps(STEPS_MAX_ZOOM, (((ax + dx) % n) + n) % n, ay + dy)))))

  if (!tiles.get('0,0')) return null

  return smoothSteps(borderedSquare((dx, dy) => tiles.get(`${dx},${dy}`) ?? null, left, top, side), side)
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
  const found = z > STEPS_MAX_ZOOM ? await closeSteps(z, x, y) : await buildSteps(z, x, y)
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
