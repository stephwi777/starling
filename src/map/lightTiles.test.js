import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { TILE, grayForStep, tilePoint } from './lightSteps.js'
import { lightTileUrl } from './lightUrls.js'
import { RETRY_WAIT, hasLightGaps, lightGapsVersion, registerLightTiles, retryLightTiles, skyStepAt, watchLightGaps } from './lightTiles.js'
import { WAIT_MS } from '../fetchWithin.js'



// HELPERS

let asked = []
let painted = []
let answer = null

function grayTile(step) {
  return { data: new Uint8ClampedArray(TILE * TILE * 4).fill(grayForStep(step)) }
}

beforeEach(() => {
  asked = []
  painted = []
  answer = async () => ({ ok: true, status: 200, blob: async () => 'png' })

  vi.stubGlobal('fetch', async (url, options) => {
    asked.push(String(url))

    return answer(url, options)
  })
  vi.stubGlobal('createImageBitmap', async () => ({ close() {} }))
  vi.stubGlobal('ImageData', function (data, width, height) {
    return { data, width, height }
  })
  vi.stubGlobal('OffscreenCanvas', function () {
    const pen = { drawImage() {}, getImageData: () => grayTile(6), putImageData: picture => painted.push(picture) }

    return { getContext: () => pen, convertToBlob: async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }) }
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

let protocol = null

registerLightTiles({ addProtocol: (name, made) => (protocol = made) })

function tileHandler() {
  return (z, x, y, kind = 'steps') => protocol({ url: lightTileUrl(kind, 'normal').replace('{z}', z).replace('{x}', x).replace('{y}', y) }, new AbortController())
}



// STEPS

test('a spot still reads its step from the zoom 7 atlas tile', async () => {
  const { x, y } = tilePoint(-104.99, 39.74, 7)

  expect(await skyStepAt(-104.99, 39.74)).toBe(6)
  expect(asked).toEqual([expect.stringMatching(new RegExp(`light/7/${x}/${y}\\.png$`))])
})

test('closer than the atlas tiles go, a tile is built from its zoom 7 tile and neighbors, smoothed and painted', async () => {
  const { data } = await tileHandler()(10, 8 * 30, 8 * 50 + 3)

  expect(data.byteLength).toBe(1)
  expect(asked.every(address => /light\/7\//.test(address))).toBe(true)
  expect(asked).toEqual(expect.arrayContaining([expect.stringMatching(/light\/7\/30\/50\.png$/), expect.stringMatching(/light\/7\/29\/50\.png$/)]))
  expect(painted).toHaveLength(1)
  expect(painted[0].width).toBe(TILE)
  expect(new Set(painted[0].data.filter((_, i) => i % 4 === 3))).toEqual(new Set([232]))
})



// FAILED DOWNLOADS

test('a spot whose atlas download stalls gives up after the time limit, so it can say unavailable', async () => {
  vi.useFakeTimers()
  answer = (url, { signal }) => new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))

  const step = skyStepAt(10.5, 45.5)
  const check = expect(step).rejects.toMatchObject({ name: 'TimeoutError' })

  await vi.advanceTimersByTimeAsync(WAIT_MS)
  await check
})

test('a light tile that fails is tried once more after a short wait, then left unpainted and noted, never painted as darkest', async () => {
  vi.useFakeTimers()
  answer = async () => { throw new TypeError('offline') }

  const paint = tileHandler()
  const tile = paint(7, 3, 4)
  const check = expect(tile).rejects.toThrow()

  await vi.advanceTimersByTimeAsync(RETRY_WAIT)
  await check

  expect(asked).toHaveLength(2)
  expect(painted).toEqual([])
  expect(hasLightGaps('steps')).toBe(true)
  expect(hasLightGaps('night')).toBe(false)

  answer = async () => ({ ok: true, status: 200, blob: async () => 'png' })
  await paint(7, 3, 4)

  expect(hasLightGaps('steps')).toBe(false)
})

test('a square with no atlas tile at all is simply empty, not a failure', async () => {
  answer = async () => ({ ok: false, status: 404 })

  const { data } = await tileHandler()(7, 5, 6)

  expect(data.byteLength).toBe(1)
  expect(hasLightGaps('steps')).toBe(false)
})

test('once a minute, failed squares still on screen are asked for again, and ones scrolled away are forgotten', async () => {
  vi.useFakeTimers()
  answer = async () => ({ ok: false, status: 503 })

  const paint = tileHandler()
  const heard = vi.fn()
  const stop = watchLightGaps(heard)
  const before = lightGapsVersion()
  const failing = [paint(7, 8, 9), paint(7, 10, 11)].map(tile => expect(tile).rejects.toThrow())

  await vi.advanceTimersByTimeAsync(RETRY_WAIT)
  await Promise.all(failing)

  const refreshed = []
  const map = { getSource: id => ({ id }), refreshTiles: (id, tiles) => refreshed.push([id, tiles]) }

  retryLightTiles(map)

  expect(refreshed).toEqual([['darkness-steps', [{ z: 7, x: 8, y: 9 }]], ['darkness-steps', [{ z: 7, x: 10, y: 11 }]]])

  const again = expect(paint(7, 8, 9)).rejects.toThrow()

  await vi.advanceTimersByTimeAsync(RETRY_WAIT)
  await again
  retryLightTiles(map)
  stop()

  expect(refreshed.slice(2)).toEqual([['darkness-steps', [{ z: 7, x: 8, y: 9 }]]])
  expect(hasLightGaps('steps')).toBe(true)
  expect(heard).toHaveBeenCalled()
  expect(lightGapsVersion()).not.toBe(before)

  retryLightTiles(map)

  expect(hasLightGaps('steps')).toBe(false)
})
