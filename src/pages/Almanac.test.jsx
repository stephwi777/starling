import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import { stepDate, todayOf } from '../sky/almanac/days.js'
import { fmt } from '../sky/almanac/words.js'
import Almanac from './Almanac.jsx'



// HELPERS

const NOV_26 = { year: 2026, month: 11, day: 26 }
const calls = []

function page(address, mode = 'hobbyist') {
  const place = { place: SAMPLE_PLACE, isSample: true, setPlace: p => calls.push(p), openPicker: () => {} }
  const settings = { mode, setMode: () => {} }

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/tools/almanac${address}`]}>
      <PlaceContext value={place}>
        <SettingsContext value={settings}>
          <Almanac />
        </SettingsContext>
      </PlaceContext>
    </MemoryRouter>,
  )
}



// TITLE AND ARROWS

test('the address date shows as the title, after the arrows so they never move', () => {
  const html = page('?date=2026-11-26')

  expect(html).toContain('Thursday, November 26, 2026')
  expect(html.indexOf('aria-label="Next day"')).toBeLessThan(html.indexOf('<h2 aria-live="polite"'))
})

test('the arrows step a day, a month or a year, and stay inside 1900 to 2100', () => {
  expect(stepDate(NOV_26, 'day', 1)).toEqual({ year: 2026, month: 11, day: 27 })
  expect(stepDate(NOV_26, 'month', -1)).toEqual({ year: 2026, month: 10, day: 1 })
  expect(stepDate({ year: 2028, month: 2, day: 29 }, 'year', 1)).toEqual({ year: 2029, month: 2, day: 28 })
  expect(stepDate({ year: 2100, month: 12, day: 31 }, 'day', 1)).toEqual({ year: 2100, month: 12, day: 31 })
  expect(stepDate({ year: 1900, month: 1, day: 1 }, 'year', -1)).toEqual({ year: 1900, month: 1, day: 1 })
})

test('a date outside 1900 to 2100 opens today instead', () => {
  const today = todayOf(SAMPLE_PLACE.timeZone)
  const title = fmt(new Date(Date.UTC(today.year, today.month - 1, today.day, 18)), SAMPLE_PLACE.timeZone, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  expect(page('?date=2101-01-01')).toContain(title)
})



// VIEWS

test('the month view shows the Sun table for that month', () => {
  expect(page('?date=2026-11-26&view=month')).toContain('<caption>Sun in November 2026</caption>')
})

test('the year view starts working out the whole year', () => {
  expect(page('?date=2026-11-26&view=year')).toContain('Daylight through 2026')
})



// PLACE

test('a place in the address shows only here, with a way back, and never changes home', () => {
  const html = page('?date=2026-11-26&name=Troms%C3%B8&lat=69.65&lon=18.96&tz=Europe/Oslo')

  expect(html).toContain('<strong>Tromsø</strong>')
  expect(html).toContain('Back to my location')
  expect(html).toContain('Central European')
  expect(calls).toHaveLength(0)
})

test('the home place has no back link', () => {
  const html = page('?date=2026-11-26')

  expect(html).toContain('<strong>Kansas City, Missouri (sample)</strong>')
  expect(html).not.toContain('Back to my location')
})



// NOTES AND DETAILS

test('old dates warn that time zones may be off', () => {
  expect(page('?date=1960-06-01')).toContain('Time zones before 1970 may be off by an hour in some places.')
  expect(page('?date=2026-11-26')).not.toContain('before 1970')
})

test('clock-change days say so in the zone line', () => {
  expect(page('?date=2026-11-01')).toContain('Clocks go back an hour today.')
})

test('the Almanac leaves the Show details switch to the site footer', () => {
  expect(page('?date=2026-11-26')).not.toContain('Show details')
})



// ANOTHER PLACE

test('“Change place” opens the site’s own place box, worded for the Almanac', () => {
  const html = page('')

  expect(html).toContain('class="place-dialog"')
  expect(html).toContain('Show another place')
  expect(html).toContain('Only the Almanac changes. Your own place stays the same.')
  expect(html).not.toContain('Use my current location')
})
