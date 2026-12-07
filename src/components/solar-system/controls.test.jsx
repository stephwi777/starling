import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { MAX_TIME, MIN_TIME } from '../../sky/solarWords.js'
import DayRuler, { rulerKey, ticksAround } from './DayRuler.jsx'
import TimeControls from './TimeControls.jsx'
import ViewControls from './ViewControls.jsx'



// HELPERS

const today = new Date(2026, 10, 26).getTime()
const css = readFileSync(new URL('./SolarSystem.css', import.meta.url), 'utf8')

function ruler(props) {
  return renderToStaticMarkup(<DayRuler time={today} unit="days" onTime={() => {}} onStep={() => {}} {...props} />)
}

function time(props) {
  const base = { time: today, onTime() {}, unit: 'days', onUnit() {}, playing: false, onPlaying() {}, still: false, announce() {} }

  return renderToStaticMarkup(<TimeControls {...base} {...props} />)
}

function view(props) {
  return renderToStaticMarkup(<ViewControls onView={() => {}} real={false} onReal={() => {}} {...props} />)
}



// RULER

test('the ruler is a slider that says the date in words', () => {
  const html = ruler({ time: new Date(2026, 10, 26).getTime(), unit: 'days' })

  expect(html).toContain('role="slider"')
  expect(html).toContain('aria-valuetext="Thursday, November 26, 2026"')
})



// TIME

test('Play is hidden when animations are paused', () => {
  expect(time({ still: false })).toContain('>Play<')
  expect(time({ still: true })).not.toContain('>Play<')
})

test('the step buttons name the chosen unit', () => {
  expect(time({ unit: 'months' })).toContain('aria-label="Back one month"')
  expect(time({ unit: 'months' })).toMatch(/aria-checked="true"[^>]*>Months</)
})



// VIEW

test('every view button has a name and the switch says whether it is on', () => {
  const html = view({ real: true })

  for (const name of ['Turn left', 'Turn right', 'Tilt toward side view', 'Tilt toward top view', 'Zoom in', 'Zoom out']) expect(html).toContain(`aria-label="${name}"`)
  expect(html).toContain('role="switch" aria-checked="true"')
})



// RULER KEYS

test('ruler keys move by the chosen unit and stop at the edges', () => {
  expect(rulerKey('ArrowRight', Date.UTC(2026, 0, 31, 18), 'months', 'America/Chicago')).toBe(Date.UTC(2026, 1, 28, 18))
  expect(rulerKey('PageUp', Date.UTC(2026, 0, 1, 18), 'years', 'America/Chicago')).toBe(Date.UTC(2036, 0, 1, 18))
  expect(rulerKey('Home', today, 'days')).toBe(MIN_TIME)
  expect(rulerKey('End', today, 'days')).toBe(MAX_TIME)
  expect(rulerKey('a', today, 'days')).toBeNull()
})



// UNITS

test('the units are one tab stop, on the chosen unit', () => {
  const html = time({ unit: 'months' })

  expect(html).toMatch(/aria-checked="true" tabindex="0"[^>]*>Months</)
  expect(html).toMatch(/aria-checked="false" tabindex="-1"[^>]*>Days</)
})

test('the unit buttons are at least 44px tall', () => {
  expect(css.match(/\n\.unit \{[^}]*\}/)[0]).toContain('min-height: 44px')
})



// ON THE PICTURE

test('Reset view and Real distances come first, matching their place in the top corner', () => {
  const html = view()

  expect(html.indexOf('Reset view')).toBeLessThan(html.indexOf('Turn left'))
  expect(html.indexOf('Real distances')).toBeLessThan(html.indexOf('Turn left'))
})

test('on a wide picture the view buttons sit on it: a corner for Reset and Real distances, a column on the right', () => {
  const wide = css.match(/@container solar-wrap \(width >= 520px\) \{([\s\S]*?)\n\}/)[1]

  expect(wide).toMatch(/\.view-extra \{[^}]*position: absolute;[^}]*top: 12px;[^}]*left: 12px;/)
  expect(wide).toMatch(/\.icon-buttons \{[^}]*position: absolute;[^}]*right: 12px;[^}]*flex-direction: column;/)
})

test('on a wide picture the hint is centered on the solar system, not on the picture plus the button column', () => {
  const wide = css.match(/@container solar-wrap \(width >= 520px\) \{([\s\S]*?)\n\}/)[1]

  expect(wide).toMatch(/\.solar-hint \{[^}]*left: calc\(50% - 32px\);/)
})



// TIME ZONE

test('the heading shows the date at your place', () => {
  const evening = Date.UTC(2026, 11, 7, 3, 30)
  const at = timeZone => renderToStaticMarkup(<TimeControls time={evening} onTime={() => {}} unit="days" onUnit={() => {}} playing={false} onPlaying={() => {}} still announce={() => {}} timeZone={timeZone} />)

  expect(at('America/Chicago')).toContain('<h2>Sunday, December 6, 2026</h2>')
  expect(at('Asia/Tokyo')).toContain('<h2>Monday, December 7, 2026</h2>')
})

test('the ruler’s month marks sit at midnight on the 1st at your place', () => {
  const marks = ticksAround(Date.UTC(2026, 11, 7), 'days', 1000, 'Asia/Tokyo').filter(tick => tick.major)

  expect(marks.map(tick => tick.text)).toContain('Jan')
  expect(marks.find(tick => tick.text === 'Jan').t).toBe(Date.UTC(2026, 11, 31, 15))
})
