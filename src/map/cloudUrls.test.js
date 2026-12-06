import { expect, test } from 'vitest'
import { capabilitiesUrl, cloudTileUrl, mapUrl, readCloudUrl, SHARP_LAYER } from './cloudUrls.js'



// TILE ADDRESSES

test('cloudTileUrl keeps MapLibre’s {z}/{x}/{y} and readCloudUrl reads it back', () => {
  const frame = { time: 1764978000000, world: 1764975600000, worldNext: 1764979200000, blend: 0.25, sharp: true }
  const url = cloudTileUrl(frame, { near: { latitude: 38.6271, longitude: -90.1994 }, light: 'normal' })

  expect(url.startsWith('starling-clouds://{z}/{x}/{y}?')).toBe(true)
  expect(readCloudUrl(url.replace('{z}/{x}/{y}', '6/15/24'))).toEqual({ z: 6, x: 15, y: 24, frame, near: { latitude: 38.63, longitude: -90.2 }, light: 'normal' })
})

test('cloudTileUrl changes with reach and light so tiles redraw', () => {
  const frame = { time: 1, world: 1, worldNext: null, blend: 0, sharp: false }
  const urls = new Set([cloudTileUrl(frame, { near: null, light: 'normal' }), cloudTileUrl(frame, { near: null, light: 'red' }), cloudTileUrl(frame, { near: { latitude: 1, longitude: 2 }, light: 'normal' })])

  expect(urls.size).toBe(3)
})

test('readCloudUrl reads an empty next and an empty near as null', () => {
  const frame = { time: 1, world: 1, worldNext: null, blend: 0, sharp: false }
  const read = readCloudUrl(cloudTileUrl(frame, { near: null, light: 'red' }).replace('{z}/{x}/{y}', '2/1/1'))

  expect(read.frame).toEqual(frame)
  expect(read.near).toBe(null)
})



test('readCloudUrl copes with a missing near and next', () => {
  const read = readCloudUrl('starling-clouds://2/1/1?time=1&world=1&blend=0&sharp=0&light=red')

  expect(read.near).toBe(null)
  expect(read.frame.worldNext).toBe(null)
})



// PHOTO ADDRESSES

test('capabilitiesUrl and mapUrl ask nowCOAST in the right shape', () => {
  expect(capabilitiesUrl(SHARP_LAYER)).toBe('https://nowcoast.noaa.gov/geoserver/satellite/goes_longwave_imagery/wms?service=WMS&request=GetCapabilities&version=1.3.0')

  const query = new URL(mapUrl(SHARP_LAYER, Date.parse('2026-12-05T21:00:00Z'), [1, 2, 3, 4])).searchParams

  expect(query.get('crs')).toBe('EPSG:3857')
  expect(query.get('bbox')).toBe('1,2,3,4')
  expect(query.get('width')).toBe('256')
  expect(query.get('time')).toBe('2026-12-05T21:00:00.000Z')
  expect(query.get('transparent')).toBe('true')
})
