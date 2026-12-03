import { describe, expect, it } from 'vitest'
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
