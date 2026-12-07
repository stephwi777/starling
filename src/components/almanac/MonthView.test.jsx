import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import MonthView from './MonthView.jsx'



// HELPERS

function month(options = {}) {
  return renderToStaticMarkup(<MonthView place={SAMPLE_PLACE} d={{ year: 2026, month: 11, day: 26 }} details={false} topic="sun" planet="Jupiter" today="2026-11-26" onTopic={() => {}} onPlanet={() => {}} onOpenDay={() => {}} {...options} />)
}



// MONTH VIEW

test('the topic chips say which one is chosen', () => {
  const html = month({ topic: 'moon' })

  expect(html).toContain('aria-pressed="true">Moon</button>')
  expect(html).toContain('aria-pressed="false">Sun</button>')
  expect(html).toContain('<caption>Moon in November 2026</caption>')
})

test('planet chips show only for the planets topic', () => {
  expect(month()).not.toContain('aria-label="Planet"')
  expect(month({ topic: 'planets' }).match(/class="topic-chip soft-button"/g)).toHaveLength(12)
})

test('today’s row stands out and the clock change is noted', () => {
  const html = month()

  expect(html.match(/<tr class="today">/g)).toHaveLength(1)
  expect(html).toContain('Clocks go back')
})

test('every date opens that day', () => {
  expect(month().match(/class="date-link"/g)).toHaveLength(30)
})

test('each date button tells screen readers the full date and that it opens the day', () => {
  expect(month()).toContain('aria-label="Thursday, November 26: open this day"')
})

test('a skipped date is marked as skipped, not as a clock change', () => {
  const apia = { latitude: -13.83, longitude: -171.76, timeZone: 'Pacific/Apia' }
  const html = month({ place: apia, d: { year: 2011, month: 12, day: 1 }, today: '2026-11-26' })

  expect(html).toContain('<small>Date skipped</small>')
  expect(html).not.toContain('Clocks go forward')
})
