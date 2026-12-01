import { describe, expect, test } from 'vitest'
import { bandColors, bandIndex, skyPalette } from './skyColors.js'

const TOKENS = {
  '--clear-top': '#000000', '--clear-middle': '#101010', '--clear-low': '#202020',
  '--moonlit-top': '#000010', '--moonlit-middle': '#101020', '--moonlit-low': '#202030',
  '--dusk-top': '#100000', '--dusk-middle': '#201000', '--dusk-low': '#302000',
  '--dawn-top': '#001000', '--dawn-middle': '#002010', '--dawn-low': '#003020',
  '--day-top': '#0000ff', '--day-middle': '#2020ff', '--day-low': '#4040ff',
}



// PALETTE

describe('skyColors', () => {
  test('twilight lifts the bands toward the Sun', () => {
    const sun = { alt: -7, az: 250 }
    expect(bandIndex(20, 250, sun)).toBeGreaterThan(bandIndex(20, 70, sun))
  })

  test('the palette follows the Sun and a bright Moon', () => {
    expect(skyPalette({ sunAlt: -30, morning: false, moonBright: false })).toBe('night')
    expect(skyPalette({ sunAlt: -30, morning: false, moonBright: true })).toBe('moonlit')
    expect(skyPalette({ sunAlt: -7, morning: true, moonBright: false })).toBe('dawn')
    expect(skyPalette({ sunAlt: -7, morning: false, moonBright: false })).toBe('dusk')
    expect(skyPalette({ sunAlt: 10, morning: false, moonBright: false })).toBe('day')
  })

  test('no lift at night or by day, and five bands mix between the tokens', () => {
    expect(bandIndex(20, 250, { alt: -30, az: 250 })).toBe(2)
    expect(bandIndex(60, 0, { alt: 20, az: 0 })).toBe(0)
    const bands = bandColors(TOKENS, 'night')
    expect(bands).toHaveLength(5)
    expect(bands[0]).toEqual([0, 0, 0])
    expect(bands[1]).toEqual([8, 8, 8])
    expect(bands[4]).toEqual([32, 32, 32])
    expect(bandColors(TOKENS, 'day')[0]).toEqual([0, 0, 255])
  })
})
