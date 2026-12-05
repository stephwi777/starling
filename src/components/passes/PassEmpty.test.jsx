import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PassEmpty from './PassEmpty.jsx'



// HELPERS

const PLACE = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago' }



// EMPTY

test('when the orbit data can’t be reached, there is a way to try again', () => {
  const html = renderToStaticMarkup(<PassEmpty kind="failed" place={PLACE} onRetry={() => {}} />)

  expect(html).toContain('Couldn’t reach the orbit data right now.')
  expect(html).toContain('Try again')
})

test('a week of daylight passes says why and when they come back', () => {
  const html = renderToStaticMarkup(<PassEmpty kind="daylight" place={PLACE} onRetry={() => {}} />)

  expect(html).toContain('No visible passes this week')
  expect(html).toContain('only pass over Kansas City in daylight this week')
  expect(html).toContain('Visible passes usually come back within a week or two')
  expect(html).not.toContain('Try again')
})
