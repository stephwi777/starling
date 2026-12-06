import { expect, test } from 'vitest'
import { toRed } from './baseStyle.js'
import { STEPS_MAX_ZOOM, STEPS_SMOOTH_ZOOM, TILE, ancestorSquare, borderedSquare, grayForStep, paintSteps, skyMagnitude, skyStep, smoothSteps, stepAt, stepForMagnitude, stepTileUrl, stepsFromGray, tilePoint } from './lightSteps.js'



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



// HELPERS

function blockOf(side, stepAtPoint) {
  const wide = side + 2
  const block = new Uint8Array(wide * wide)

  for (let j = 0; j < wide; j++) {
    for (let i = 0; i < wide; i++) block[j * wide + i] = stepAtPoint(Math.min(side - 1, Math.max(0, i - 1)), Math.min(side - 1, Math.max(0, j - 1)))
  }

  return block
}

function rowOf(out, size, y) {
  return [...out.slice(y * size, (y + 1) * size)]
}

function nearest(side, size, stepAtPoint) {
  return Uint8Array.from({ length: size * size }, (_, i) => stepAtPoint(Math.floor(((i % size) * side) / size), Math.floor((Math.floor(i / size) * side) / size)))
}



// SMOOTHING

test('up close the steps go three zooms past the atlas tiles', () => {
  expect(STEPS_SMOOTH_ZOOM).toBe(STEPS_MAX_ZOOM + 3)
})

test('a close tile takes its square from the zoom 7 tile above it', () => {
  expect(ancestorSquare(7, 10, 20)).toEqual({ x: 10, y: 20, left: 0, top: 0, side: 256 })
  expect(ancestorSquare(8, 21, 41)).toEqual({ x: 10, y: 20, left: 128, top: 128, side: 128 })
  expect(ancestorSquare(10, 8 * 10 + 3, 8 * 20 + 7)).toEqual({ x: 10, y: 20, left: 96, top: 224, side: 32 })
})

test('the square borrows one pixel from the next tile, or repeats its own edge when that tile is missing', () => {
  const middle = new Uint8Array(TILE * TILE).fill(5)
  const right = new Uint8Array(TILE * TILE).fill(7)
  const corner = new Uint8Array(TILE * TILE).fill(2)

  for (let y = 0; y < TILE; y++) middle[y * TILE + TILE - 1] = 6
  corner[TILE * TILE - 1] = 8

  const tiles = { '0,0': middle, '1,0': right, '-1,-1': corner }
  const around = (dx, dy) => tiles[`${dx},${dy}`] ?? null
  const wide = 34
  const borrowed = borderedSquare(around, 224, 96, 32)

  expect(borrowed.length).toBe(wide * wide)
  expect(borrowed[wide * 5 + 33]).toBe(7)
  expect(borrowed[wide * 5 + 32]).toBe(6)
  expect(borrowed[wide * 5]).toBe(5)

  const clamped = borderedSquare((dx, dy) => (dx || dy ? null : middle), 224, 96, 32)

  expect(clamped[wide * 5 + 33]).toBe(6)
  expect(borderedSquare(around, 0, 0, 32)[0]).toBe(8)
  expect(borderedSquare((dx, dy) => (dx || dy ? null : middle), 0, 0, 32)[0]).toBe(5)
})

test('up close a straight step edge stays straight and in place', () => {
  const half = (x) => (x < 2 ? 3 : 5)
  const out = smoothSteps(blockOf(4, half), 4, 32)

  for (let y = 0; y < 32; y++) expect(rowOf(out, 32, y)).toEqual([...Array(16).fill(3), ...Array(16).fill(5)])
})

test('a stair corner becomes a slope', () => {
  const corner = (x, y) => (x >= 2 && y >= 2 ? 5 : 3)
  const out = smoothSteps(blockOf(4, corner), 4, 32)
  const firstFive = y => rowOf(out, 32, y).indexOf(5)

  expect([12, 13, 14, 15].map(firstFive)).toEqual([-1, -1, -1, -1])
  expect([16, 17, 18, 19, 20, 31].map(firstFive)).toEqual([19, 18, 17, 16, 16, 16])
})

test('only steps already in the square appear, never an in-between one, and a lone step still shows', () => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const choices = [2, 4, 7]
  const field = Array.from({ length: 64 }, () => choices[Math.floor(random() * 3)])
  const out = smoothSteps(blockOf(8, (x, y) => field[y * 8 + x]), 8, 64)

  expect(new Set(out)).toEqual(new Set(choices))

  const lone = smoothSteps(blockOf(3, (x, y) => (x === 1 && y === 1 ? 9 : 2)), 3, 12)

  expect(new Set(lone)).toEqual(new Set([2, 9]))
  expect(lone[12 * 6 + 6]).toBe(9)
})

test('missing data stays exactly where it was and never turns into a step', () => {
  const edge = (x) => (x < 2 ? 0 : 6)
  const corner = (x, y) => (x >= 2 && y >= 2 ? 0 : 6)

  expect([...smoothSteps(blockOf(4, edge), 4, 32)]).toEqual([...nearest(4, 32, edge)])
  expect([...smoothSteps(blockOf(4, corner), 4, 32)]).toEqual([...nearest(4, 32, corner)])
})

test('a tie between two steps goes to the brighter one', () => {
  expect(smoothSteps(blockOf(4, (x, y) => ((x + y) % 2 ? 5 : 3)), 4, 2)[0]).toBe(5)
  expect(smoothSteps(blockOf(4, (x, y) => ((x + y) % 2 ? 3 : 5)), 4, 2)[0]).toBe(5)
})

test('a whole close tile is smoothed and painted quickly', () => {
  const started = performance.now()

  for (let i = 0; i < 10; i++) paintSteps(smoothSteps(blockOf(32, (x, y) => 1 + ((x * 3 + y * 5) % 9)), 32), 'normal')

  expect(smoothSteps(blockOf(32, () => 4), 32).length).toBe(TILE * TILE)
  expect((performance.now() - started) / 10).toBeLessThan(50)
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
