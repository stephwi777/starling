import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import FollowStart from './FollowStart.jsx'
import CompassSheet from './CompassSheet.jsx'
import InViewList from './InViewList.jsx'
import FollowOverlay, { lineUpWords } from './FollowOverlay.jsx'
import PhoneNote from './PhoneNote.jsx'



// SETUP

const none = () => {}



// START

test('Start asks for motion kindly and offers dragging', () => {
  const html = renderToStaticMarkup(<FollowStart place={{ name: 'St. Louis' }} isSample={false} onPlace={none} onStart={none} onDrag={none} />)
  expect(html).toContain('Hold up your phone and see what you’re looking at!')
  expect(html).toContain('It all stays on your phone.')
  expect(html).toContain('Near St. Louis')
  expect(html).toContain('aria-label="Change location"')
  expect(html).toContain('Look around by dragging instead')
})

test('after Start it waits calmly for the phone’s motion, without dropping focus', () => {
  const html = renderToStaticMarkup(<FollowStart place={{ name: 'St. Louis' }} isSample={false} waiting onPlace={none} onStart={none} onDrag={none} />)
  expect(html).toMatch(/<button class="press follow-start-button" type="button" aria-disabled="true">Starting…<\/button>/)
  expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>Start/)
})

test('without a real place, Start waits for one', () => {
  const html = renderToStaticMarkup(<FollowStart place={{ name: 'Sample' }} isSample onPlace={none} onStart={none} onDrag={none} />)
  expect(html).toContain('Set your location first')
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Start</)
})



// SHEETS

test('the compass sheet has the tips, Line it up and both switches', () => {
  const html = renderToStaticMarkup(<CompassSheet open following light="normal" onLineUp={none} onFollow={none} onLight={none} onClose={none} />)
  for (const text of ['Compass help', 'Step away from cars, railings and metal.', 'Line it up', 'Stop following my phone', 'Red light']) expect(html).toContain(text)
  expect(html).toContain('role="switch"')
})

test('the switches read from props', () => {
  const html = renderToStaticMarkup(<CompassSheet open following={false} light="red" onLineUp={none} onFollow={none} onLight={none} onClose={none} />)
  expect(html.match(/aria-checked="true"/g)).toHaveLength(2)
})

test('In view now shows its groups as headings', () => {
  const groups = [{ title: 'Planets and the Moon', rows: [{ item: { kind: 'body', id: 'Jupiter', object: { kind: 'planet' } }, name: 'Jupiter', where: 'East, about 2 fists up' }] }]
  const html = renderToStaticMarkup(<InViewList open groups={groups} subtitle="Pointing east, about 2 fists up" onPick={none} onClose={none} />)
  expect(html).toContain('<h2>Planets and the Moon</h2>')
  expect(html).toContain('East, about 2 fists up')
})



// OVERLAY

test('finding swaps the hero for the guide, and found says There it is!', () => {
  const target = { title: 'Saturn', line: 'Look for its rings in a telescope.' }
  expect(renderToStaticMarkup(<FollowOverlay hero={null} target={target} found={false} guide="Turn right a little." arrow={null} />)).toContain('Finding Saturn')
  expect(renderToStaticMarkup(<FollowOverlay hero={null} target={target} found guide="" arrow={null} />)).toContain('There it is! Saturn')
})

test('the hero plate sits under the ring and hides while finding', () => {
  const hero = { title: 'The Sun', line: 'Never look at it directly.' }
  const html = renderToStaticMarkup(<FollowOverlay hero={hero} target={null} found={false} guide="" arrow={null} />)
  expect(html).toContain('follow-ring')
  expect(html).toContain('The Sun')
  expect(html).toContain('calc(50% + 48px)')
  expect(renderToStaticMarkup(<FollowOverlay hero={hero} target={{ title: 'Saturn', line: '' }} found={false} guide="" arrow={null} />)).not.toContain('Never look')
})

test('Line it up plates ask for a tap, then a point', () => {
  const base = { hero: null, target: null, found: false, guide: '', arrow: null }
  expect(renderToStaticMarkup(<FollowOverlay {...base} lineUp={{ step: 'tap' }} />)).toContain('Tap something bright you can see in the real sky.')
  const html = renderToStaticMarkup(<FollowOverlay {...base} lineUp={{ step: 'point', name: 'Jupiter' }} />)
  expect(html).toContain('Point your phone right at the real Jupiter, then tap Lined up.')
  expect(html).toContain('Lined up</button>')
})

test('both Line it up plates have a way out and are not a second live region', () => {
  const base = { hero: null, target: null, found: false, guide: '', arrow: null }

  for (const lineUp of [{ step: 'tap' }, { step: 'point', name: 'Jupiter' }]) {
    const html = renderToStaticMarkup(<FollowOverlay {...base} lineUp={lineUp} />)
    expect(html).toContain('aria-label="Stop lining up"')
    expect(html).not.toContain('role="status"')
  }

  expect(lineUpWords({ step: 'tap' })).toBe('Tap something bright you can see in the real sky.')
  expect(lineUpWords({ step: 'point', name: 'Vega' })).toBe('Point your phone right at the real Vega, then tap Lined up.')
  expect(lineUpWords(null)).toBe('')
})


test('the arrow points with a stroked ink path, and the guide is not a live region', () => {
  const target = { title: 'Saturn', line: '' }
  const html = renderToStaticMarkup(<FollowOverlay hero={null} target={target} found={false} guide="Turn right a little." arrow={{ x: 100, y: 100, angle: 30 }} />)
  expect(html).toMatch(/<path[^>]*stroke="var\(--ink\)"/)
  expect(html).toContain('rotate(30deg)')
  expect(html).not.toContain('role="status"')
})



// LAYOUT

test('the Start card scrolls instead of clipping, and drops its picture when short', () => {
  const css = readFileSync(new URL('./Follow.css', import.meta.url), 'utf8')
  expect(css).toMatch(/\.follow-start \{[^}]*max-height: calc\(100dvh - 76px\);[^}]*overflow-y: auto;/)
  expect(css).toMatch(/@media \(max-height: 640px\) \{\s*\.follow-art \{\s*display: none;/)
})

test('the keyboard aim ring hides while following', () => {
  const css = readFileSync(new URL('./DomeCanvas.css', import.meta.url), 'utf8')
  expect(css).toMatch(/\.dome-following \.dome-canvas canvas:focus-visible \+ \.dome-aim \{\s*display: none;/)
})



// DESKTOP NOTE

test('the desktop note names the address in text too', () => {
  const html = renderToStaticMarkup(<PhoneNote />)
  expect(html).toContain('stephwi777.github.io/starling/tools/phone')
  expect(html).toContain('This one’s made for your phone.')
  expect(html).toContain('currentColor')
})
