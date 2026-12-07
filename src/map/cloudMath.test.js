import { expect, test } from 'vitest'
import { blockBox, blockKeys, cloudiness, drawnCloud, lookupCloud, milesBetween, mixPixel, NO_DATA, poleFade, ringFade, ringLine, sampleBlock, sharpWeight, storedPixel, tileBox, tileInsideRing, tileSpot, tileTouchesRing, worldAt } from './cloudMath.js'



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

test('tileInsideRing is true only for tiles that sit wholly inside the unfaded part of the ring', () => {
  const home = { latitude: 38.63, longitude: -90.2 }
  const { x, y } = tileSpot(10, home.longitude, home.latitude)
  expect(tileInsideRing(home, 10, x, y)).toBe(true)
  expect(tileInsideRing(home, 6, 15, 24)).toBe(false)
  expect(tileInsideRing(home, 6, 40, 24)).toBe(false)
})

test('tileInsideRing works across the date line', () => {
  const fiji = { latitude: -17.8, longitude: 179.99 }
  const { y } = tileSpot(10, 179.99, -17.8)
  expect(tileInsideRing(fiji, 10, 0, y)).toBe(true)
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

test('a pixel with no photo data at all is stored as unknown and paints no cloud', () => {
  expect(storedPixel({ close: null, now: null, later: null, blend: 0, lat: 78, lon: 15, allSharp: false })).toBe(NO_DATA)
  expect(drawnCloud(NO_DATA)).toBe(0)
})

test('a pixel whose world photo failed to load is stored as unknown, never as clear', () => {
  const failedNow = { close: null, now: null, later: 0.6, blend: 0.5, lat: 55, lon: 10, allSharp: false, lost: true }
  const handover = { close: 0.8, now: null, later: null, blend: 0, lat: 49.4, lon: -100, allSharp: false, lost: true }
  expect(storedPixel(failedNow)).toBe(NO_DATA)
  expect(storedPixel(handover)).toBe(NO_DATA)
})

test('a lost world photo does not matter where the sharp photo alone decides the pixel', () => {
  const deep = { close: 0.8, now: null, later: null, blend: 0, lat: 38, lon: -90, allSharp: false, lost: true }
  const all = { close: 0.8, now: null, later: null, blend: 0, lat: 49.4, lon: -100, allSharp: true, lost: true }
  expect(drawnCloud(storedPixel(deep))).toBeCloseTo(0.8, 2)
  expect(drawnCloud(storedPixel(all))).toBeCloseTo(0.8, 2)
})

test('a stored pixel draws exactly as mixPixel, pole fade included', () => {
  const north = { close: null, now: 1, later: 1, blend: 0, lat: 71, lon: 25, allSharp: false }
  const sharp = { close: 0.8, now: null, later: null, blend: 0, lat: 38, lon: -90, allSharp: true }
  const later = { close: null, now: null, later: 0.6, blend: 0.5, lat: 55, lon: 10, allSharp: false }

  expect(drawnCloud(storedPixel(north))).toBeCloseTo(mixPixel(north), 2)
  expect(drawnCloud(storedPixel(sharp))).toBeCloseTo(0.8, 2)
  expect(drawnCloud(storedPixel(later))).toBeCloseTo(0.3, 2)
})

test('the lookup is unknown where the world picture fades toward the pole or has no data', () => {
  expect(lookupCloud(25, 69.65, 18.96)).toBe(null)
  expect(lookupCloud(0, 78.22, 15.65)).toBe(null)
  expect(lookupCloud(NO_DATA, 40, 10)).toBe(null)
})

test('the lookup reads the stored cloudiness everywhere else', () => {
  expect(lookupCloud(127, 60, 10)).toBeCloseTo(0.5)
  expect(lookupCloud(254, 38, -90)).toBe(1)
  expect(lookupCloud(0, -60, -70)).toBe(0)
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
