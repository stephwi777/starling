import { describe, it, expect } from 'vitest'
import { fitSize } from './shrink.js'



// FIT SIZE

describe('fitSize', () => {
  it('shrinks a landscape photo so its long side is 2000', () => {
    expect(fitSize(4032, 3024)).toEqual({ width: 2000, height: 1500, scale: 2000 / 4032 })
  })

  it('shrinks a portrait photo so its long side is 2000', () => {
    expect(fitSize(3024, 4032)).toEqual({ width: 1500, height: 2000, scale: 2000 / 4032 })
  })

  it('never makes a small photo bigger', () => {
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600, scale: 1 })
  })
})
