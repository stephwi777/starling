import { expect, test } from 'vitest'
import { toRed } from './baseStyle.js'
import { TILE, allAround, blurLight, blurPlane, grayForStep, lightNear, paintSteps, skyLight, skyMagnitude, skyStep, stepAt, stepFor, stepForMagnitude, stepTileUrl, stepsFromGray, stepsFromPixels, tilePoint } from './lightSteps.js'



// HELPERS

const pixel = (r, g, b) => new Uint8ClampedArray([r, g, b, 255])



// STEPS

test('brightness values fall into 9 steps at the mockup’s limits', () => {
  expect([0, 13.9, 14, 22, 32, 46, 64, 88, 120, 165, 300].map(stepFor)).toEqual([1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9])
})

test('a spot’s sky mixes the light around it with a little of its own, so small towns aren’t cities', () => {
  const measured = {
    'St. Louis': [{ local: 217, wide: 56, core: 207 }, 8],
    Olivette: [{ local: 219, wide: 54, core: 328 }, 8],
    Denver: [{ local: 207, wide: 43, core: 207 }, 8],
    Chicago: [{ local: 140, wide: 90, core: 207 }, 9],
    'New York': [{ local: 205, wide: 114, core: 207 }, 9],
    Wentzville: [{ local: 87, wide: 40, core: 212 }, 7],
    'Columbia, MO': [{ local: 56, wide: 9, core: 207 }, 5],
    Rolla: [{ local: 13, wide: 8, core: 212 }, 4],
    'Hawn State Park': [{ local: 11, wide: 23, core: 0 }, 3],
    Marfa: [{ local: 0, wide: 0, core: 276 }, 3],
    Ozarks: [{ local: 0, wide: 0, core: 0 }, 1],
  }

  for (const [name, [light, step]] of Object.entries(measured)) expect(stepFor(skyLight(light)), name).toBe(step)
})

test('every pixel of a tile gets its step from the three pictures', () => {
  const white = pixel(255, 255, 255)
  const black = pixel(0, 0, 0)

  expect([...stepsFromPixels(black, black, black)]).toEqual([1])
  expect([...stepsFromPixels(white, white, white)]).toEqual([9])
})

test('NASA’s faint blue land, ice and sea count as dark; only warm light counts as light pollution', () => {
  const sahara = pixel(39, 35, 64)
  const greenland = pixel(42, 49, 81)
  const amazon = pixel(9, 12, 21)
  const chicago = pixel(160, 148, 132)
  const suburb = pixel(60, 50, 45)

  for (const dark of [sahara, greenland, amazon]) expect([...stepsFromPixels(dark, dark, dark)]).toEqual([1])
  expect([...stepsFromPixels(chicago, chicago, chicago)]).toEqual([9])
  expect([...stepsFromPixels(suburb, suburb, suburb)]).toEqual([7])
})



// BLUR

test('our own blur fades a light evenly in every direction, so halos are round', () => {
  const side = 41
  const plane = new Float32Array(side * side)
  plane[20 * side + 20] = 1000

  const soft = blurPlane(plane, side, 3)
  const at = (x, y) => soft[(20 + y) * side + 20 + x]

  expect(at(4, 3)).toBeCloseTo(at(5, 0), 1)
  expect(at(6, 8)).toBeCloseTo(at(10, 0), 2)
})

test('our own blur spreads a light evenly around it, keeps its total and leaves flat areas flat', () => {
  const side = 41
  const dot = new Uint8ClampedArray(side * side * 4).fill(255)
  const flat = new Uint8ClampedArray(side * side * 4).fill(120)
  const at = (pixels, x, y) => pixels[(y * side + x) * 4]

  for (let i = 0; i < side * side; i++) dot.fill(0, i * 4, i * 4 + 3)
  dot.fill(250, (20 * side + 20) * 4, (20 * side + 20) * 4 + 3)

  const soft = blurLight(dot, side, 3)
  let total = 0

  for (let i = 0; i < side * side; i++) total += soft[i * 4]

  expect(at(soft, 20, 20)).toBeGreaterThan(at(soft, 23, 20))
  expect(at(soft, 23, 20)).toBe(at(soft, 17, 20))
  expect(at(soft, 20, 23)).toBe(at(soft, 23, 20))
  expect(soft[(20 * side + 20) * 4 + 3]).toBe(255)
  expect(total).toBeGreaterThan(200)
  expect(total).toBeLessThan(300)
  expect(at(blurLight(flat, side, 3), 20, 20)).toBe(120)
})



// PAINTING

test('steps paint in the picked colors and opacities, step 1 left clear', () => {
  expect([...paintSteps(new Uint8Array([1, 9]), 'normal')]).toEqual([0, 0, 0, 0, 246, 234, 208, 244])
  expect([...paintSteps(new Uint8Array([2]), 'normal')]).toEqual([43, 42, 114, 135])
})

test('in red light the steps paint red, by brightness', () => {
  const red = toRed('#f6ead0')
  const expected = [1, 3, 5].map(i => parseInt(red.slice(i, i + 2), 16))

  expect([...paintSteps(new Uint8Array([9]), 'red')]).toEqual([...expected, 244])
})



// TILES

test('a point finds its tile and pixel, wrapping at 180° and stopping short of the poles', () => {
  expect(tilePoint(0, 0, 1)).toEqual({ x: 1, y: 1, px: 0, py: 0 })
  expect(tilePoint(-180, 0, 1)).toMatchObject({ x: 0, px: 0 })
  expect(tilePoint(180, 0, 1)).toMatchObject({ x: 0, px: 0 })
  expect(tilePoint(190, 0, 1)).toEqual(tilePoint(-170, 0, 1))
  expect(tilePoint(0, 89, 3)).toMatchObject({ y: 0, py: 0 })
  expect(tilePoint(0, -89, 3)).toMatchObject({ y: 7, py: 255 })
})

test('step tiles are fetched from the site, wrapping at 180° and stopping past the poles', () => {
  expect(stepTileUrl('/starling/', 3, 2, 3)).toBe('/starling/light/3/2/3.png')
  expect(stepTileUrl('/starling/', 3, -1, 3)).toBe('/starling/light/3/7/3.png')
  expect(stepTileUrl('/starling/', 3, 8, 3)).toBe('/starling/light/3/0/3.png')
  expect(stepTileUrl('/starling/', 3, 2, 8)).toBeNull()
})

test('a step needs all nine tiles around it, except rows past the poles', () => {
  const nine = Array(9).fill('tile')
  const topRow = [null, null, null, ...Array(6).fill('tile')]
  const oneMissing = nine.map((tile, i) => (i === 5 ? null : tile))

  expect(allAround(nine, 7, 50)).toBe(true)
  expect(allAround(topRow, 7, 0)).toBe(true)
  expect(allAround(topRow, 7, 50)).toBe(false)
  expect(allAround(oneMissing, 7, 50)).toBe(false)
})

test('a step is read from the tile, and missing tiles give no step', () => {
  const steps = new Uint8Array(TILE * TILE)
  steps[TILE * 3 + 2] = 7

  expect(stepAt(steps, 2, 3)).toBe(7)
  expect(stepAt(null, 2, 3)).toBeNull()
})



// ONE PIXEL

test('the glow at one pixel matches the full blur at that pixel', () => {
  const side = 64
  const plane = new Float32Array(side * side)
  plane[20 * side + 30] = 1000
  plane[40 * side + 10] = 400
  const full = blurPlane(plane, side, 5)

  for (const [x, y] of [[30, 20], [33, 24], [10, 40], [50, 50]]) {
    expect(lightNear(plane, side, x, y, 5)).toBeCloseTo(full[y * side + x], 3)
  }
})



// ATLAS STEPS

test('sky brightness turns into mag/arcsec² with the natural sky added', () => {
  expect(skyMagnitude(0)).toBeCloseTo(22.0, 1)
  expect(skyMagnitude(16.6369)).toBeCloseTo(17.016, 2)
  expect(skyMagnitude(4.5047)).toBeCloseTo(18.405, 2)
})

test('the magnitude limits match the scale table, a value on a limit staying darker', () => {
  expect([22.5, 21.99, 21.98, 21.89, 21.7, 21.69, 20.49, 20.0, 19.5, 19.0, 18.94, 18.38, 17.80, 17.79, 15].map(stepForMagnitude)).toEqual([1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 8, 9, 9])
})

test('real atlas values land on the steps people would expect', () => {
  const measured = { 'Big Bend': [0, 1], 'Cherry Springs': [0.0104, 2], 'Death Valley': [0.0485, 3], Jasper: [0.1369, 4], Naperville: [4.5047, 7], 'St. Louis': [11.8726, 9], 'Times Square': [16.6369, 9] }

  for (const [name, [artificial, step]] of Object.entries(measured)) expect(skyStep(artificial), name).toBe(step)
})

test('no-data, negative and broken values count as no artificial light', () => {
  expect([-3.4028234663852886e38, -1, NaN, Infinity, undefined].map(skyStep)).toEqual([1, 1, 1, 1, 1])
})

test('steps survive the trip through gray tiles, even if the browser shifts the gray a little', () => {
  const rgba = new Uint8ClampedArray([25, 25, 25, 255, 100 + 12, 0, 0, 255, 225 - 12, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255])

  expect(grayForStep(4)).toBe(100)
  expect([...stepsFromGray(rgba)]).toEqual([1, 4, 9, 1, 9])
})
