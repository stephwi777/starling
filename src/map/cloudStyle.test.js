import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import source from './openfreemap-dark.json'
import { starlingStyle, toRed } from './baseStyle.js'
import { ringLine } from './cloudMath.js'
import { cloudTileUrl } from './cloudUrls.js'
import { cloudId, cloudView, inCloudView, ringBounds } from './cloudStyle.js'



// HELPERS

const ST_LOUIS = { latitude: 38.63, longitude: -90.2 }
const frames = Array.from({ length: 13 }, (_, i) => ({ time: 1_000_000 + i * 900_000, world: 1_000_000, worldNext: null, blend: 0, sharp: true }))
const scene = (overrides = {}) => ({ frames, loading: [12], shownFrame: frames[12], near: ST_LOUIS, light: 'normal', ...overrides })
const ID = frames.map(cloudId)
const layer = (style, id) => style.layers.find(each => each.id === id)



// STYLE

test('addClouds puts cloud layers and the ring between the light layers and the boundaries', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', lights: 'night', clouds: scene({ loading: [12], shownFrame: frames[12] }) })
  const ids = style.layers.map(each => each.id)
  const at = id => ids.indexOf(id)

  expect(at('darkness-steps')).toBeLessThan(at(ID[12]))
  expect(at(ID[12])).toBeLessThan(at('clouds-ring'))
  expect(at('clouds-ring')).toBeLessThan(ids.findIndex(id => id.startsWith('boundary')))
})

test('only the shown frame is opaque; loading frames are added at opacity 0', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ loading: [11, 12], shownFrame: frames[12] }) })

  expect(layer(style, ID[11]).paint['raster-opacity']).toBe(0)
  expect(layer(style, ID[12]).paint['raster-opacity']).toBe(1)
  expect(style.layers.filter(each => each.id.startsWith('clouds-') && each.type === 'raster')).toHaveLength(2)
})

test('a shown frame that is also loading is added once', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ loading: [12], shownFrame: frames[12] }) })

  expect(style.layers.filter(each => each.id === ID[12])).toHaveLength(1)
})

test('each cloud source is named after its photo, so the same photo keeps its source when the list shifts', () => {
  const shifted = [...frames.slice(1), { ...frames[12], time: frames[12].time + 900_000 }]

  expect(cloudId(frames[12])).toMatch(/^clouds-/)
  expect(cloudId(frames[12])).toContain(String(frames[12].time))
  expect(cloudId(shifted[11])).toBe(cloudId(frames[12]))
  expect(cloudId({ ...frames[12], worldNext: 5_000_000 })).not.toBe(cloudId(frames[12]))
  expect(cloudId({ ...frames[12], sharp: false })).not.toBe(cloudId(frames[12]))
})

test('a shown photo no longer in the list stays drawn and opaque until the wanted one replaces it', () => {
  const gone = { ...frames[0], time: frames[0].time - 900_000 }
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ loading: [12], shownFrame: gone }) })

  expect(style.sources[cloudId(gone)].tiles).toEqual([cloudTileUrl(gone, { near: ST_LOUIS, light: 'normal' })])
  expect(layer(style, cloudId(gone)).paint['raster-opacity']).toBe(1)
  expect(layer(style, ID[12]).paint['raster-opacity']).toBe(0)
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

    expect(style.sources[ID[12]].tiles).toEqual([cloudTileUrl(frames[12], { near, light: 'normal' })])
    expect(layer(style, ID[12]).paint).toMatchObject({ 'raster-opacity-transition': { duration: 0 }, 'raster-fade-duration': 0 })
  }
})

test('cloud sources credit NOAA and stop at zoom 8', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene() })

  expect(style.sources[ID[12]]).toMatchObject({ attribution: 'Clouds: NOAA nowCOAST', maxzoom: 8, tileSize: 256 })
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



// TILES IN VIEW

test('the view names the cloud tiles MapLibre draws: one zoom up from the map, rounded, and no deeper than the clouds go', () => {
  const stLouis = cloudView({ west: -91, south: 38, east: -89, north: 39 }, 5)

  expect(inCloudView('6/15/24', stLouis)).toBe(true)
  expect(inCloudView('6/16/24', stLouis)).toBe(true)
  expect(inCloudView('6/17/24', stLouis)).toBe(false)
  expect(inCloudView('6/15/30', stLouis)).toBe(false)
  expect(inCloudView('5/7/12', stLouis)).toBe(false)
  expect(inCloudView('6/15/24', cloudView({ west: -91, south: 38, east: -89, north: 39 }, 5.4))).toBe(true)
  expect(inCloudView('7/31/48', cloudView({ west: -91, south: 38, east: -89, north: 39 }, 5.6))).toBe(true)
  expect(inCloudView('8/63/98', cloudView({ west: -90.3, south: 38.5, east: -90.1, north: 38.7 }, 12))).toBe(true)
})

test('a view across the date line wraps round to the first tiles, and a whole-world view sees every tile', () => {
  const pacific = cloudView({ west: 170, south: 10, east: 190, north: 39 }, 2)

  expect(inCloudView('3/7/3', pacific)).toBe(true)
  expect(inCloudView('3/0/3', pacific)).toBe(true)
  expect(inCloudView('3/3/3', pacific)).toBe(false)
  expect(inCloudView('3/2/3', cloudView({ west: -400, south: -80, east: 400, north: 80 }, 2))).toBe(true)
  expect(inCloudView('3/2/3', null)).toBe(false)
})

test('the clouds hook asks about gaps only in the tiles in view, rechecked when the map stops moving', () => {
  const code = readFileSync(new URL('./useClouds.js', import.meta.url), 'utf8')

  expect(code).toMatch(/map\.on\('moveend', heard\)/)
  expect(code).toMatch(/photoHasGaps\(scene\.shownFrame, tile => inCloudView\(tile, view\)\)/)
})
