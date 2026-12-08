import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import DayCard from './DayCard.jsx'



// HELPERS

const SUNSET = {
  kind: 'sunset',
  name: 'Sunset',
  when: '4:41pm',
  face: 'Face southwest · best from 4:31 to 5:01',
  level: 3,
  word: 'Could be lovely',
  reason: 'High wispy clouds and a clear gap to the southwest.',
  numbers: 'High 45% · Mid 20%',
  start: new Date(0),
  end: new Date(1),
}

function card(show, options = {}) {
  return renderToStaticMarkup(<DayCard day={{ key: 'a', title: 'Today', date: 'Thursday, Nov 26', shows: [show], note: null }} index={0} status="ready" {...options} />)
}



// ROWS

test('a lovely sunset row says when, where to face, why, and its chip in words', () => {
  const html = card(SUNSET)

  expect(html).toContain('Today')
  expect(html).toContain('Thursday, Nov 26')
  expect(html).toContain('4:41pm')
  expect(html).toContain('Face southwest · best from 4:31 to 5:01')
  expect(html).toContain('High wispy clouds and a clear gap to the southwest.')
  expect(html).toMatch(/class="chance l3"[^>]*>Could be lovely</)
  expect(html).not.toContain('High 45%')
})

test('Advanced mode adds the numbers behind the guess', () => {
  expect(card(SUNSET, { advanced: true })).toContain('High 45% · Mid 20%')
})

test('a row without a guess yet says the clouds are being checked', () => {
  const html = card({ ...SUNSET, level: null, word: null, reason: null }, { status: 'loading' })

  expect(html).toContain('Getting the weather…')
  expect(html).not.toContain('class="chance')
})

test('a polar day says so in words', () => {
  const html = renderToStaticMarkup(<DayCard day={{ key: 'a', title: 'Today', date: 'Monday, Dec 21', shows: [], note: 'The Sun doesn’t rise or set here today.' }} index={0} status="ready" />)

  expect(html).toContain('The Sun doesn’t rise or set here today.')
})
