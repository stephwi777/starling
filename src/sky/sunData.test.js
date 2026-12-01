import { expect, test } from 'vitest'
import { groupsFor } from './sun.js'
import { archiveUrl, firstLoaded, latestUrl, parseChances, parseFlares, parseRegions, parseStorm, slotsBefore } from './sunData.js'



// HELPERS

const NOW = new Date('2026-11-27T00:45:00Z')

function region(overrides) {
  return {
    observed_date: '2026-11-26', region: 4581, location: 'S06W62', area: 10, extent: 1, number_spots: 1, mag_class: 'A',
    c_flare_probability: 5, m_flare_probability: 1, x_flare_probability: 1, c_xray_events: 0, m_xray_events: 0, x_xray_events: 0,
    ...overrides,
  }
}



// NASA ADDRESSES

test('archive pictures sit at predictable 15-minute addresses in UTC', () => {
  expect(archiveUrl('HMIIC', new Date('2026-11-26T23:45:00Z'))).toBe('https://sdo.gsfc.nasa.gov/assets/img/browse/2026/11/26/20261126_234500_1024_HMIIC.jpg')
  expect(archiveUrl('HMIB', new Date('2026-01-05T03:00:00Z'), 256)).toBe('https://sdo.gsfc.nasa.gov/assets/img/browse/2026/01/05/20260105_030000_256_HMIB.jpg')
})

test('the newest pictures carry the 15-minute slot so the browser fetches a fresh copy', () => {
  expect(latestUrl('0131', NOW)).toBe(`https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0131.jpg?slot=${Math.floor(NOW.getTime() / 900000)}`)
})

test('slots to try start 20 minutes back and step back 15 minutes at a time', () => {
  const slots = slotsBefore(NOW, 3)

  expect(slots.map(slot => slot.toISOString())).toEqual(['2026-11-27T00:15:00.000Z', '2026-11-27T00:00:00.000Z', '2026-11-26T23:45:00.000Z'])
})



// NOAA

test('sunspot groups are grouped by day, without spotless patches', () => {
  const days = parseRegions([
    region(),
    region({ region: 4582, number_spots: 0, area: null }),
    region({ observed_date: '2026-11-25', region: 4579, mag_class: 'BG', m_xray_events: 2 }),
  ])

  expect(Object.keys(days).sort()).toEqual(['2026-11-25', '2026-11-26'])
  expect(days['2026-11-26']).toEqual([{ region: 4581, location: 'S06W62', date: '2026-11-26', area: 10, extent: 1, spots: 1, mag: 'A', small: 5, medium: 1, big: 1, cEvents: 0, mEvents: 0, xEvents: 0 }])
  expect(days['2026-11-25'][0].mEvents).toBe(2)
})

test('odd flare chances from NOAA become whole percents from 0 to 100', () => {
  const days = parseRegions([region({ c_flare_probability: 40.4, m_flare_probability: null, x_flare_probability: -0.2468 })])

  expect(days['2026-11-26'][0]).toMatchObject({ small: 40, medium: 0, big: 0 })
})

test('flare chances survive placing the group on the Sun', () => {
  const days = parseRegions([region({ location: 'N10E10', x_flare_probability: 15 })])

  expect(groupsFor(days, new Date('2026-11-26T12:00:00Z'))[0].big).toBe(15)
})

test('flares without a time are left out', () => {
  expect(parseFlares([{ max_time: 'Unk', max_class: 'C2.0' }, { max_time: null, max_class: 'M1.0' }])).toEqual([])
})

test('the newest picture that loads wins, trying a few at a time', async () => {
  const slots = slotsBefore(NOW, 12)
  const tried = []
  const probe = slot => {
    tried.push(slot)
    return Promise.resolve(slot.getTime() <= slots[7].getTime())
  }

  expect(await firstLoaded(slots, probe)).toEqual(slots[7])
  expect(tried.length).toBe(12)
})

test('no picture found gives nothing', async () => {
  expect(await firstLoaded(slotsBefore(NOW, 6), () => Promise.resolve(false))).toBe(null)
})

test('flares smaller than C are left out, newest first', () => {
  const flares = parseFlares([
    { max_time: '2026-11-20T11:30:00Z', max_class: 'C9.6' },
    { max_time: '2026-11-21T02:00:00Z', max_class: 'B4.0' },
    { max_time: '2026-11-22T05:00:00Z', max_class: 'M1.2' },
  ])

  expect(flares).toEqual([{ time: '2026-11-22T05:00:00Z', size: 'M1.2' }, { time: '2026-11-20T11:30:00Z', size: 'C9.6' }])
})

test('flare chances come from NOAA’s newest day', () => {
  const chances = parseChances([
    { date: '2026-11-25T00:00:00', c_class_1_day: 15, m_class_1_day: 5, x_class_1_day: 1 },
    { date: '2026-11-26T00:00:00', c_class_1_day: 10, m_class_1_day: 1, x_class_1_day: 1 },
  ])

  expect(chances).toEqual({ c: 10, m: 1, x: 1 })
})

test('the storm forecast gives the highest level and when it starts', () => {
  const scales = {
    0: { DateStamp: '2026-11-26', G: { Scale: '0' } },
    1: { DateStamp: '2026-11-26', G: { Scale: '0' } },
    2: { DateStamp: '2026-11-27', G: { Scale: '1' } },
    3: { DateStamp: '2026-11-28', G: { Scale: '2' } },
  }

  expect(parseStorm(scales, new Date('2026-11-26T18:00:00Z'), 'America/Chicago')).toEqual({ level: 1, when: 'tonight', peak: { level: 2, when: 'tomorrow' } })
})

test('on a US evening, NOAA’s next UTC day is still tonight', () => {
  const scales = { 1: { DateStamp: '2026-12-01', G: { Scale: '1' } }, 2: { DateStamp: '2026-12-02', G: { Scale: '0' } } }

  expect(parseStorm(scales, new Date('2026-12-01T01:00:00Z'), 'America/Chicago')).toEqual({ level: 1, when: 'today', peak: null })
})

test('a storm on NOAA’s day after tomorrow starts tomorrow evening in Chicago', () => {
  const scales = { 1: { DateStamp: '2026-12-01', G: { Scale: '0' } }, 2: { DateStamp: '2026-12-02', G: { Scale: '2' } } }

  expect(parseStorm(scales, new Date('2026-12-01T01:00:00Z'), 'America/Chicago')).toEqual({ level: 2, when: 'tomorrow', peak: null })
})

test('a storm happening now comes first', () => {
  const scales = { 0: { DateStamp: '2026-11-26', G: { Scale: '2' } }, 1: { DateStamp: '2026-11-26', G: { Scale: '0' } } }

  expect(parseStorm(scales, NOW, 'America/Chicago')).toEqual({ level: 2, when: 'now', peak: null })
})

test('no storm forecast gives nothing', () => {
  const calm = { 1: { DateStamp: '2026-11-26', G: { Scale: '0' } }, 2: { DateStamp: '2026-11-27', G: { Scale: null } } }

  expect(parseStorm(calm, NOW, 'America/Chicago')).toBe(null)
})

test('storms later in the week are named by weekday', () => {
  const later = { 1: { DateStamp: '2026-11-26', G: { Scale: '0' } }, 3: { DateStamp: '2026-11-29', G: { Scale: '1' } } }

  expect(parseStorm(later, new Date('2026-11-26T18:00:00Z'), 'America/Chicago')).toEqual({ level: 1, when: 'by Saturday', peak: null })
})
