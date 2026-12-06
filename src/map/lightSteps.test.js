import { expect, test } from 'vitest'
import { toRed } from './baseStyle.js'
import { TILE, grayForStep, paintSteps, skyMagnitude, skyStep, stepAt, stepForMagnitude, stepTileUrl, stepsFromGray, tilePoint } from './lightSteps.js'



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

test('a step is read from the tile, and missing tiles give no step', () => {
  const steps = new Uint8Array(TILE * TILE)
  steps[TILE * 3 + 2] = 7

  expect(stepAt(steps, 2, 3)).toBe(7)
  expect(stepAt(null, 2, 3)).toBeNull()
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
