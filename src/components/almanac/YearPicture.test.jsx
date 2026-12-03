import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { monthDays } from '../../sky/almanac/year.js'
import { moveIndex } from '../../sky/almanac/year.js'
import YearPicture from './YearPicture.jsx'



// KEYS

test('arrow keys move a day and page keys a month', () => {
  expect(moveIndex(10, 'ArrowRight', 365)).toBe(11)
  expect(moveIndex(10, 'ArrowLeft', 365)).toBe(9)
  expect(moveIndex(10, 'PageDown', 365)).toBe(40)
  expect(moveIndex(10, 'PageUp', 365)).toBe(0)
  expect(moveIndex(364, 'ArrowRight', 365)).toBe(364)
  expect(moveIndex(10, 'Home', 365)).toBe(0)
  expect(moveIndex(10, 'End', 365)).toBe(364)
  expect(moveIndex(10, 'a', 365)).toBeNull()
})



// PICTURE

test('the picture is a day slider that says the chosen day in words', () => {
  const days = monthDays(SAMPLE_PLACE, 2026, 11)
  const html = renderToStaticMarkup(<YearPicture place={SAMPLE_PLACE} year={2026} days={days} chosen={{ year: 2026, month: 11, day: 26 }} onPick={() => {}} onOpen={() => {}} />)

  expect(html).toContain('role="slider"')
  expect(html).toContain('aria-label="Day in 2026. Use the arrow keys to pick a day and Enter to open it."')
  expect(html).toContain('aria-valuenow="330"')
  expect(html).toMatch(/aria-valuetext="Thursday, November 26: 9 hr 4\d min of daylight"/)
  expect(html).toMatch(/<p class="year-chosen" aria-hidden="true">Thursday, November 26: 9 hr 4\d min of daylight/)
  expect(html).toContain('class="year-marker"')
})
