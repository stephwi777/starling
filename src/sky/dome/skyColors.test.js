import { describe, expect, test } from 'vitest'
import { glowLift, moonGlow, skyBlend, skyGradient, skyStops } from './skyColors.js'

const TOKENS = {
  '--clear-top': '#000000', '--clear-middle': '#101010', '--clear-low': '#202020',
  '--moonlit-top': '#000010', '--moonlit-middle': '#101020', '--moonlit-low': '#202030',
  '--dusk-top': '#100000', '--dusk-middle': '#201000', '--dusk-low': '#302000',
  '--dawn-top': '#001000', '--dawn-middle': '#002010', '--dawn-low': '#003020',
  '--day-top': '#0000ff', '--day-middle': '#2020ff', '--day-low': '#4040ff',
}



// PALETTE

describe('skyColors', () => {
  test('the sky colors follow the Sun and a bright Moon', () => {
    expect(skyBlend(TOKENS, { sunAlt: -30, morning: false, moon: 0 })).toEqual(skyStops(TOKENS, 'night'))
    expect(skyBlend(TOKENS, { sunAlt: -30, morning: false, moon: 1 })).toEqual(skyStops(TOKENS, 'moonlit'))
    expect(skyBlend(TOKENS, { sunAlt: -4, morning: true, moon: 0 })).toEqual(skyStops(TOKENS, 'dawn'))
    expect(skyBlend(TOKENS, { sunAlt: -4, morning: false, moon: 0 })).toEqual(skyStops(TOKENS, 'dusk'))
    expect(skyBlend(TOKENS, { sunAlt: 10, morning: false, moon: 0 })).toEqual(skyStops(TOKENS, 'day'))
  })

  test('from day through sunset to night the colors change a little at a time, never in a jump', () => {
    let last = skyBlend(TOKENS, { sunAlt: 12, morning: false, moon: 0 })

    for (let sunAlt = 12; sunAlt >= -24; sunAlt -= 0.25) {
      const next = skyBlend(TOKENS, { sunAlt, morning: false, moon: 0 })

      for (const part of ['top', 'middle', 'low']) {
        for (let c = 0; c < 3; c++) expect(Math.abs(next[part][c] - last[part][c])).toBeLessThanOrEqual(20)
      }

      last = next
    }
  })

  test('a rising Moon brightens the sky gradually', () => {
    expect(moonGlow(-5, 0.95)).toBe(0)
    expect(moonGlow(30, 0.95)).toBe(1)
    expect(moonGlow(30, 0.1)).toBe(0)
    expect(moonGlow(2, 0.95)).toBeGreaterThan(0)
    expect(moonGlow(2, 0.95)).toBeLessThan(1)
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

  test('the sunset glow comes and goes gradually', () => {
    let last = 0

    for (let alt = 12; alt >= -24; alt -= 0.25) {
      const next = glowLift(250, { alt, az: 250 })

      expect(Math.abs(next - last)).toBeLessThan(1)
      last = next
    }
  })
})
