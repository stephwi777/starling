import { describe, expect, it, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { monthTable, toCsv } from './month.js'



// MONTH

describe('almanac month table', () => {
  it('lays out twilight with morning and evening groups', () => {
    const table = monthTable(SAMPLE_PLACE, 'twilight', 'Jupiter', { year: 2026, month: 11, day: 26 }, false)

    expect(table.title).toBe('Twilight in November 2026')
    expect(table.rows).toHaveLength(30)
    expect(table.columns).toHaveLength(6)
    expect(table.groups.map(group => group.name)).toEqual(['Morning', 'Evening'])
    expect(table.rows[0].day).toEqual({ year: 2026, month: 11, day: 1 })
  })

  it('names the planet in the title', () => {
    const table = monthTable(SAMPLE_PLACE, 'planets', 'Saturn', { year: 2026, month: 2, day: 1 }, false)

    expect(table.title).toBe('Saturn in February 2026')
    expect(table.columns).toEqual(['Rises', 'Highest', 'Sets', 'Brightness', 'Sky'])
    expect(table.rows).toHaveLength(28)
  })

  it('shows the Moon phase in each row', () => {
    const table = monthTable(SAMPLE_PLACE, 'moon', 'Jupiter', { year: 2026, month: 11, day: 1 }, false)

    expect(table.rows[1].cells[1].main).toBe('None')
    expect(table.rows[0].cells[0].angle).toBeTypeOf('number')
  })

  it('writes a spreadsheet file', () => {
    const csv = toCsv({ columns: ['Moonless'], rows: [{ day: { year: 2026, month: 11, day: 1 }, cells: [{ main: '6:32pm–8:00pm, 9:00pm–5:49am' }] }] })

    expect(csv).toBe('Date,Moonless\n2026-11-01,"6:32pm–8:00pm, 9:00pm–5:49am"\n')
  })
})



// POLAR AND SKIPPED DAYS

const TROMSO = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
const SVALBARD = { latitude: 78.22, longitude: 15.65, timeZone: 'Arctic/Longyearbyen' }
const LONDON = { latitude: 51.51, longitude: -0.13, timeZone: 'Europe/London' }
const APIA = { latitude: -13.83, longitude: -171.76, timeZone: 'Pacific/Apia' }

function mains(place, topic, d) {
  return monthTable(place, topic, 'Jupiter', d, false).rows[d.day - 1].cells.map(c => c.main)
}

test('a midnight-Sun day says up all day instead of a dash', () => {
  const sun = mains(TROMSO, 'sun', { year: 2026, month: 6, day: 21 })

  expect(sun.slice(0, 3)).toEqual(['Up all day', 'Up all day', 'Up all day'])
  expect(mains(TROMSO, 'twilight', { year: 2026, month: 6, day: 21 })).toEqual(Array(6).fill('Up all day'))
})

test('a polar-night day says down all day and names twilight that never comes', () => {
  expect(mains(TROMSO, 'sun', { year: 2026, month: 12, day: 21 }).slice(0, 3)).toEqual(['Down all day', 'Down all day', 'Down all day'])

  const twilight = mains(SVALBARD, 'twilight', { year: 2026, month: 12, day: 21 })

  expect(twilight[2]).toBe('Sun too low')
  expect(twilight[3]).toBe('Sun too low')
  expect(twilight[0]).toMatch(/am$/)
})

test('a summer night that never gets fully dark says so', () => {
  const twilight = mains(LONDON, 'twilight', { year: 2026, month: 6, day: 21 })

  expect(twilight[0]).toBe('Twilight all night')
  expect(twilight[5]).toBe('Twilight all night')
  expect(twilight.join(' ')).not.toContain('—')
})

test('a skipped date says so in every column', () => {
  const table = monthTable(APIA, 'sun', 'Jupiter', { year: 2011, month: 12, day: 1 }, false)

  expect(table.rows[29].cells.map(c => c.main)).toEqual(Array(5).fill('Skipped'))
})
