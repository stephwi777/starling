import { expect, test } from 'vitest'
import { areaWords, auroraWords, calmWords, flareKind, flareRows, groupAt, groupsFor, lateWords, moodWords, parseLocation, SUN_FACTS, sunFact, shortTurning, sunSummary, tiltB0, turningWords, widthWords } from './sun.js'



// HELPERS

const RAD = Math.PI / 180
const NOW = new Date('2026-11-27T00:00:00Z')

function hoursAgo(hours) {
  return new Date(NOW.getTime() - hours * 60 * 60 * 1000).toISOString()
}



// GEOMETRY

test('NOAA locations become latitude and longitude, west positive', () => {
  expect(parseLocation('S06W62')).toEqual({ lat: -6, lon: 62 })
  expect(parseLocation('N18E22')).toEqual({ lat: 18, lon: -22 })
})

test('the Sun tilts toward us by up to 7.25 degrees through the year', () => {
  expect(tiltB0(new Date('2026-06-06T00:00:00Z')) / RAD).toBeCloseTo(0, 0)
  expect(tiltB0(new Date('2026-09-08T00:00:00Z')) / RAD).toBeCloseTo(7.25, 0)
  expect(tiltB0(new Date('2026-03-06T00:00:00Z')) / RAD).toBeCloseTo(-7.25, 0)
})

test('NOAA’s positions are for the end of the listed day, and groups turn west about 13.2 degrees a day', () => {
  const group = { region: 1, location: 'N00E10', date: '2026-11-26' }

  expect(groupAt(group, new Date('2026-11-27T00:00:00Z')).lon).toBeCloseTo(-10, 5)
  expect(groupAt(group, new Date('2026-11-28T00:00:00Z')).lon).toBeCloseTo(3.2, 5)
})

test('a group in the middle sits at the center, west is to the right, south is down', () => {
  const time = new Date('2026-06-06T00:00:00Z')
  const middle = groupAt({ location: 'N00W00', date: '2026-06-05' }, time)
  const west = groupAt({ location: 'N00W30', date: '2026-06-05' }, time)
  const south = groupAt({ location: 'S20W00', date: '2026-06-05' }, time)

  expect(middle.x).toBeCloseTo(0, 2)
  expect(middle.y).toBeCloseTo(0, 2)
  expect(west.x).toBeCloseTo(0.5, 2)
  expect(south.y).toBeGreaterThan(0.3)
})

test('groups past the edge are hidden', () => {
  const days = { '2026-11-26': [{ region: 1, location: 'N10W85', date: '2026-11-26', area: 50 }] }

  expect(groupsFor(days, new Date('2026-11-27T12:00:00Z'))).toEqual([])
})

test('a group just behind the edge stays hidden when the Sun tilts away there', () => {
  expect(groupAt({ location: 'S30W87', date: '2026-09-07' }, new Date('2026-09-08T00:00:00Z')).visible).toBe(false)
  expect(groupAt({ location: 'N30W87', date: '2026-09-07' }, new Date('2026-09-08T00:00:00Z')).visible).toBe(true)
})

test('groups come from the latest day on or before the chosen time, biggest first', () => {
  const days = {
    '2026-11-25': [{ region: 1, location: 'N10E10', date: '2026-11-25', area: 50 }],
    '2026-11-26': [{ region: 2, location: 'N10E10', date: '2026-11-26', area: 20 }, { region: 3, location: 'S10E20', date: '2026-11-26', area: 90 }],
  }

  expect(groupsFor(days, new Date('2026-11-26T05:00:00Z')).map(group => group.region)).toEqual([3, 2])
  expect(groupsFor(days, new Date('2026-11-25T23:00:00Z')).map(group => group.region)).toEqual([1])
})



// WORDS

test('sizes are said in Earths', () => {
  expect(widthWords({ extent: 2 })).toBe('About 2 Earths wide')
  expect(widthWords({ extent: 1 })).toBe('About 1 Earth wide')
  expect(widthWords({ extent: 0.5 })).toBe('Smaller than Earth')
  expect(areaWords({ area: 42 })).toBe('Its dark spots together cover about as much as 1 Earth.')
  expect(areaWords({ area: 420 })).toBe('Its dark spots together cover about as much as 10 Earths.')
  expect(areaWords({ area: 10 })).toBe('Its dark spots together cover less than one Earth.')
})

test('turning words follow the group’s side', () => {
  expect(shortTurning({ lon: -60 })).toBe('Turning into view')
  expect(shortTurning({ lon: 40 })).toBe('Facing Earth')
  expect(shortTurning({ lon: 60 })).toBe('Turning out of view')
  expect(turningWords({ lon: -66 })).toBe('Turning into view. It’ll reach the middle in about 5 days.')
  expect(turningWords({ lon: 10 })).toBe('Facing Earth right now.')
  expect(turningWords({ lon: 64 })).toBe('Turning out of view in about 2 days.')
  expect(turningWords({ lon: 85 })).toBe('Turning out of view today.')
})

test('magnetic classes are said in words, with the code kept small', () => {
  expect(calmWords('A')).toEqual({ words: 'Simple and calm', code: 'α' })
  expect(calmWords('BGD')).toEqual({ words: 'Very tangled, most likely to flare', code: 'βγδ' })
  expect(calmWords(null)).toEqual({ words: 'Not measured', code: '' })
})

test('flare letters become sizes', () => {
  expect(['C2.0', 'M1.5', 'X3.1'].map(flareKind)).toEqual(['Small', 'Medium', 'Big'])
})

test('summary of a spotless, calm day', () => {
  expect(sunSummary([], [], NOW)).toBe('No sunspots today. A spotless Sun! No flares in the past day. A calm day on the Sun.')
})

test('the summary doesn’t call the day calm when the flare list didn’t load', () => {
  expect(sunSummary([], [], NOW, { flaresFailed: true })).toBe('No sunspots today. A spotless Sun! NOAA’s flare list didn’t load.')
})

test('the summary can leave out the mood when the page shows it elsewhere', () => {
  expect(sunSummary([], [], NOW, { mood: false })).toBe('No sunspots today. A spotless Sun! No flares in the past day.')
})

test('the day’s mood follows the biggest flare in the past day', () => {
  expect(moodWords([], NOW)).toBe('Calm day')
  expect(moodWords([{ time: hoursAgo(3), size: 'M1.0' }], NOW)).toBe('Busy day')
  expect(moodWords([{ time: hoursAgo(3), size: 'X1.0' }], NOW)).toBe('Very busy day')
})

test('summary of a busy day', () => {
  const flares = [{ time: hoursAgo(6), size: 'X2.2' }, { time: hoursAgo(8), size: 'M1.0' }, { time: hoursAgo(30), size: 'X5.0' }]

  expect(sunSummary([{ extent: 17 }], flares, NOW)).toBe('1 sunspot group, the biggest about 16 Earths wide. 2 flares in the past day, the biggest big (X2.2). A very busy day on the Sun!')
})



// LATE PICTURES

test('a picture more than two hours old is called out with its time', () => {
  expect(lateWords(new Date('2026-11-26T15:15:00Z'), new Date('2026-11-26T17:30:00Z'), 'America/Chicago')).toBe('NASA’s newest picture is from 9:15am.')
  expect(lateWords(new Date('2026-11-26T16:00:00Z'), new Date('2026-11-26T17:30:00Z'), 'America/Chicago')).toBe(null)
})



// AURORA

test('the aurora note says when a storm is already under way', () => {
  expect(auroraWords({ storm: { level: 2, when: 'now', peak: null }, flares: [], now: NOW }).text).toMatch(/^A moderate geomagnetic storm is under way right now\./)
})

test('the aurora note doesn’t speak for NOAA when the forecast didn’t load', () => {
  expect(auroraWords({ storm: null, stormFailed: true, flares: [], now: NOW }).text).toBe('NOAA’s storm forecast didn’t load, so we can’t say right now.')
})

test('the aurora note mentions a stronger storm later in the forecast', () => {
  const note = auroraWords({ storm: { level: 1, when: 'today', peak: { level: 3, when: 'by Wednesday' } }, flares: [], now: NOW })

  expect(note.text).toMatch(/^NOAA expects a minor geomagnetic storm today, and a strong one by Wednesday\./)
})

test('the aurora note says not likely when nothing is coming', () => {
  expect(auroraWords({ storm: null, flares: [], now: NOW })).toEqual({
    likely: false,
    text: 'Not likely right now. NOAA doesn’t expect any geomagnetic storms in the next three days.',
  })
})

test('the aurora note passes on NOAA’s storm forecast', () => {
  const note = auroraWords({ storm: { level: 1, when: 'tomorrow' }, flares: [], now: NOW })

  expect(note.likely).toBe(true)
  expect(note.text).toBe('NOAA expects a minor geomagnetic storm tomorrow. Big flares often send a cloud of solar material toward Earth, and it can spark auroras a day or two later.')
})

test('the aurora note mentions a recent big flare when no storm is forecast', () => {
  const note = auroraWords({ storm: null, flares: [{ time: hoursAgo(20), size: 'M5.0' }], now: NOW })

  expect(note.likely).toBe(false)
  expect(note.text).toMatch(/^A medium flare went off in the past day\. If it sent a cloud of solar material our way, auroras could follow a day or two later\. NOAA doesn’t expect a storm yet\.$/)
})



// FACTS

test('a different Sun fact each day, cycling through the list', () => {
  const first = sunFact(new Date('2026-12-01T12:00:00Z'))
  const next = sunFact(new Date('2026-12-02T12:00:00Z'))

  expect(SUN_FACTS).toContain(first)
  expect(next).not.toBe(first)
  expect(sunFact(new Date(Date.parse('2026-12-01T12:00:00Z') + SUN_FACTS.length * 86400000))).toBe(first)
})


test('small flares fold into one row per day, while medium and big flares keep their own rows', () => {
  const flares = [
    { time: '2026-12-02T21:39:00Z', size: 'C1.9' },
    { time: '2026-12-02T20:25:00Z', size: 'C9.1' },
    { time: '2026-12-02T15:08:00Z', size: 'M1.1' },
    { time: '2026-12-02T10:46:00Z', size: 'C3.4' },
    { time: '2026-12-02T03:27:00Z', size: 'C1.0' },
    { time: '2026-12-01T23:56:00Z', size: 'C1.5' },
  ]
  const rows = flareRows(flares, 'America/Chicago')

  expect(rows.map(row => [row.count, row.size])).toEqual([[3, 'C9.1'], [1, 'M1.1'], [2, 'C1.5']])
  expect(rows[0].day).toBe(rows[1].day)
  expect(rows[1].time).toBe('2026-12-02T15:08:00Z')
  expect(rows[2].time).toBe(null)
  expect(rows[2].latest).toBe('2026-12-02T03:27:00Z')
})

test('a lone small flare on a day keeps its own time', () => {
  const rows = flareRows([{ time: '2026-12-02T21:39:00Z', size: 'C1.9' }], 'America/Chicago')

  expect(rows).toEqual([{ count: 1, size: 'C1.9', time: '2026-12-02T21:39:00Z', latest: '2026-12-02T21:39:00Z', day: rows[0].day }])
})
