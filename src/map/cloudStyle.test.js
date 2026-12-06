import { expect, test } from 'vitest'
import source from './openfreemap-dark.json'
import { starlingStyle, toRed } from './baseStyle.js'
import { ringLine } from './cloudMath.js'
import { cloudTileUrl } from './cloudUrls.js'
import { ringBounds } from './cloudStyle.js'



// HELPERS

const ST_LOUIS = { latitude: 38.63, longitude: -90.2 }
const frames = Array.from({ length: 13 }, (_, i) => ({ time: 1_000_000 + i * 900_000, world: 1_000_000, worldNext: null, blend: 0, sharp: true }))
const scene = (overrides = {}) => ({ frames, loading: [12], shown: 12, near: ST_LOUIS, light: 'normal', ...overrides })
const layer = (style, id) => style.layers.find(each => each.id === id)



// STYLE

test('addClouds puts cloud layers and the ring between the light layers and the boundaries', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', lights: 'night', clouds: scene({ loading: [12], shown: 12 }) })
  const ids = style.layers.map(each => each.id)
  const at = id => ids.indexOf(id)

  expect(at('darkness-steps')).toBeLessThan(at('clouds-12'))
  expect(at('clouds-12')).toBeLessThan(at('clouds-ring'))
  expect(at('clouds-ring')).toBeLessThan(ids.findIndex(id => id.startsWith('boundary')))
})

test('only the shown frame is opaque; loading frames are added at opacity 0', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ loading: [11, 12], shown: 12 }) })

  expect(layer(style, 'clouds-11').paint['raster-opacity']).toBe(0)
  expect(layer(style, 'clouds-12').paint['raster-opacity']).toBe(1)
  expect(style.layers.filter(each => each.id.startsWith('clouds-') && each.type === 'raster')).toHaveLength(2)
})

test('a shown frame that is also loading is added once', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ loading: [12], shown: 12 }) })

  expect(style.layers.filter(each => each.id === 'clouds-12')).toHaveLength(1)
})

test('Worldwide has no ring', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ near: null }) })

  expect(style.sources['clouds-ring']).toBeUndefined()
  expect(layer(style, 'clouds-ring')).toBeUndefined()
})

test('the ring is dashed, and goes red in red light', () => {
  expect(layer(starlingStyle(source, { roads: false, light: 'normal', clouds: scene() }), 'clouds-ring').paint['line-color']).toBe('#b4b6dc')
  expect(layer(starlingStyle(source, { roads: false, light: 'red', clouds: scene({ light: 'red' }) }), 'clouds-ring').paint['line-color']).toBe(toRed('#b4b6dc'))
})

test('cloud sources use the frame address, near or worldwide, and change instantly', () => {
  for (const near of [ST_LOUIS, null]) {
    const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ near }) })

    expect(style.sources['clouds-12'].tiles).toEqual([cloudTileUrl(frames[12], { near, light: 'normal' })])
    expect(layer(style, 'clouds-12').paint).toMatchObject({ 'raster-opacity-transition': { duration: 0 }, 'raster-fade-duration': 0 })
  }
})

test('cloud sources credit NOAA and stop at zoom 8', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene() })

  expect(style.sources['clouds-12']).toMatchObject({ attribution: 'Clouds: NOAA nowCOAST', maxzoom: 8, tileSize: 256 })
})

test('starlingStyle without clouds has no cloud layers', () => {
  expect(starlingStyle(source, { roads: false, light: 'normal' }).layers.some(each => each.id.startsWith('clouds-'))).toBe(false)
})

test('ringBounds contains the whole ring', () => {
  const [[west, south], [east, north]] = ringBounds(ST_LOUIS)

  ringLine(ST_LOUIS).forEach(([lon, lat]) => {
    expect(lon).toBeGreaterThanOrEqual(west)
    expect(lon).toBeLessThanOrEqual(east)
    expect(lat).toBeGreaterThanOrEqual(south)
    expect(lat).toBeLessThanOrEqual(north)
  })
})
