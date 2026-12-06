import { BLOCK_MARGIN, BLOCK_PIXELS, NO_DATA, TILE, blockBox, blockKeys, cloudiness, drawnCloud, latOf, lonOf, lookupCloud, ringFade, sharpCover, storedPixel, tileBox, tileSpot, tileTouchesRing, worldAt } from './cloudMath.js'
import { PROTOCOL, SHARP_LAYER, WORLD_LAYER, mapUrl, readCloudUrl } from './cloudUrls.js'



// SETTINGS

const KEEP_TILES = 600
const KEEP_BLOCKS = 80
const SPOT_ZOOM = 8
const OPACITY = 0.9
const SNOW = '#b9ade4'

const tiles = new Map()
const ready = new Map()
const blocks = new Map()
let registered = false



// HELPERS

function keep(cache, key, value, limit) {
  cache.set(key, value)

  if (cache.size > limit) cache.delete(cache.keys().next().value)
}

function recall(cache, key) {
  if (!cache.has(key)) return undefined

  const value = cache.get(key)

  cache.delete(key)
  cache.set(key, value)

  return value
}

function forget(cache, key, made) {
  if (cache.get(key) === made) cache.delete(key)
}

const tileKey = (frame, z, x, y) => `${frame.time}|${frame.world}|${frame.worldNext}|${frame.sharp ? 1 : 0}|${z}|${x}|${y}`

async function encode(canvas) {
  const blob = await canvas.convertToBlob({ type: 'image/png' })

  return blob.arrayBuffer()
}

function snowColor() {
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--snow').trim()
  const n = parseInt((/^#[0-9a-f]{6}$/i.test(hex) ? hex : SNOW).slice(1), 16)

  return [n >> 16, (n >> 8) & 255, n & 255]
}

async function photoPixels(url, width, height) {
  const answer = await fetch(url)

  if (!answer.ok) return null

  const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })

  context.drawImage(await createImageBitmap(await answer.blob()), 0, 0)

  return context.getImageData(0, 0, width, height).data
}



// WORLD BLOCKS

function worldBlock(time, bz, bx, by) {
  const key = `${time}|${bz}|${bx}|${by}`

  const cached = recall(blocks, key)

  if (cached) return cached

  const place = blockBox(bz, bx, by)
  const [west, south, east, north] = place.outer
  const width = Math.round(BLOCK_PIXELS * (1 + 2 * BLOCK_MARGIN))
  const height = Math.round((width * (north - south)) / (east - west))

  const made = (async () => {
    const pixels = await photoPixels(mapUrl(WORLD_LAYER, time, place.outer, width, height), width, height)

    if (!pixels) return null

    const clouds = new Uint8Array(width * height)

    for (let i = 0; i < width * height; i++) clouds[i] = pixels[i * 4 + 3] > 0 ? Math.round(cloudiness(pixels[i * 4]) * 254) : NO_DATA

    return { ...place, width, height, clouds }
  })().then(found => {
    if (!found) forget(blocks, key, made)

    return found
  }, () => {
    forget(blocks, key, made)

    return null
  })

  keep(blocks, key, made, KEEP_BLOCKS)

  return made
}

async function blocksFor(time, z, box) {
  const wanted = blockKeys(z, box)
  const found = (await Promise.all(wanted.map(({ bz, bx, by }) => worldBlock(time, bz, bx, by)))).filter(Boolean)

  return { list: found, whole: found.length === wanted.length }
}



// CLOUDS

async function readTile(z, x, y, frame) {
  const box = tileBox(z, x, y)
  const cover = frame.sharp ? sharpCover(z, x, y) : 'none'
  const nothing = { list: [], whole: true }
  const worlds = () => Promise.all([blocksFor(frame.world, z, box), frame.worldNext ? blocksFor(frame.worldNext, z, box) : nothing])
  const lookup = cover === 'none' ? null : photoPixels(mapUrl(SHARP_LAYER, frame.time, box), TILE, TILE).catch(() => null)
  let sharp = null
  let world = nothing
  let worldNext = nothing

  if (cover === 'none') [world, worldNext] = await worlds()
  else if (cover === 'edge') [sharp, [world, worldNext]] = await Promise.all([lookup, worlds()])
  else {
    sharp = await lookup

    if (!sharp) [world, worldNext] = await worlds()
  }

  const allSharp = cover === 'all' && sharp !== null
  const clouds = new Uint8Array(TILE * TILE)

  for (let py = 0; py < TILE; py++) {
    const my = box[3] - ((py + 0.5) / TILE) * (box[3] - box[1])
    const lat = latOf(my)

    for (let px = 0; px < TILE; px++) {
      const i = py * TILE + px
      const mx = box[0] + ((px + 0.5) / TILE) * (box[2] - box[0])
      const now = world.list.length ? worldAt(world.list, mx, my) : null
      const later = worldNext.list.length ? worldAt(worldNext.list, mx, my) ?? now : now
      const close = sharp && sharp[i * 4 + 3] > 0 ? cloudiness(sharp[i * 4]) : null

      clouds[i] = storedPixel({ close, now, later, blend: frame.blend, lat, lon: lonOf(mx), allSharp })
    }
  }

  return { clouds, whole: (cover === 'none' || sharp !== null) && world.whole && worldNext.whole }
}

function cloudTile(z, x, y, frame) {
  const key = tileKey(frame, z, x, y)
  const done = recall(ready, key)

  if (done) return Promise.resolve(done)

  const pending = recall(tiles, key)

  if (pending) return pending

  const made = readTile(z, x, y, frame).then(({ clouds, whole }) => {
    if (whole) keep(ready, key, clouds, KEEP_TILES)
    else forget(tiles, key, made)

    return clouds
  }, error => {
    forget(tiles, key, made)
    throw error
  })

  keep(tiles, key, made, KEEP_TILES)

  return made
}

export function cloudinessAt(frame, lon, lat) {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180
  const clamped = Math.min(Math.max(lat, -85.05), 85.05)

  for (let z = SPOT_ZOOM; z >= 0; z--) {
    const { x, y, index } = tileSpot(z, wrapped, clamped)
    const clouds = ready.get(tileKey(frame, z, x, y))

    if (clouds) return lookupCloud(clouds[index], lat, wrapped)
  }

  return null
}



// PAINT

async function paintTile(z, x, y, frame, near) {
  const canvas = new OffscreenCanvas(TILE, TILE)
  const context = canvas.getContext('2d')

  if (!near || tileTouchesRing(near, z, x, y)) {
    const clouds = await cloudTile(z, x, y, frame)
    const box = tileBox(z, x, y)
    const [red, green, blue] = snowColor()
    const image = new ImageData(TILE, TILE)

    for (let py = 0; py < TILE; py++) {
      const latitude = latOf(box[3] - ((py + 0.5) / TILE) * (box[3] - box[1]))

      for (let px = 0; px < TILE; px++) {
        const i = py * TILE + px
        const edge = near ? ringFade(near, { latitude, longitude: lonOf(box[0] + ((px + 0.5) / TILE) * (box[2] - box[0])) }) : 1

        image.data[i * 4] = red
        image.data[i * 4 + 1] = green
        image.data[i * 4 + 2] = blue
        image.data[i * 4 + 3] = Math.round(drawnCloud(clouds[i]) * OPACITY * edge * 255)
      }
    }

    context.putImageData(image, 0, 0)
  }

  return encode(canvas)
}



// PROTOCOL

export function registerCloudTiles(maplibregl) {
  if (registered) return

  registered = true
  maplibregl.addProtocol(PROTOCOL, async ({ url }) => {
    const { z, x, y, frame, near } = readCloudUrl(url)

    return { data: await paintTile(z, x, y, frame, near) }
  })
}
