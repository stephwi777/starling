import { describe, expect, it } from 'vitest'
import { readAddress, writeAddress } from './share.js'



// SHARE

describe('almanac address', () => {
  it('falls back to today and the day view', () => {
    const state = readAddress('?date=1850-01-01&view=weekly', '2026-12-02')

    expect(state.date).toEqual({ year: 2026, month: 12, day: 2 })
    expect(state.view).toBe('day')
    expect(state.topic).toBe('sun')
    expect(state.planet).toBe('Jupiter')
    expect(state.place).toBeNull()
  })

  it('reads a picked place', () => {
    const state = readAddress('?date=2026-06-21&view=month&topic=planets&planet=Mars&name=Troms%C3%B8&country=NO&lat=69.65&lon=18.96&tz=Europe%2FOslo', '2026-12-02')

    expect(state.view).toBe('month')
    expect(state.topic).toBe('planets')
    expect(state.planet).toBe('Mars')
    expect(state.place).toMatchObject({ name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo', source: 'search' })
  })

  it('ignores a broken place', () => {
    expect(readAddress('?lat=200&lon=5&tz=Europe%2FOslo&name=X', '2026-12-02').place).toBeNull()
  })

  it('leaves the home place out of the link', () => {
    const search = writeAddress({ date: { year: 2026, month: 11, day: 26 }, view: 'day', topic: 'sun', planet: 'Jupiter', place: null })

    expect(search).toBe('?date=2026-11-26&view=day')
  })

  it('leaves today out of the link, so a page left open overnight moves on to the new day', () => {
    const search = writeAddress({ date: { year: 2026, month: 12, day: 7 }, view: 'month', topic: 'sun', planet: 'Jupiter', place: null }, '2026-12-07')

    expect(search).toBe('?view=month&topic=sun')
    expect(readAddress(search, '2026-12-08').date).toEqual({ year: 2026, month: 12, day: 8 })
  })

  it('keeps a picked day that isn’t today in the link', () => {
    const search = writeAddress({ date: { year: 2026, month: 12, day: 25 }, view: 'day', topic: 'sun', planet: 'Jupiter', place: null }, '2026-12-07')

    expect(search).toBe('?date=2026-12-25&view=day')
  })

  it('writes the month topic and a picked place', () => {
    const place = { name: 'Tromsø', region: '', country: 'NO', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
    const search = writeAddress({ date: { year: 2026, month: 6, day: 21 }, view: 'month', topic: 'planets', planet: 'Mars', place })

    expect(search).toBe('?date=2026-06-21&view=month&topic=planets&planet=Mars&name=Troms%C3%B8&country=NO&lat=69.65&lon=18.96&tz=Europe%2FOslo')
  })
})
