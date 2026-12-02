import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import TimeStrip from './TimeStrip.jsx'



// HELPERS

const BLOCKS = [
  { id: 'now', isNow: true, time: 'Now', night: 'Tonight', kp: 2, mid: new Date('2026-12-01T01:00:00Z') },
  { id: 'a', isNow: false, time: '9pm', night: 'Tonight', kp: 5, mid: new Date('2026-12-01T03:00:00Z') },
  { id: 'b', isNow: false, time: '6pm', night: 'Wednesday night', kp: 3.33, mid: new Date('2026-12-03T00:00:00Z') },
]

function draw(chosen, advanced) {
  return renderToStaticMarkup(<TimeStrip blocks={BLOCKS} chosen={chosen} choose={() => {}} advanced={advanced} />)
}



// STRIP

test('each time is grouped under Live or its night, with a bar for how strong the aurora is', () => {
  const html = draw('a', false)

  expect(html).toContain('>Live<')
  expect(html).toContain('>Tonight<')
  expect(html).toContain('>Wednesday night<')
  expect(html).toContain('aria-label="Tonight, 9pm: Minor storm"')
  expect(html).toContain('aria-pressed="true"')
  expect(html).toMatch(/class="aurora-strip-block storm"[^>]*aria-pressed="true"/)
})

test('the live block is marked Now', () => {
  expect(draw('now', false)).toContain('>Now<')
})

test('Advanced mode adds the Kp number', () => {
  expect(draw('a', false)).not.toContain('Kp 5.0')
  expect(draw('a', true)).toContain('Kp 5.0')
})
