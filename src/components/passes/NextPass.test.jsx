import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import NextPass from './NextPass.jsx'



// HELPERS

const TZ = 'America/Chicago'
const MINUTE = 60 * 1000

function at(day, h, m, s = 0) {
  return new Date(Date.UTC(2026, 11, day, h + 6, m, s))
}

function pass(id, start, extra = {}) {
  const track = Array.from({ length: 29 }, (_, i) => ({ az: 292 - i * 6, alt: i <= 14 ? 10 + i * 2.7 : 48 - (i - 14) * 1.9 }))

  return {
    id, station: 'iss', start, peak: new Date(start.getTime() + 190 * 1000), end: new Date(start.getTime() + 350 * 1000),
    a: { az: 292, alt: 10 }, p: { az: 215, alt: 48, range: 560 }, e: { az: 125, alt: 22 },
    ends: 'fades', mag: -3.4, track, tail: [{ az: 120, alt: 18 }, { az: 116, alt: 14 }], cloudy: false, cover: 10,
    ...extra,
  }
}

const PASSES = [pass('one', at(3, 18, 12, 10)), pass('two', at(4, 17, 24, 30), { station: 'tiangong', cloudy: true })]

function card(props) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <NextPass pass={PASSES[0]} passes={PASSES} now={at(3, 16, 5)} timeZone={TZ} advanced={false} picked={false} onBack={() => {}} onStep={() => {}} {...props} />
    </MemoryRouter>
  )
}



// NEXT PASS

test('the next pass card has the station, the time in two lines, facts, steps, a tip and the calendar button', () => {
  const html = card()

  expect(html).toContain('>Next pass<')
  expect(html).toMatch(/<h2 id="next-pass" tabindex="-1">.*ISS<\/span><\/h2>/)
  expect(html).toContain('<strong>Tonight at 6:12pm</strong><span>in about 2 hours</span>')
  expect(html).toContain('class="fact-bright"')
  expect(html).toContain('Brighter than any star')
  expect(html).toContain('5 fists up')
  expect(html).toContain('6 minutes')
  expect(html.match(/<li><svg/g).length).toBeGreaterThanOrEqual(3)
  expect(html.match(/class="next-tip"/g)).toHaveLength(1)
  expect(html).toContain('Add to calendar')
})

test('the earlier arrow is off on the first pass, with the count for screen readers', () => {
  const html = card()

  expect(html).toMatch(/aria-label="Earlier pass" aria-disabled="true"/)
  expect(html).toMatch(/aria-label="Later pass" aria-disabled="false"/)
  expect(html).toContain('<span class="step-count"><span class="visually-hidden">Pass </span>1 of 2</span>')
  expect(html).toContain('<p class="visually-hidden" aria-live="polite"></p>')
})

test('under 10 minutes away it says to head outside, with a hidden countdown', () => {
  const now = new Date(PASSES[0].start.getTime() - 6 * MINUTE)

  vi.useFakeTimers({ now })

  const html = card({ now })

  vi.useRealTimers()

  expect(html).toContain('Head outside now!')
  expect(html).toMatch(/class="soon-count" aria-hidden="true">6:00</)
  expect(html).toContain('<span class="visually-hidden">6 minutes</span>')
  expect(html).not.toContain('in in')
  expect(html).toContain('next-pass soon')
})

test('the countdown starts from the clock right now, not from a second-old time', () => {
  const now = new Date(PASSES[0].start.getTime() - 6 * MINUTE)

  vi.useFakeTimers({ now: now.getTime() + 900 })

  const html = card({ now })

  vi.useRealTimers()
  expect(html).toMatch(/class="soon-count" aria-hidden="true">5:59</)
})

test('during the pass it says where to look right now', () => {
  const html = card({ now: PASSES[0].peak })

  expect(html).toContain('Happening now!')
  expect(html).toContain('Look about 5 fists up in the south-southwest')
})

test('a picked pass swaps the kicker for Back to the next pass', () => {
  const html = card({ pass: PASSES[1], picked: true })

  expect(html).toContain('Back to the next pass')
  expect(html).not.toContain('>Next pass<')
  expect(html).toContain('Tiangong')
  expect(html).toContain('Clouds likely')
})

test('Advanced mode shows the magnitude and degrees', () => {
  const html = card({ advanced: true })

  expect(html).toContain('Magnitude -3.4')
  expect(html).toContain('48° up')
  expect(html).toContain('next-steps exact')
})


test('a picked pass that is happening says where to look, and keeps the way back', () => {
  const html = card({ pass: PASSES[1], picked: true, now: PASSES[1].peak })

  expect(html).toContain('Happening now!')
  expect(html).toContain('Back to the next pass')
  expect(html).not.toContain('minutes</span></p>')
})

test('the heading can take focus, for after Back to the next pass', () => {
  expect(card()).toContain('<h2 id="next-pass" tabindex="-1">')
})

test('the cloud fact is honest about the forecast', () => {
  expect(card({ pass: { ...PASSES[0], cloudy: null } })).toContain('No cloud forecast')
  expect(card({ pass: { ...PASSES[0], cloudy: false, cover: 45 } })).toContain('Some clouds')
  expect(card({ pass: { ...PASSES[0], cloudy: false, cover: 10 } })).toContain('Clear skies')
})
