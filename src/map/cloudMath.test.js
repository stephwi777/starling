import { expect, test } from 'vitest'
import { blockBox, blockKeys, cloudiness, milesBetween, mixPixel, NO_DATA, poleFade, ringFade, ringLine, sampleBlock, sharpWeight, tileBox, tileSpot, tileTouchesRing, worldAt } from './cloudMath.js'



test('cloudiness is 0 for warm ground and 1 for cold cloud tops', () => {
  expect(cloudiness(100)).toBe(0)
  expect(cloudiness(230)).toBe(1)
  expect(cloudiness(165)).toBeGreaterThan(0.3)
})

test('tileBox of tile 0/0/0 is the whole Mercator square', () => {
  const [west, south, east, north] = tileBox(0, 0, 0)
  expect(east - west).toBeCloseTo(2 * Math.PI * 6378137)
  expect(north).toBeCloseTo(-south)
})

test('sharpWeight is 1 deep inside the sharp area, 0 on its north edge', () => {
  expect(sharpWeight(38.6, -90.2)).toBe(1)
  expect(sharpWeight(50.4, -100)).toBe(0)
  expect(sharpWeight(49.4, -100)).toBeCloseTo(0.5)
})

test('poleFade fades the worldwide picture over its last 5 degrees', () => {
  expect(poleFade(60)).toBe(1)
  expect(poleFade(-72.7)).toBe(0)
})

test('ringFade fades cloud over the last 15 miles of the ring', () => {
  const home = { latitude: 38.63, longitude: -90.2 }
  expect(ringFade(home, home)).toBe(1)
  expect(ringFade(home, { latitude: 38.63 + 151 / 69.05, longitude: -90.2 })).toBe(0)
})

test('tileTouchesRing skips tiles wholly outside the ring', () => {
  const home = { latitude: 38.63, longitude: -90.2 }
  expect(tileTouchesRing(home, 6, 15, 24)).toBe(true)
  expect(tileTouchesRing(home, 6, 40, 24)).toBe(false)
})

test('tileTouchesRing works across the date line', () => {
  const fiji = { latitude: -17.8, longitude: 179.9 }
  const [x, y] = [0, Math.floor(((1 - Math.log(Math.tan(Math.PI / 4 + (-17.8 * Math.PI) / 360)) / Math.PI) / 2) * 64)]
  expect(tileTouchesRing(fiji, 6, x, y)).toBe(true)
})

test('blockKeys uses zoom-2 blocks up to tile zoom 4 and zoom-4 blocks deeper', () => {
  expect(blockKeys(3, tileBox(3, 2, 3)).every(key => key.bz === 2)).toBe(true)
  expect(blockKeys(6, tileBox(6, 15, 24)).every(key => key.bz === 4)).toBe(true)
})

test('blockKeys includes the neighbour whose overlap reaches the tile', () => {
  const keys = blockKeys(6, tileBox(6, 15, 24))
  expect(keys.length).toBeGreaterThan(1)
})

test('sampleBlock skips no-data pixels and returns null when all are missing', () => {
  const block = { ...blockBox(2, 1, 1), width: 2, height: 2, clouds: Uint8Array.from([NO_DATA, NO_DATA, NO_DATA, NO_DATA]) }
  expect(sampleBlock(block, 0, 0)).toBe(null)
})

test('worldAt crossfades two overlapping blocks instead of switching', () => {
  const left = { ...blockBox(4, 3, 5), width: 4, height: 4, clouds: new Uint8Array(16).fill(0) }
  const right = { ...blockBox(4, 4, 5), width: 4, height: 4, clouds: new Uint8Array(16).fill(254) }
  const mx = left.core[2]
  const my = (left.core[1] + left.core[3]) / 2
  const value = worldAt([left, right], mx, my)
  expect(value).toBeGreaterThan(0.2)
  expect(value).toBeLessThan(0.8)
})

test('mixPixel uses the sharp photo inside, the world picture outside, and blends in the handover band', () => {
  expect(mixPixel({ close: 0.8, now: 0.2, later: 0.2, blend: 0, lat: 38, lon: -90, allSharp: true })).toBe(0.8)
  expect(mixPixel({ close: null, now: 0.2, later: 0.6, blend: 0.5, lat: 55, lon: 10, allSharp: false })).toBeCloseTo(0.4)
  const edge = mixPixel({ close: 1, now: 0, later: 0, blend: 0, lat: 49.4, lon: -100, allSharp: false })
  expect(edge).toBeGreaterThan(0.2)
  expect(edge).toBeLessThan(0.8)
})

test('mixPixel fades the world picture out near its polar edge', () => {
  expect(mixPixel({ close: null, now: 1, later: 1, blend: 0, lat: 72, lon: 10, allSharp: false })).toBeLessThan(0.2)
})

test('tileSpot finds the tile and pixel under a point', () => {
  const { x, y, index } = tileSpot(0, 0, 0)
  expect([x, y]).toEqual([0, 0])
  expect(index).toBe(128 * 256 + 128)
})

test('ringLine is closed and 150 miles from home all round', () => {
  const home = { latitude: 64.8, longitude: -147.7 }
  const line = ringLine(home)
  expect(line[0]).toEqual(line.at(-1))
  line.forEach(([longitude, latitude]) => expect(milesBetween(home, { latitude, longitude })).toBeCloseTo(150, 0))
})

test('ringLine near the date line does not jump across the map', () => {
  const line = ringLine({ latitude: -17.8, longitude: 179.9 })
  line.slice(1).forEach(([lon], i) => expect(Math.abs(lon - line[i][0])).toBeLessThan(10))
})
