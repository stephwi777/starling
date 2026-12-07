import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import DayStrip from './DayStrip.jsx'



// SETTINGS

const CHICAGO = { latitude: 41.88, longitude: -87.63, timeZone: 'America/Chicago' }



// TICKS

test('hour labels sit at the real time on a 25-hour day', () => {
  const html = renderToStaticMarkup(<DayStrip place={CHICAGO} d={{ year: 2026, month: 11, day: 1 }} angle={0} now={null} />)

  expect(html).toMatch(/style="left:28(\.0+\d*)?%">6am<\/span>/)
  expect(html).toContain('style="left:52%">noon</span>')
  expect(html).toContain('style="left:100%">midnight</span>')
})
