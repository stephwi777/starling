import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { TILE, grayForStep, tilePoint } from './lightSteps.js'
import { lightTileUrl } from './lightUrls.js'
import { registerLightTiles, skyStepAt } from './lightTiles.js'



// HELPERS

let asked = []
let painted = []

function grayTile(step) {
  return { data: new Uint8ClampedArray(TILE * TILE * 4).fill(grayForStep(step)) }
}

beforeEach(() => {
  asked = []
  painted = []

  vi.stubGlobal('fetch', async url => {
    asked.push(String(url))

    return { ok: true, blob: async () => 'png' }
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
  vi.unstubAllGlobals()
})



// STEPS

test('a spot still reads its step from the zoom 7 atlas tile', async () => {
  const { x, y } = tilePoint(-104.99, 39.74, 7)

  expect(await skyStepAt(-104.99, 39.74)).toBe(6)
  expect(asked).toEqual([expect.stringMatching(new RegExp(`light/7/${x}/${y}\\.png$`))])
})

test('closer than the atlas tiles go, a tile is built from its zoom 7 tile and neighbors, smoothed and painted', async () => {
  let handler = null

  registerLightTiles({ addProtocol: (name, made) => (handler = made) })

  const url = lightTileUrl('steps', 'normal').replace('{z}', 10).replace('{x}', 8 * 30).replace('{y}', 8 * 50 + 3)
  const { data } = await handler({ url })

  expect(data.byteLength).toBe(1)
  expect(asked.every(address => /light\/7\//.test(address))).toBe(true)
  expect(asked).toEqual(expect.arrayContaining([expect.stringMatching(/light\/7\/30\/50\.png$/), expect.stringMatching(/light\/7\/29\/50\.png$/)]))
  expect(painted).toHaveLength(1)
  expect(painted[0].width).toBe(TILE)
  expect(new Set(painted[0].data.filter((_, i) => i % 4 === 3))).toEqual(new Set([232]))
})
