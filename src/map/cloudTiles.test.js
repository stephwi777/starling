import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as math from './cloudMath.js'
import { cloudinessAt, gapsVersion, photoHasGaps, registerCloudTiles, watchGaps } from './cloudTiles.js'
import { cloudTileUrl } from './cloudUrls.js'
import { ST_LOUIS } from './cloudFixtures.js'
import { WAIT_MS } from '../fetchWithin.js'

vi.mock('./cloudMath.js', async original => {
  const real = await original()

  return { ...real, ringFade: vi.fn(real.ringFade) }
})



// FAKE BROWSER

const CENTER = (128 * 256 + 128) * 4 + 3
const painted = []
const failing = new Set()
let handler = null

class FakeCanvas {
  constructor(width, height) {
    this.width = width
    this.height = height
  }

  getContext() {
    const canvas = this

    return {
      drawImage(bitmap) {
        canvas.source = bitmap
      },
      getImageData(left, top, width, height) {
        const data = new Uint8ClampedArray(width * height * 4)

        for (let i = 0; i < width * height; i++) {
          data[i * 4] = canvas.source.gray
          data[i * 4 + 3] = 255
        }

        return { data }
      },
      putImageData(image) {
        painted.push(image)
      },
    }
  }

  async convertToBlob() {
    return { arrayBuffer: async () => new ArrayBuffer(0) }
  }
}

class FakeImage {
  constructor(width, height) {
    this.width = width
    this.height = height
    this.data = new Uint8ClampedArray(width * height * 4)
  }
}

const photoTime = url => Date.parse(new URL(url).searchParams.get('time'))

const answer = url => (failing.has(photoTime(url)) ? { ok: false } : { ok: true, blob: async () => ({ gray: 230 }) })

const aborted = () => new DOMException('The tile was panned away.', 'AbortError')

function heldFetch() {
  const held = []

  vi.stubGlobal('fetch', vi.fn((url, { signal } = {}) => new Promise((resolve, reject) => {
    held.push({ signal, release: () => resolve(answer(url)) })
    signal?.addEventListener('abort', () => reject(aborted()))
  })))

  return held
}

const tileUrl = (frame, z, x, y, near = null) => cloudTileUrl(frame, { near, light: 'off' }).replace('{z}/{x}/{y}', `${z}/${x}/${y}`)

const frameAt = (time, more = {}) => ({ time, world: time, worldNext: null, blend: 0, sharp: false, ...more })

const settle = () => new Promise(resolve => setTimeout(resolve, 20))

beforeEach(() => {
  painted.length = 0
  failing.clear()
  vi.stubGlobal('OffscreenCanvas', FakeCanvas)
  vi.stubGlobal('ImageData', FakeImage)
  vi.stubGlobal('createImageBitmap', async blob => blob)
  vi.stubGlobal('document', { documentElement: {} })
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
  vi.stubGlobal('fetch', vi.fn(async url => answer(url)))
  registerCloudTiles({ addProtocol: (name, load) => (handler ??= load) })
})

afterEach(() => {
  vi.useRealTimers()
})



// FAILED PHOTOS

test('a world photo that loads paints cloud and reads as cloudy', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 1))

  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(painted.at(-1).data[CENTER]).toBeGreaterThan(200)
  expect(cloudinessAt(frame, ST_LOUIS.longitude, ST_LOUIS.latitude)).toBe(1)
})

test('a world photo that fails to load paints nothing and reads as unknown, not clear', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 2), { worldNext: Date.UTC(2026, 11, 6, 3), blend: 0.5 })

  failing.add(frame.world)
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(painted.at(-1).data[CENTER]).toBe(0)
  expect(cloudinessAt(frame, ST_LOUIS.longitude, ST_LOUIS.latitude)).toBe(null)
})

test('a next world photo that fails to load also paints nothing in between photos', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 4), { worldNext: Date.UTC(2026, 11, 6, 5), blend: 0.5 })

  failing.add(frame.worldNext)
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(painted.at(-1).data[CENTER]).toBe(0)
  expect(cloudinessAt(frame, ST_LOUIS.longitude, ST_LOUIS.latitude)).toBe(null)
})

test('a world photo that never answers gives up after the time limit and paints nothing, as unknown', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 11))

  vi.useFakeTimers()
  heldFetch()

  const tile = handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  await vi.advanceTimersByTimeAsync(WAIT_MS)
  await tile

  expect(painted.at(-1).data[CENTER]).toBe(0)
  expect(photoHasGaps(frame)).toBe(true)
})

test('a failed world photo is asked for again next time instead of being kept as failed', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 6))

  failing.add(frame.world)
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())
  failing.clear()
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(painted.at(-1).data[CENTER]).toBeGreaterThan(200)
  expect(cloudinessAt(frame, ST_LOUIS.longitude, ST_LOUIS.latitude)).toBe(1)
})



// GAPS

test('a world photo that fails to load marks its photo as having a gap, and tells whoever is watching', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 7))
  const heard = vi.fn()
  const stop = watchGaps(heard)
  const before = gapsVersion()

  failing.add(frame.world)
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())
  stop()

  expect(photoHasGaps(frame)).toBe(true)
  expect(photoHasGaps(frameAt(Date.UTC(2026, 11, 6, 8)))).toBe(false)
  expect(heard).toHaveBeenCalled()
  expect(gapsVersion()).not.toBe(before)
})

test('a gap counts only while its tile is one the visitor can see', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 12))

  failing.add(frame.world)
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(photoHasGaps(frame, tile => tile === '6/15/24')).toBe(true)
  expect(photoHasGaps(frame, tile => tile === '6/40/24')).toBe(false)
})

test('the gap clears once that tile loads whole', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 9))

  failing.add(frame.world)
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())
  failing.clear()
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(photoHasGaps(frame)).toBe(false)
})

test('a photo that loads whole has no gap', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 10))

  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(photoHasGaps(frame)).toBe(false)
})



// PANNED AWAY

test('a tile panned away stops its photo downloads and paints nothing', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 7))
  const held = heldFetch()
  const stop = new AbortController()
  const asked = handler({ url: tileUrl(frame, 6, 15, 24) }, stop)

  await settle()
  expect(held.length).toBeGreaterThan(0)
  stop.abort()

  await expect(Promise.race([asked, settle().then(() => 'still working')])).rejects.toThrow()
  expect(held.every(({ signal }) => signal?.aborted)).toBe(true)
  expect(painted).toHaveLength(0)
})

test('a cancelled download is not kept as failed: the tile paints cloud when asked again', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 8))
  const stop = new AbortController()

  heldFetch()
  const asked = handler({ url: tileUrl(frame, 6, 15, 24) }, stop).catch(() => 'cancelled')

  await settle()
  stop.abort()
  await asked
  vi.stubGlobal('fetch', vi.fn(async url => answer(url)))
  await handler({ url: tileUrl(frame, 6, 15, 24) }, new AbortController())

  expect(painted.at(-1).data[CENTER]).toBeGreaterThan(200)
  expect(cloudinessAt(frame, ST_LOUIS.longitude, ST_LOUIS.latitude)).toBe(1)
})

test('a photo shared with a tile still on screen keeps downloading when its neighbour is panned away', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 9))
  const held = heldFetch()
  const stop = new AbortController()
  const gone = handler({ url: tileUrl(frame, 6, 15, 24) }, stop).catch(() => 'cancelled')
  const kept = handler({ url: tileUrl(frame, 6, 16, 24) }, new AbortController())

  await settle()
  stop.abort()
  await gone

  expect(held.some(({ signal }) => signal?.aborted)).toBe(false)
  held.forEach(({ release }) => release())
  await kept
  expect(painted.at(-1).data[CENTER]).toBeGreaterThan(200)
})



// RING FADE

test('a tile wholly inside the ring skips the per-pixel ring fade', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 10))
  const { x, y } = math.tileSpot(10, ST_LOUIS.longitude, ST_LOUIS.latitude)

  math.ringFade.mockClear()
  await handler({ url: tileUrl(frame, 10, x, y, ST_LOUIS) }, new AbortController())

  expect(math.ringFade).not.toHaveBeenCalled()
  expect(painted.at(-1).data[CENTER]).toBeGreaterThan(200)
})

test('a tile across the ring edge still fades pixel by pixel', async () => {
  const frame = frameAt(Date.UTC(2026, 11, 6, 11))

  math.ringFade.mockClear()
  await handler({ url: tileUrl(frame, 6, 15, 24, ST_LOUIS) }, new AbortController())

  expect(math.ringFade).toHaveBeenCalled()
})
