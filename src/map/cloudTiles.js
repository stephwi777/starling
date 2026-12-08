import { BLOCK_MARGIN, BLOCK_PIXELS, NO_DATA, TILE, blockBox, blockKeys, cloudiness, drawnCloud, latOf, lonOf, lookupCloud, ringFade, sharpCover, storedPixel, tileBox, tileInsideRing, tileSpot, tileTouchesRing, worldAt } from './cloudMath.js'
import { PROTOCOL, SHARP_LAYER, WORLD_LAYER, mapUrl, readCloudUrl } from './cloudUrls.js'
import { fetchWithin } from '../fetchWithin.js'



// SETTINGS

const KEEP_TILES = 600
const KEEP_BLOCKS = 80
const KEEP_GAPS = 40
const SPOT_ZOOM = 8
const OPACITY = 0.9
const SNOW = '#b9ade4'

const tiles = new Map()
const ready = new Map()
const blocks = new Map()
const gaps = new Map()
const watchers = new Set()
let gapChanges = 0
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

const photoKey = frame => `${frame.time}|${frame.world}|${frame.worldNext}|${frame.sharp ? 1 : 0}`

const tileKey = (frame, z, x, y) => `${photoKey(frame)}|${z}|${x}|${y}`

async function encode(canvas) {
  const blob = await canvas.convertToBlob({ type: 'image/png' })

  return blob.arrayBuffer()
}

function snowColor() {
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--snow').trim()
  const n = parseInt((/^#[0-9a-f]{6}$/i.test(hex) ? hex : SNOW).slice(1), 16)

  return [n >> 16, (n >> 8) & 255, n & 255]
}

function photoPixels(url, width, height, signal) {
  return fetchWithin(url, async answer => {
    if (!answer.ok) return null

    const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })

    context.drawImage(await createImageBitmap(await answer.blob()), 0, 0)

    return context.getImageData(0, 0, width, height).data
  }, { signal })
}



// GAPS

function noteGap(frame, tile, gap) {
  const key = photoKey(frame)
  const known = gaps.get(key) ?? new Set()

  if (gap === known.has(tile)) return

  if (gap) known.add(tile)
  else known.delete(tile)

  gaps.delete(key)
  if (known.size) keep(gaps, key, known, KEEP_GAPS)

  gapChanges += 1
  watchers.forEach(heard => heard())
}

export function photoHasGaps(frame, seen = () => true) {
  return [...(gaps.get(photoKey(frame)) ?? [])].some(seen)
}

export function gapsVersion() {
  return gapChanges
}

export function watchGaps(heard) {
  watchers.add(heard)

  return () => watchers.delete(heard)
}



// SHARED WORK

function startJob(cache, key, limit, work, worth) {
  const found = recall(cache, key)

  if (found) return found

  const stop = new AbortController()
  const job = { stop, waiting: 0, done: false }

  job.promise = work(stop.signal).then(value => {
    job.done = true

    if (!worth(value)) forget(cache, key, job)

    return value
  }, error => {
    job.done = true
    forget(cache, key, job)
    throw error
  })

  keep(cache, key, job, limit)

  return job
}

function waitFor(cache, key, job, signal) {
  job.waiting += 1

  return new Promise((resolve, reject) => {
    const leave = () => {
      job.waiting -= 1

      if (job.waiting === 0 && !job.done) {
        forget(cache, key, job)
        job.stop.abort()
      }

      reject(signal.reason)
    }

    if (signal.aborted) return leave()

    signal.addEventListener('abort', leave, { once: true })
    job.promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', leave))
  })
}

function shared(cache, key, { limit, signal, worth }, work) {
  return waitFor(cache, key, startJob(cache, key, limit, work, worth), signal)
}



// WORLD BLOCKS

function worldBlock(time, bz, bx, by, signal) {
  const place = blockBox(bz, bx, by)
  const [west, south, east, north] = place.outer
  const width = Math.round(BLOCK_PIXELS * (1 + 2 * BLOCK_MARGIN))
  const height = Math.round((width * (north - south)) / (east - west))

  return shared(blocks, `${time}|${bz}|${bx}|${by}`, { limit: KEEP_BLOCKS, signal, worth: Boolean }, async stop => {
    try {
      const pixels = await photoPixels(mapUrl(WORLD_LAYER, time, place.outer, width, height), width, height, stop)

      if (!pixels) return null

      const clouds = new Uint8Array(width * height)

      for (let i = 0; i < width * height; i++) clouds[i] = pixels[i * 4 + 3] > 0 ? Math.round(cloudiness(pixels[i * 4]) * 254) : NO_DATA

      return { ...place, width, height, clouds }
    } catch {
      return null
    }
  })
}

async function blocksFor(time, z, box, signal) {
  const wanted = blockKeys(z, box)
  const found = (await Promise.all(wanted.map(({ bz, bx, by }) => worldBlock(time, bz, bx, by, signal)))).filter(Boolean)

  return { list: found, whole: found.length === wanted.length }
}



// CLOUDS

async function readTile(z, x, y, frame, signal) {
  const box = tileBox(z, x, y)
  const cover = frame.sharp ? sharpCover(z, x, y) : 'none'
  const nothing = { list: [], whole: true }
  const worlds = () => Promise.all([blocksFor(frame.world, z, box, signal), frame.worldNext ? blocksFor(frame.worldNext, z, box, signal) : nothing])
  const lookup = cover === 'none' ? null : photoPixels(mapUrl(SHARP_LAYER, frame.time, box), TILE, TILE, signal).catch(error => {
    if (signal.aborted) throw error

    return null
  })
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
  let gap = false

  for (let py = 0; py < TILE; py++) {
    const my = box[3] - ((py + 0.5) / TILE) * (box[3] - box[1])
    const lat = latOf(my)

    for (let px = 0; px < TILE; px++) {
      const i = py * TILE + px
      const mx = box[0] + ((px + 0.5) / TILE) * (box[2] - box[0])
      const now = world.list.length ? worldAt(world.list, mx, my) : null
      const next = worldNext.list.length ? worldAt(worldNext.list, mx, my) : null
      const close = sharp && sharp[i * 4 + 3] > 0 ? cloudiness(sharp[i * 4]) : null
      const lost = (!world.whole && now === null) || (!worldNext.whole && next === null && frame.blend > 0)

      clouds[i] = storedPixel({ close, now, later: next ?? now, blend: frame.blend, lat, lon: lonOf(mx), allSharp, lost })
      gap ||= lost && clouds[i] === NO_DATA
    }
  }

  return { clouds, gap, whole: (cover === 'none' || sharp !== null) && world.whole && worldNext.whole }
}

function cloudTile(z, x, y, frame, signal) {
  const key = tileKey(frame, z, x, y)
  const done = recall(ready, key)

  if (done) return Promise.resolve(done)

  return shared(tiles, key, { limit: KEEP_TILES, signal, worth: () => false }, async stop => {
    const { clouds, gap, whole } = await readTile(z, x, y, frame, stop)

    noteGap(frame, `${z}/${x}/${y}`, gap)
    if (whole) keep(ready, key, clouds, KEEP_TILES)

    return clouds
  })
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

async function paintTile(z, x, y, frame, near, signal) {
  const canvas = new OffscreenCanvas(TILE, TILE)
  const context = canvas.getContext('2d')

  if (!near || tileTouchesRing(near, z, x, y)) {
    const clouds = await cloudTile(z, x, y, frame, signal)

    signal.throwIfAborted()

    const fade = near && !tileInsideRing(near, z, x, y)
    const box = tileBox(z, x, y)
    const [red, green, blue] = snowColor()
    const image = new ImageData(TILE, TILE)

    for (let py = 0; py < TILE; py++) {
      const latitude = latOf(box[3] - ((py + 0.5) / TILE) * (box[3] - box[1]))

      for (let px = 0; px < TILE; px++) {
        const i = py * TILE + px
        const edge = fade ? ringFade(near, { latitude, longitude: lonOf(box[0] + ((px + 0.5) / TILE) * (box[2] - box[0])) }) : 1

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
  maplibregl.addProtocol(PROTOCOL, async ({ url }, abortController) => {
    const { z, x, y, frame, near } = readCloudUrl(url)

    return { data: await paintTile(z, x, y, frame, near, abortController.signal) }
  })
}
