import { expect, test } from 'vitest'
import { softened } from './milkyWayTexture.js'



// HELPERS

function image(width, height, fill) {
  const data = new Uint8ClampedArray(width * height * 4)

  for (let i = 0; i < width * height; i++) {
    data.set(fill(i % width, Math.floor(i / width)), i * 4)
    data[i * 4 + 3] = 255
  }

  return data
}

function red(data, width, x, y) {
  return data[(y * width + x) * 4]
}



// SOFTENING

test('a single bright speck spreads out into a soft glow', () => {
  const data = image(21, 21, (x, y) => x === 10 && y === 10 ? [255, 255, 255] : [0, 0, 0])
  const soft = softened(data, 21, 21, 3)

  expect(red(soft, 21, 10, 10)).toBeLessThan(80)
  expect(red(soft, 21, 12, 10)).toBeGreaterThan(0)
  expect(red(soft, 21, 10, 12)).toBeGreaterThan(0)
})

test('an even area stays the same, and the sky wraps around left to right', () => {
  const flat = softened(image(30, 10, () => [100, 120, 140]), 30, 10, 3)

  expect([...flat.slice(0, 4)]).toEqual([100, 120, 140, 255])

  const edge = softened(image(30, 10, x => x === 0 ? [255, 0, 0] : [0, 0, 0]), 30, 10, 3)

  expect(red(edge, 30, 29, 5)).toBeGreaterThan(0)
})
