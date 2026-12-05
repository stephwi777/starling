import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PassWeek from './PassWeek.jsx'
import { quietLine } from '../../sky/passes/passWords.js'



// HELPERS

const TZ = 'America/Chicago'

function at(day, h, m, s = 0) {
  return new Date(Date.UTC(2026, 11, day, h + 6, m, s))
}

function pass(id, start, extra = {}) {
  return {
    id, station: 'iss', start, peak: new Date(start.getTime() + 190 * 1000), end: new Date(start.getTime() + 350 * 1000),
    a: { az: 292, alt: 10 }, p: { az: 215, alt: 48, range: 560 }, e: { az: 125, alt: 22 },
    ends: 'fades', mag: -3.4, track: [], tail: [], cloudy: false,
    ...extra,
  }
}

const PASSES = [
  pass('one', at(3, 18, 12, 10)),
  pass('two', at(3, 18, 31), { station: 'hubble', mag: 2, p: { az: 180, alt: 18, range: 1200 } }),
  pass('three', at(4, 17, 24, 30), { cloudy: true }),
]

function week(props = {}) {
  return renderToStaticMarkup(<PassWeek passes={PASSES} now={at(3, 16, 5)} timeZone={TZ} advanced={false} pickedId="one" onPick={() => {}} quiet={null} {...props} />)
}



// WEEK

test('passes are grouped by night', () => {
  const html = week()

  expect(html).toContain('<h3>Tonight <span>Thu, Dec 3</span></h3>')
  expect(html).toContain('<h3>Tomorrow night <span>Fri, Dec 4</span></h3>')
  expect(html).toContain('3 passes you can see in the next 7 days')
})

test('each row is a button with a full sentence, and the picked one is marked', () => {
  const html = week()

  expect(html.match(/<button type="button" class="week-row/g)).toHaveLength(3)
  expect(html).toContain('class="week-row picked" aria-pressed="true" aria-label="Tonight, 6:12pm, ISS, brighter than any star, 5 fists high, 6 minutes"')
  expect(html).toContain('aria-pressed="false" aria-label="Tomorrow night, 5:24pm, ISS, brighter than any star, 5 fists high, 6 minutes, clouds likely"')
  expect(html).toContain('<em>Harder to spot</em><em>Low</em>')
})

test('Advanced rows show magnitude and degrees', () => {
  const html = week({ advanced: true })

  expect(html).toContain('-3.4')
  expect(html).toContain('48°')
})

test('the quiet line shows when given', () => {
  expect(week({ quiet: 'Hubble never rises high enough to see from Calgary.' })).toContain('class="week-quiet">Hubble never rises high enough to see from Calgary.')
  expect(week()).not.toContain('week-quiet')
})



// QUIET LINE

test('names the stations that never rise high enough here', () => {
  expect(quietLine(59.91, 'Oslo')).toBe('Tiangong and Hubble never rise high enough to see from Oslo.')
  expect(quietLine(50, 'Calgary')).toBe('Hubble never rises high enough to see from Calgary.')
  expect(quietLine(-50, 'Ushuaia')).toBe('Hubble never rises high enough to see from Ushuaia.')
  expect(quietLine(39.1, 'Kansas City')).toBe(null)
})


test('a pass after midnight stays with its night, under one heading', () => {
  const late = [pass('sun', at(6, 21, 0)), pass('mon', at(7, 1, 30)), pass('morning', at(7, 5, 47)), pass('monday', at(7, 19, 0))]
  const html = renderToStaticMarkup(<PassWeek passes={late} now={at(3, 20, 0)} timeZone={TZ} advanced={false} pickedId="sun" onPick={() => {}} quiet={null} />)
  const headings = [...html.matchAll(/<h3>([^<]*) <span>([^<]*)<\/span><\/h3>/g)].map(match => `${match[1]} ${match[2]}`)

  expect(headings).toEqual(['Sunday night Sun, Dec 6', 'Monday morning Mon, Dec 7', 'Monday night Mon, Dec 7'])
})
