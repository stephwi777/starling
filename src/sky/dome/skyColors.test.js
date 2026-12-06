import { describe, expect, test } from 'vitest'
import { glowLift, skyGradient, skyPalette, skyStops } from './skyColors.js'

const TOKENS = {
  '--clear-top': '#000000', '--clear-middle': '#101010', '--clear-low': '#202020',
  '--moonlit-top': '#000010', '--moonlit-middle': '#101020', '--moonlit-low': '#202030',
  '--dusk-top': '#100000', '--dusk-middle': '#201000', '--dusk-low': '#302000',
  '--dawn-top': '#001000', '--dawn-middle': '#002010', '--dawn-low': '#003020',
  '--day-top': '#0000ff', '--day-middle': '#2020ff', '--day-low': '#4040ff',
}



// PALETTE

describe('skyColors', () => {
  test('the palette follows the Sun and a bright Moon', () => {
    expect(skyPalette({ sunAlt: -30, morning: false, moonBright: false })).toBe('night')
    expect(skyPalette({ sunAlt: -30, morning: false, moonBright: true })).toBe('moonlit')
    expect(skyPalette({ sunAlt: -7, morning: true, moonBright: false })).toBe('dawn')
    expect(skyPalette({ sunAlt: -7, morning: false, moonBright: false })).toBe('dusk')
    expect(skyPalette({ sunAlt: 10, morning: false, moonBright: false })).toBe('day')
  })

  test('the gradient runs smoothly from the top color overhead to the low color at the horizon', () => {
    const stops = skyStops(TOKENS, 'night')
    const shades = [90, 70, 50, 35, 25, 15, 5, 0].map(alt => skyGradient(alt, stops)[0])

    expect(skyGradient(90, stops)).toEqual([0, 0, 0])
    expect(skyGradient(0, stops)).toEqual([32, 32, 32])
    expect(skyGradient(-10, stops)).toEqual([32, 32, 32])
    expect(shades).toEqual([...shades].sort((a, b) => a - b))
    expect(new Set(shades).size).toBeGreaterThan(5)
  })

  test('twilight glows higher toward the Sun, and not at night or by day', () => {
    const sun = { alt: -7, az: 250 }

    expect(glowLift(250, sun)).toBeGreaterThan(glowLift(70, sun))
    expect(glowLift(250, { alt: -30, az: 250 })).toBe(0)
    expect(glowLift(250, { alt: 20, az: 250 })).toBe(0)
  })
})
