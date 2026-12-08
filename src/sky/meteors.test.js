import { expect, test } from 'vitest'
import { SHOWERS } from './catalog/showers.js'
import { activeShowers, defaultShape, meteorRate, nextShower, peakTime, showerZhr, solarOffset } from './meteors.js'



// HELPERS

const HOUR = 60 * 60 * 1000
const byName = name => SHOWERS.find(shower => shower.name === name)



// TESTS

test('the Taurids and Leonids are active in mid-November', () => {
  const names = activeShowers(new Date('2026-11-14T03:00:00Z')).map(shower => shower.name)
  expect(names).toEqual(['Southern Taurids', 'Northern Taurids', 'Leonids', 'November Orionids'])
})

test('the Geminids are not active yet in mid-November', () => {
  const names = activeShowers(new Date('2026-11-14T03:00:00Z')).map(shower => shower.name)
  expect(names).not.toContain('Geminids')
})

test('the Quadrantids span the new year', () => {
  expect(activeShowers(new Date('2027-01-02T10:00:00Z')).map(shower => shower.name)).toContain('Quadrantids')
  expect(activeShowers(new Date('2026-12-30T10:00:00Z')).map(shower => shower.name)).toContain('Quadrantids')
})

test('the offset from the peak is counted across years', () => {
  const [quadrantids] = activeShowers(new Date('2026-12-30T10:00:00Z')).filter(shower => shower.name === 'Quadrantids')
  expect(solarOffset(quadrantids, new Date('2026-12-30T10:00:00Z'))).toBeCloseTo(-5.2, 0)
  expect(quadrantids.zhrNow).toBeLessThan(quadrantids.zhr / 2)
})

test('meteor rate follows the radiant height', () => {
  const shower = { zhrNow: 100 }
  expect(meteorRate(shower, -5)).toBe(0)
  expect(meteorRate(shower, 90)).toBe(100)
  expect(meteorRate(shower, 30)).toBe(50)
})



// SHAPES

const DAY = 24 * HOUR

test('Geminids a week early are about 8 an hour, not 40', () => {
  const geminids = byName('Geminids')
  expect(showerZhr(geminids, new Date('2026-12-08T08:00:00Z'))).toBeGreaterThan(4)
  expect(showerZhr(geminids, new Date('2026-12-08T08:00:00Z'))).toBeLessThan(12)
})

test('Geminids rise slowly and fall fast', () => {
  const geminids = byName('Geminids')
  const peak = peakTime(geminids, 2026)
  const before = showerZhr(geminids, new Date(peak.getTime() - 2 * DAY))
  const after = showerZhr(geminids, new Date(peak.getTime() + 2 * DAY))
  expect(showerZhr(geminids, peak)).toBeGreaterThan(geminids.zhr * 0.97)
  expect(before).toBeGreaterThan(after)
})

test('every shower has a shape, measured or from its active dates', () => {
  SHOWERS.forEach(shower => expect((shower.shape ?? defaultShape(shower)).rise).toBeGreaterThan(0))
})

test('default shape falls to a tenth at the ends of the active dates', () => {
  const shape = defaultShape({ start: '03-01', end: '03-21', peak: '03-11' })
  expect(10 ** (-shape.rise * 10.1)).toBeCloseTo(0.1, 1)
  expect(shape.fall).toBe(shape.rise)
})



// PEAKS

test('peaks land within an hour of the published 2026 times', () => {
  const published = [
    ['Quadrantids', '2026-01-03T21:00Z'],
    ['Lyrids', '2026-04-22T19:40Z'],
    ['Draconids', '2026-10-09T01:00Z'],
    ['Leonids', '2026-11-17T23:49Z'],
    ['Geminids', '2026-12-14T14:00Z'],
  ]

  for (const [name, time] of published) {
    expect(Math.abs(peakTime(byName(name), 2026) - new Date(time))).toBeLessThan(HOUR)
  }
})

test('the next strong shower comes from the real peak times', () => {
  expect(nextShower(new Date('2026-12-01T00:00Z'))).toMatchObject({ name: 'Geminids' })
})
