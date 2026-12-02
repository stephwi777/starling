import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { SkyColorsView } from './SkyColors.jsx'



// HELPERS

const PLACE = { name: 'Kansas City', region: 'Missouri', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago' }

function sunset(level) {
  return {
    kind: 'sunset', name: 'Sunset', when: '4:41pm', face: 'Face southwest · best from 4:31 to 5:01',
    level, word: level ? ['', 'Not much color', 'Some color', 'Could be lovely'][level] : null,
    reason: level ? 'Some clouds to catch the light, but not a perfect setup.' : null, numbers: null, start: new Date(0), end: new Date(1),
  }
}

function page(status, level) {
  const days = ['Today', 'Tomorrow', 'Saturday'].map((title, i) => ({ key: title, title, date: `Day ${i}`, weekday: title, shows: [sunset(level)], note: null }))

  return renderToStaticMarkup(
    <MemoryRouter>
      <SkyColorsView place={PLACE} isSample={false} status={status} days={days} updated={null} advanced={false} onRetry={() => {}} />
    </MemoryRouter>
  )
}



// STATES

test('when the weather fails, times still show with a way to try again', () => {
  const html = page('failed', null)

  expect(html).toContain('We couldn’t load the weather, so there are no color guesses right now.')
  expect(html).toContain('Try again')
  expect(html).toContain('4:41pm')
})

test('a plain few days say nothing special, kindly', () => {
  const html = page('ready', 2)

  expect(html).toContain('Nothing special in the next 3 days')
  expect(html).toContain('Tonight’s sunset is at 4:41pm, and every one is a little different!')
})

test('a lovely sunset becomes the highlight', () => {
  const html = page('ready', 3)

  expect(html).toContain('Tonight’s sunset could be lovely!')
  expect(html).toContain('4:41pm · face southwest · best from 4:31 to 5:01')
})

test('the page names the place and credits Open-Meteo', () => {
  const html = page('ready', 2)

  expect(html).toContain('Sky colors')
  expect(html).toContain('Kansas City, Missouri · Today to Saturday')
  expect(html).toMatch(/<a href="https:\/\/open-meteo.com\/?">Weather data by Open-Meteo.com<\/a>/)
})
