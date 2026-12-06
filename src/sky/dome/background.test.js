import { describe, expect, test } from 'vitest'
import { galactic, paintBackground } from './background.js'
import { skyGradient, skyStops } from './skyColors.js'
import { camera } from './view.js'

const TOKENS = {
  '--clear-top': '#000000', '--clear-middle': '#101010', '--clear-low': '#202020',
  '--moonlit-top': '#000010', '--moonlit-middle': '#101020', '--moonlit-low': '#202030',
  '--dusk-top': '#100000', '--dusk-middle': '#201000', '--dusk-low': '#302000',
  '--dawn-top': '#001000', '--dawn-middle': '#002010', '--dawn-low': '#003020',
  '--day-top': '#0000ff', '--day-middle': '#2020ff', '--day-low': '#4040ff',
}

const NIGHT = { sun: { alt: -30, az: 0 }, moon: { alt: -10, az: 0, lit: 0.1, angle: 0 }, lst: 0 }

const SMALL = {
  sky: NIGHT,
  tokens: TOKENS,
  layers: { milkyWay: false },
  width: 4,
  height: 4,
  step: 1,
  latitude: 45,
  milkyWay: () => null,
}

const UP = camera({ az: 0, alt: 90, fov: 20 }, 4, 4)



// GALACTIC

describe('galactic', () => {
  test('the galactic center and pole land where they belong', () => {
    const center = galactic(266.405, -28.936)
    const pole = galactic(192.859, 27.128)

    expect(Math.min(center.l, 360 - center.l)).toBeLessThan(0.1)
    expect(center.b).toBeCloseTo(0, 1)
    expect(pole.b).toBeCloseTo(90, 1)
  })
})



// PAINTING

describe('paintBackground', () => {
  test('looking up paints the top color', () => {
    const up = paintBackground({ ...SMALL, cam: UP })

    expect([...up.sky.slice(0, 3)]).toEqual(skyGradient(90, skyStops(TOKENS, 'night')))
    expect(up.w).toBe(4)
    expect(up.h).toBe(4)
    expect(up.sky[3]).toBe(255)
  })

  test('the Milky Way photo brightens the sky at night', () => {
    const glow = { ...SMALL, cam: UP, layers: { milkyWay: true }, milkyWay: () => [200, 190, 170] }

    expect(paintBackground(glow).sky[0]).toBeGreaterThan(20)
  })

  test('no Milky Way in twilight, and none when its layer is off', () => {
    const glow = { ...SMALL, cam: UP, layers: { milkyWay: true }, milkyWay: () => [200, 190, 170] }

    expect(paintBackground({ ...glow, sky: { ...NIGHT, sun: { alt: -8, az: 0 } } }).sky[0]).toBeLessThan(20)
    expect(paintBackground({ ...glow, layers: { milkyWay: false } }).sky[0]).toBe(0)
  })

  test('in red light the Milky Way takes the tint instead of its own colors', () => {
    const glow = { ...SMALL, cam: UP, layers: { milkyWay: true }, milkyWay: () => [200, 200, 200], tint: [255, 0, 0] }
    const pixel = paintBackground(glow).sky

    expect(pixel[0]).toBeGreaterThan(20)
    expect(pixel[1]).toBe(0)
    expect(pixel[2]).toBe(0)
  })
})
