import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PassesView } from './Passes.jsx'



// HELPERS

const PLACE = { name: 'Kansas City', region: 'Missouri', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago' }
const OSLO = { name: 'Oslo', latitude: 59.91, longitude: 10.75, timeZone: 'Europe/Oslo' }
const NOW = new Date('2026-12-03T22:05:00Z')

function pass(id, start) {
  const track = Array.from({ length: 29 }, (_, i) => ({ az: 292 - i * 6, alt: i <= 14 ? 10 + i * 2.7 : 48 - (i - 14) * 1.9 }))

  return {
    id, station: 'iss', start, peak: new Date(start.getTime() + 190 * 1000), end: new Date(start.getTime() + 350 * 1000),
    a: { az: 292, alt: 10 }, p: { az: 215, alt: 48, range: 560 }, e: { az: 125, alt: 22 },
    ends: 'fades', mag: -3.4, track, tail: [], cloudy: false,
  }
}

const PASSES = [pass('one', new Date('2026-12-04T00:12:10Z')), pass('two', new Date('2026-12-04T23:24:30Z'))]

function page(props = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <PassesView place={PLACE} isSample={false} now={NOW} status="ready" passes={PASSES} advanced={false} onRetry={() => {}} {...props} />
    </MemoryRouter>
  )
}



// PAGE

test('the page has its title, line, place and date', () => {
  const html = page()

  expect(html).toContain('Space station passes')
  expect(html).toContain('See when the station flies over you!')
  expect(html).toContain('Kansas City, Missouri · Thursday, December 3')
  expect(html).toContain('id="next-pass"')
  expect(html).toContain('This week')
  expect(html).toContain('How to spot it')
  expect(html).toContain('Meet the stations')
})

test('the sample place is tagged', () => {
  expect(page({ isSample: true })).toContain('Kansas City, Missouri (sample)')
})

test('old orbit data gets a gentle note', () => {
  expect(page({ status: 'stale' })).toContain('Times may be a few minutes off until we can get fresh orbit data.')
  expect(page()).not.toContain('Times may be a few minutes off')
})

test('failed orbit data offers Try again, and no passes says why', () => {
  expect(page({ status: 'failed', passes: [] })).toContain('Couldn’t reach the orbit data right now.')
  expect(page({ passes: [] })).toContain('No visible passes this week')
})

test('while loading, the card says it is working', () => {
  expect(page({ status: 'loading', passes: [] })).toContain('Finding the next pass…')
})

test('a place too far north says which stations never rise high enough', () => {
  expect(page({ place: OSLO })).toContain('Tiangong and Hubble never rise high enough to see from Oslo.')
})

test('the credit line names CelesTrak, satellite.js and Open-Meteo', () => {
  const html = page()

  expect(html).toContain('CelesTrak')
  expect(html).toContain('satellite.js')
  expect(html).toContain('Open-Meteo')
})


test('far north, where no station rises, the card says so instead of “come back soon”', () => {
  const html = page({ place: { name: 'Tromsø', latitude: 69.6, longitude: 18.9, timeZone: 'Europe/Oslo' }, passes: [] })

  expect(html).toContain('The ISS, Tiangong and Hubble never rise high enough to see from Tromsø.')
  expect(html).not.toContain('come back within a week or two')
})
