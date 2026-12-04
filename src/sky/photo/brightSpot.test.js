import { describe, expect, it } from 'vitest'
import { brightSpot } from './brightSpot.js'

function field(level) {
  const data = new Uint8ClampedArray(100 * 100 * 4)
  for (let index = 0; index < data.length; index += 4) {
    data[index] = level
    data[index + 1] = level
    data[index + 2] = level
    data[index + 3] = 255
  }

  return { data, width: 100, height: 100 }
}

function paint(image, x, y, level) {
  const index = (y * image.width + x) * 4
  image.data[index] = level
  image.data[index + 1] = level
  image.data[index + 2] = level
}

describe('brightSpot', () => {
  it('finds a small bright patch on a dark field', () => {
    const image = field(20)
    for (let y = 49; y <= 51; y += 1) for (let x = 49; x <= 51; x += 1) paint(image, x, y, 200)

    expect(brightSpot(image, 50, 50)).toBe(true)
    expect(brightSpot(image, 52, 51)).toBe(true)
  })

  it('ignores a uniformly bright area like land', () => {
    expect(brightSpot(field(120), 50, 50)).toBe(false)
  })

  it('accepts a big saturated disk', () => {
    const image = field(20)
    for (let y = 0; y < 100; y += 1) {
      for (let x = 0; x < 100; x += 1) {
        if (Math.hypot(x - 50, y - 50) <= 40) paint(image, x, y, 255)
      }
    }

    expect(brightSpot(image, 50, 50)).toBe(true)
  })

  it('is false outside the image', () => {
    expect(brightSpot(field(255), -5, 50)).toBe(false)
  })
})
