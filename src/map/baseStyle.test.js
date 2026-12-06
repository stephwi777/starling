import { expect, test } from 'vitest'
import source from './openfreemap-dark.json'
import { CALM, paletteFor, starlingStyle, toRed } from './baseStyle.js'
import { STEPS_SMOOTH_ZOOM } from './lightSteps.js'
import { lightTileUrl } from './lightUrls.js'



// HELPERS

const find = (style, id) => style.layers.find(layer => layer.id === id)
const starting = (style, start) => style.layers.filter(layer => layer.id.startsWith(start))



// SAVED STYLE

test('the saved style still has every layer the Starling rules name', () => {
  for (const id of ['background', 'water', 'waterway', 'landuse_residential', 'landuse_park', 'water_name', 'place_other', 'place_suburb', 'place_village', 'place_town', 'place_city', 'place_city_large', 'place_state']) expect(find(source, id), id).toBeTruthy()
  for (const start of ['landcover', 'highway_motorway', 'highway_major', 'highway', 'boundary', 'building', 'road_']) expect(starting(source, start).length, start).toBeGreaterThan(0)
})

test('the saved style is never changed', () => {
  const before = JSON.stringify(source)

  starlingStyle(source, { roads: true, light: 'red' })

  expect(JSON.stringify(source)).toBe(before)
})



// CALM MAP

test('the calm map is deep night colors with no roads, buildings, rails or quiet labels', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })

  expect(find(style, 'background').paint['background-color']).toBe(CALM.land)
  expect(find(style, 'water').paint['fill-color']).toBe(CALM.water)
  for (const layer of style.layers.filter(l => /^(highway|building|aeroway|railway|road_)/.test(l.id))) expect(layer.layout.visibility, layer.id).toBe('none')
  for (const id of ['water_name', 'place_other', 'place_suburb', 'place_village']) expect(find(style, id).layout.visibility).toBe('none')
  expect(find(style, 'ne2_shaded')).toBeUndefined()
  expect(style.sources.ne2_shaded).toBeUndefined()
})

test('names come in by size as you zoom in: countries, then regions, big cities, cities and towns', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })
  const ladder = ['place_state', 'place_city_large', 'place_city', 'place_town'].map(id => find(style, id).minzoom)

  expect(ladder).toEqual([4, 5, 6, 8])
  for (const layer of starting(style, 'place_country')) {
    expect(layer.minzoom, layer.id).toBeUndefined()
    expect(layer.maxzoom, layer.id).toBe(10)
  }
})

test('country names are the biggest, then cities, with regions quiet and towns smallest', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })
  const size = id => find(style, id).layout['text-size']

  for (const layer of starting(style, 'place_country')) {
    expect(layer.layout['text-size'], layer.id).toEqual(['interpolate', ['linear'], ['zoom'], 1, 12, 4, 16, 6, 20])
    expect(layer.layout['text-font'], layer.id).toEqual(['Noto Sans Bold'])
    expect(layer.paint['text-color'], layer.id).toBe(CALM.label)
  }
  expect([size('place_city_large'), size('place_city'), size('place_state'), size('place_town')]).toEqual([15, 14, 13, 13])
  expect(find(style, 'place_city').layout['text-font']).toEqual(['Noto Sans Bold'])
  expect(find(style, 'place_state').layout['text-font']).toEqual(['Noto Sans Regular'])
  expect(find(style, 'place_town').layout['text-font']).toEqual(['Noto Sans Regular'])
  expect(find(style, 'place_state').paint['text-color']).toBe(CALM.faint)
})

test('every label gets a night halo', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })

  for (const layer of style.layers.filter(l => l.type === 'symbol')) {
    expect(layer.paint['text-halo-color']).toBe(CALM.halo)
    expect(layer.paint['text-halo-width']).toBe(1.6)
    expect(layer.layout['text-transform']).toBe('none')
  }
})



// ROADS

test('the Roads switch brings back highway lines in three quiet shades, never their labels', () => {
  const style = starlingStyle(source, { roads: true, light: 'normal' })
  const lines = style.layers.filter(l => l.id.startsWith('highway') && l.type === 'line')

  expect(lines.every(l => l.layout.visibility === 'visible')).toBe(true)
  expect(starting(style, 'highway_motorway').find(l => l.type === 'line').paint['line-color']).toBe(CALM.motorway)
  expect(starting(style, 'highway_major').find(l => l.type === 'line').paint['line-color']).toBe(CALM.major)
  expect(find(style, 'highway_minor').paint['line-color']).toBe(CALM.road)
  expect(style.layers.filter(l => l.id.startsWith('highway') && l.type === 'symbol').every(l => l.layout.visibility === 'none')).toBe(true)
})



// LIGHT POLLUTION

test('light pollution sits under the roads, borders and labels, in two views', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', lights: 'night' })
  const ids = style.layers.map(layer => layer.id)
  const firstRoad = ids.findIndex(id => /^(road_|highway)/.test(id))

  expect(ids.indexOf('night-lights')).toBe(firstRoad - 2)
  expect(ids.indexOf('darkness-steps')).toBe(firstRoad - 1)
  expect(style.sources['night-lights']).toMatchObject({ type: 'raster', tileSize: 256, maxzoom: 8, tiles: [lightTileUrl('night', 'normal')], attribution: 'NASA Black Marble' })
  expect(style.sources['darkness-steps']).toMatchObject({ type: 'raster', tileSize: 256, maxzoom: STEPS_SMOOTH_ZOOM, tiles: [lightTileUrl('steps', 'normal')], attribution: 'Light pollution: Falchi et al. 2016, CC BY-NC 4.0' })
  for (const id of ['night-lights', 'darkness-steps']) expect(find(style, id).paint['raster-fade-duration']).toBe(0)
})

test('only the picked view shows, and none when light pollution is off', () => {
  const visible = lights => ['night-lights', 'darkness-steps'].map(id => find(starlingStyle(source, { roads: false, light: 'normal', lights }), id).layout.visibility)

  expect(visible('night')).toEqual(['visible', 'none'])
  expect(visible('steps')).toEqual(['none', 'visible'])
  expect(visible('off')).toEqual(['none', 'none'])
})

test('red light asks for red tiles', () => {
  expect(starlingStyle(source, { roads: false, light: 'red', lights: 'night' }).sources['night-lights'].tiles).toEqual([lightTileUrl('night', 'red')])
})



// RED LIGHT

test('red light turns every color into the same red, by brightness', () => {
  expect(toRed('#ffffff')).toBe('#ff8f70')
  expect(toRed('#000000')).toBe('#000000')
  expect(paletteFor('red').land).toBe(toRed(CALM.land))
  expect(paletteFor('normal')).toBe(CALM)
  expect(find(starlingStyle(source, { roads: false, light: 'red' }), 'background').paint['background-color']).toBe(toRed(CALM.land))
})



// MISSING PICTURES

test('no layer asks for a pattern picture OpenFreeMap’s sprite doesn’t have', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })

  for (const layer of style.layers) expect(layer.paint['fill-pattern'], layer.id).toBeUndefined()
})



// TOWN LABELS

test('town labels ask for no dot picture, since OpenFreeMap’s sprite has none', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })

  for (const id of ['place_town', 'place_city', 'place_city_large']) expect(find(style, id).layout['icon-image'], id).toBeUndefined()
})



// CLOUDS

test('starlingStyle adds the cloud layers only when given a cloud scene', () => {
  const frames = [{ time: 1, world: 1, worldNext: null, blend: 0, sharp: true }]
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: { frames, loading: [0], shownFrame: frames[0], near: null, light: 'normal' } })

  expect(starting(style, 'clouds-')).toHaveLength(1)
  expect(starting(starlingStyle(source, { roads: false, light: 'normal' }), 'clouds-')).toHaveLength(0)
})
