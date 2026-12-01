import { describe, expect, test } from 'vitest'
import { farHeight, groundAt, nearHeight } from './horizon.js'



// GROUND

describe('horizon', () => {
  test('the ground hides everything under the hills and nothing above 9°', () => {
    expect(groundAt(10, -5)).toBe('near')
    expect(groundAt(10, 12)).toBeNull()
  })

  test('pines stand on the near hills', () => {
    expect(groundAt(150, nearHeight(150) + 1)).toBe('pine')
  })

  test('far hills show above the near ones and heights blend between steps', () => {
    expect(farHeight(10)).toBeGreaterThan(0)
    expect(nearHeight(0.25)).toBeCloseTo((nearHeight(0) + nearHeight(0.5)) / 2, 5)
    expect(nearHeight(360.5)).toBeCloseTo(nearHeight(0.5), 5)
  })
})
