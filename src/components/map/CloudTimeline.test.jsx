import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import CloudTimeline from './CloudTimeline.jsx'



// HELPERS

const none = () => {}
const NEWEST = Date.UTC(2026, 11, 5, 16, 58)
const NOW = NEWEST + 8 * 60 * 1000
const FRAMES = Array.from({ length: 13 }, (_, i) => ({ time: NEWEST - (12 - i) * 15 * 60 * 1000, world: 0, worldNext: 0, blend: 0, sharp: true }))
const draw = props => renderToStaticMarkup(
  <CloudTimeline frames={FRAMES} index={12} playing={false} still={false} now={NOW} timeZone="UTC" worldwide={false} failed={false} onIndex={none} onPlay={none} onPause={none} {...props} />,
)



// CLOUD TIMELINE

test('the newest photo reads Latest with its time on the same line', () => {
  const html = draw({ index: 12 })

  expect(html).toContain('<strong>Latest satellite photo of clouds</strong>')
  expect(html).toContain('Taken at 4:58pm · 8 minutes ago')
})

test('a short time sits beside the slider for the slim phone bar, hidden from screen readers who hear the full words', () => {
  expect(draw({ index: 12 })).toContain('<p class="cloud-short" aria-hidden="true"><b>4:58pm</b>8 minutes ago</p>')
  expect(draw({ index: 3, shown: 12 })).toContain('<b>4:58pm</b>')
})

test('older photos drop Latest', () => {
  expect(draw({ index: 3 })).toContain('<strong>Satellite photo of clouds</strong>')
})

test('the slider speaks the time and age', () => {
  expect(draw({ index: 12 })).toMatch(/aria-label="Photo time"[^>]*aria-valuetext="4:58pm, 8 minutes ago"/)
})

test('the words describe the photo on screen while the slider sits on the wanted one, and the slider speaks its own photo', () => {
  const html = draw({ index: 3, shown: 12 })

  expect(html).toContain('<strong>Latest satellite photo of clouds</strong>')
  expect(html).toContain('Taken at 4:58pm · 8 minutes ago')
  expect(html).toMatch(/aria-label="Photo time"[^>]*aria-valuetext="2:43pm, 2.4 hours ago"/)
  expect(html).toMatch(/value="3"[^>]*aria-label="Photo time"|aria-label="Photo time"[^>]*value="3"/)
  expect(html).not.toMatch(/aria-label="Earlier photo"[^>]*disabled/)
})

test('while dragging ahead of the loaded photo, the slider speaks the photo it is on', () => {
  expect(draw({ index: 11, shown: 3 })).toMatch(/aria-label="Photo time"[^>]*aria-valuetext="4:43pm, 23 minutes ago"/)
  expect(draw({ index: 12, shown: 3 })).toMatch(/aria-label="Photo time"[^>]*aria-valuetext="4:58pm, 8 minutes ago"/)
})

test('a photo still on screen after it left the list is described by its own time, never as Latest', () => {
  const html = draw({ index: 12, shown: -1, shownTime: FRAMES[0].time - 15 * 60 * 1000 })

  expect(html).toContain('<strong>Satellite photo of clouds</strong>')
  expect(html).toContain('Taken at 1:43pm · 3.4 hours ago')
  expect(html).toMatch(/aria-label="Photo time"[^>]*aria-valuetext="4:58pm, 8 minutes ago"/)
})

test('without a shown photo the words follow the slider', () => {
  expect(draw({ index: 3 })).toContain('<strong>Satellite photo of clouds</strong>')
})

test('Play is hidden when motion is off', () => {
  expect(draw({ still: true })).not.toContain('Play the last 3 hours')
  expect(draw({ still: false })).toContain('Play the last 3 hours')
})

test('Earlier and Later are disabled at the ends', () => {
  expect(draw({ index: 0 })).toMatch(/aria-label="Earlier photo"[^>]*disabled/)
  expect(draw({ index: 12 })).toMatch(/aria-label="Later photo"[^>]*disabled/)
})

test('Worldwide notes the hourly pictures', () => {
  expect(draw({ worldwide: true })).toContain('Outside the US and Mexico, photos update hourly.')
  expect(draw({ worldwide: false })).not.toContain('update hourly')
})

test('before the photos arrive it says they’re loading', () => {
  expect(draw({ frames: [], failed: false })).toContain('Getting the satellite photos…')
})

test('no frames says the photos didn’t load', () => {
  expect(draw({ frames: [], failed: true })).toContain('Couldn’t get the satellite photos right now. Try again in a few minutes.')
})

test('while playing the readout stays quiet and the button says Pause', () => {
  const html = draw({ playing: true })

  expect(html).toContain('aria-live="off"')
  expect(html).toContain('aria-label="Pause"')
})

test('while stopped the readout is polite', () => {
  expect(draw({ playing: false })).toContain('aria-live="polite"')
})

test('an index past the end shows the newest photo', () => {
  expect(draw({ index: 40 })).toContain('<strong>Latest satellite photo of clouds</strong>')
})

test('when newer photos failed to load and the newest is over ten minutes old, it drops Latest and says so, keeping the age', () => {
  const html = draw({ failed: true, now: NEWEST + 25 * 60 * 1000 })

  expect(html).toContain('<strong>Satellite photo of clouds</strong>')
  expect(html).toContain('Taken at 4:58pm · 25 minutes ago')
  expect(html).toContain('<p class="cloud-note">Couldn’t get newer photos right now.</p>')
})

test('a failed reload while the newest photo is still fresh keeps Latest and adds no note', () => {
  const html = draw({ failed: true })

  expect(html).toContain('<strong>Latest satellite photo of clouds</strong>')
  expect(html).not.toContain('Couldn’t get newer photos right now.')
  expect(draw({ failed: false, now: NEWEST + 25 * 60 * 1000 })).not.toContain('Couldn’t get newer photos right now.')
})

test('a photo with parts that didn’t load says so in one plain line everyone can see and hear', () => {
  expect(draw({ gaps: true })).toContain('<p class="cloud-note">Part of this photo didn’t load, so some areas show no clouds.</p>')
  expect(draw({ gaps: false })).not.toContain('didn’t load, so some areas')
})
