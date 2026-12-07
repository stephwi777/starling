import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import DayView from './DayView.jsx'



// HELPERS

const NOV_26 = { year: 2026, month: 11, day: 26 }
const TROMSO = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }

function day(options = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <DayView place={SAMPLE_PLACE} d={NOV_26} details={false} now={null} isHome soon={false} {...options} />
    </MemoryRouter>,
  )
}



// DAY VIEW

test('the rise and set table has a caption and a row for each body', () => {
  const html = day()

  expect(html).toContain('<caption class="visually-hidden">Rise, highest and set times on November 26, 2026</caption>')
  expect(html.match(/<th scope="row"/g)).toHaveLength(9)
  expect(html).toMatch(/7:1[234]am/)
})

test('details add each planet’s brightness, constellation and distance from the Sun', () => {
  expect(day()).not.toContain('from the Sun')
  expect(day({ details: true })).toContain('° from the Sun</span>')
})

test('the day strip is a picture hidden from screen readers', () => {
  expect(day()).toContain('<div class="strip" aria-hidden="true">')
})

test('a midnight-Sun day says so in words with no broken numbers', () => {
  const html = day({ place: TROMSO, d: { year: 2026, month: 6, day: 21 } })

  expect(html).toContain('No sunrise today')
  expect(html).not.toContain('NaN')
})

test('the forecast link shows only for the home place in the next week', () => {
  expect(day()).not.toContain('See the forecast on Tonight')
  expect(day({ soon: true })).toContain('See the forecast on Tonight')
  expect(day({ soon: true, isHome: false })).not.toContain('See the forecast on Tonight')
})

test('a polar-night day says the Sun stays down and below the horizon', () => {
  const html = day({ place: TROMSO, d: { year: 2026, month: 12, day: 21 } })

  expect(html).toContain('Sun at its highest, still below the horizon in the south')
  expect(html).toContain('The Sun stays down all day')
  expect(html).not.toContain('<dd>No sunset</dd>')
})

test('a skipped date says so plainly with no empty rows', () => {
  const apia = { name: 'Apia', latitude: -13.83, longitude: -171.76, timeZone: 'Pacific/Apia' }
  const html = day({ place: apia, d: { year: 2011, month: 12, day: 30 } })

  expect(html).toContain('This date was skipped here: clocks jumped a whole day, straight from Thursday, December 29 to Saturday, December 31.')
  expect(html).not.toContain('No sunrise today')
  expect(html).not.toContain('class="strip"')
  expect(html).not.toContain('NaN')
})
