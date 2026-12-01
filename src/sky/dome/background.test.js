import { describe, expect, test } from 'vitest'
import { paintBackground } from './background.js'
import { bandColors } from './skyColors.js'
import { camera } from './view.js'

const TOKENS = {
  '--clear-top': '#000000', '--clear-middle': '#101010', '--clear-low': '#202020',
  '--moonlit-top': '#000010', '--moonlit-middle': '#101020', '--moonlit-low': '#202030',
  '--dusk-top': '#100000', '--dusk-middle': '#201000', '--dusk-low': '#302000',
  '--dawn-top': '#001000', '--dawn-middle': '#002010', '--dawn-low': '#003020',
  '--day-top': '#0000ff', '--day-middle': '#2020ff', '--day-low': '#4040ff',
  '--lilac': '#ffffff', '--snow-shade': '#cccccc', '--far-hills': '#888888', '--ink': '#111111',
}

const SMALL = {
  sky: { sun: { alt: -30, az: 0 }, moon: { alt: -10, az: 0, lit: 0.1, angle: 0 }, lst: 0 },
  tokens: TOKENS,
  layers: { ground: true, milkyWay: false },
  width: 4,
  height: 4,
  step: 1,
  latitude: 45,
  milkyWayLevel: () => 0,
}



// PAINTING

describe('paintBackground', () => {
  test('looking up paints the top band, and looking down paints the ground', () => {
    const up = paintBackground({ ...SMALL, cam: camera({ az: 0, alt: 90, fov: 20 }, 4, 4) })
    expect([...up.sky.slice(0, 3)]).toEqual(bandColors(TOKENS, 'night')[0])
    expect(up.w).toBe(4)
    expect(up.h).toBe(4)
    const down = paintBackground({ ...SMALL, cam: camera({ az: 0, alt: -60, fov: 20 }, 4, 4) })
    expect(down.ground[3]).toBe(255)
  })

  test('the ground is faint when its layer is off', () => {
    const down = paintBackground({ ...SMALL, layers: { ground: false }, cam: camera({ az: 0, alt: -60, fov: 20 }, 4, 4) })
    expect(down.ground[3]).toBe(90)
  })

  test('the Milky Way lightens toward lilac, and not while the Sun is up near dusk', () => {
    const cam = camera({ az: 0, alt: 90, fov: 20 }, 4, 4)
    const on = { ...SMALL, cam, layers: { ground: true, milkyWay: true }, milkyWayLevel: () => 4 }
    expect(paintBackground(on).sky[0]).toBe(51)
    const twilight = { ...on, sky: { ...SMALL.sky, sun: { alt: -10, az: 0 } } }
    expect(paintBackground(twilight).sky[0]).not.toBe(51)
  })
})
