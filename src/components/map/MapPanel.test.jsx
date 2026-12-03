import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import MapPanel from './MapPanel.jsx'
import ListView from './ListView.jsx'



// HELPERS

const none = () => {}
const panel = props => renderToStaticMarkup(<MapPanel open expanded={false} onClose={none} onExpand={none} {...props}>x</MapPanel>)
const list = isSample => renderToStaticMarkup(<ListView isSample={isSample} onSetPlace={none} onTown={none} onPlace={none} />)



// PANEL

test('the side panel has the Sky map heading and a named close button', () => {
  const html = panel({ sheet: false })

  expect(html).toContain('<h1 id="map-title">Sky map</h1>')
  expect(html).toContain('aria-label="Close the panel"')
})

test('a closed side panel can’t be reached by keyboard', () => {
  expect(panel({ sheet: false, open: false })).toContain('inert=""')
  expect(panel({ sheet: false })).not.toContain('inert')
})

test('a closed side panel still leaves the page its Sky map heading for screen readers', () => {
  expect(panel({ sheet: false, open: false })).toMatch(/^<h1 class="visually-hidden">Sky map<\/h1><aside/)
  expect(panel({ sheet: false })).not.toContain('visually-hidden')
})

test('the phone sheet handle has the site’s chevron', () => {
  expect(panel({ sheet: true })).toContain('class="chevron map-handle-chevron"')
})

test('on phones the panel is a sheet that grows with its handle, never closed', () => {
  const html = panel({ sheet: true })

  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('Show more')
  expect(html).not.toContain('Close the panel')
  expect(panel({ sheet: true, expanded: true })).toContain('Show less')
})



// LIST VIEW

test('with no place set, the list asks for one with the site’s button', () => {
  const html = list(true)

  expect(html).toContain('Set your location to see places near you')
  expect(html).toContain('class="press"')
})

test('with a place set, the list doesn’t ask', () => {
  expect(list(false)).not.toContain('Set your location')
})

test('star parties open NASA’s Night Sky Network in a new tab, with the site’s chevron', () => {
  const html = list(false)

  expect(html).toMatch(/<a [^>]*href="https:\/\/nightsky\.jpl\.nasa\.gov\/events\/"[^>]*target="_blank"/)
  expect(html).toContain('Find star parties near you')
  expect(html).toContain('class="chevron"')
})

test('with a place set, the list opens with how dark the sky is at home', () => {
  const html = renderToStaticMarkup(<ListView isSample={false} placeName="St. Louis" homeStep={8} onSetPlace={none} onTown={none} onPlace={none} />)

  expect(html).toContain('<p class="map-home-sky">Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.</p>')
})

test('while the step is unknown or failed, or with no place set, there is no sky line', () => {
  expect(renderToStaticMarkup(<ListView isSample={false} placeName="St. Louis" homeStep={null} onSetPlace={none} onTown={none} onPlace={none} />)).not.toContain('map-home-sky')
  expect(renderToStaticMarkup(<ListView isSample placeName="Anywhere" homeStep={3} onSetPlace={none} onTown={none} onPlace={none} />)).not.toContain('map-home-sky')
})



// PHONE SHEET

const css = readFileSync(new URL('./MapPanel.css', import.meta.url), 'utf8')

test('the small phone sheet still asks for a location when none is set', () => {
  expect(css).toMatch(/\[data-state="small"\] \.map-panel-body > :not\(\.map-search, \.map-no-place\)/)
})

test('the small phone sheet never grows past the map, so long results scroll', () => {
  expect(css).toMatch(/\.map-panel\[data-state="small"\]\s*{[^}]*max-height/)
})



// MOTION

const motion = css.slice(css.indexOf('/* MOTION */'))

test('the Layers card opens and closes with the site’s slightest pop, only when motion is on', () => {
  expect(motion).toMatch(/prefers-reduced-motion: no-preference[\s\S]*:root:not\(\.still\) \.map-layers-card\s*{[^}]*animation: map-pop-in 90ms ease-out both/)
  expect(motion).toMatch(/:root:not\(\.still\) \.map-layers-card\.leaving\s*{[^}]*animation: map-pop-out 80ms ease-in forwards/)
  expect(css).toMatch(/\.map-layers-card\.leaving\s*{[^}]*pointer-events: none/)
})

test('the side panel settles in when it opens and leaves quicker than it came', () => {
  expect(motion).toMatch(/:root:not\(\.still\) \.map-panel\s*{[^}]*transition: transform 0\.32s cubic-bezier\(0\.2, 0\.8, 0\.3, 1\)/)
  expect(motion).toMatch(/:root:not\(\.still\) \.map-panel\[data-state="closed"\]\s*{[^}]*transition: transform 0\.2s cubic-bezier\(0\.4, 0, 1, 1\)/)
})

test('the Sky map button pops in once the panel has slid away', () => {
  expect(motion).toMatch(/:root:not\(\.still\) \.map-opener\s*{[^}]*animation: map-pop-in 90ms ease-out 0\.16s both/)
})

test('the sheet chevron points up to grow and down to shrink, with the site’s spring', () => {
  expect(css).toMatch(/\.map-handle-chevron\s*{[^}]*rotate: -90deg/)
  expect(css).toMatch(/\.map-panel\[data-state="open"\] \.map-handle-chevron\s*{[^}]*rotate: 90deg/)
  expect(motion).toMatch(/:root:not\(\.still\) \.map-handle-chevron\s*{[^}]*transition: rotate 0\.45s linear\(0, 0\.45 15%, 1\.08 35%, 0\.97 55%, 1\.01 75%, 1\)/)
})

test('the clear search button is a full 44px target', () => {
  expect(css).toMatch(/\.map-search label button\s*{[^}]*width: 44px;[^}]*height: 44px/)
})

test('the Layers card stops short of the home and zoom buttons', () => {
  expect(css).toMatch(/\.map-layers\s*{[^}]*max-height: calc\(100% - 230px\)/)
})

test('with motion off, nothing on the map panel moves', () => {
  expect(css).not.toMatch(/^\.map-panel\s*{[^}]*transition/m)
  expect(css).not.toMatch(/^\.map-layers-card\s*{[^}]*animation/m)
  expect(css).not.toMatch(/^\.map-search label\s*{[^}]*transition/m)
})

test('“How the scale works” wears the site’s chevron, which turns when it opens', () => {
  expect(css).toMatch(/\.map-how summary::after\s*{[^}]*mask: var\(--chevron\)/)
  expect(css).toMatch(/\.map-how\[open\] summary::after\s*{[^}]*rotate: 90deg/)
  expect(css).toMatch(/\.map-how summary::-webkit-details-marker\s*{[^}]*display: none/)
  expect(css).not.toMatch(/^\.map-how summary::after\s*{[^}]*transition/m)
})

test('This spot fills the panel and its back arrow is a bare teal circle', () => {
  expect(css).toMatch(/\.map-spot\s*{[^}]*padding: 0;/)
  expect(css).toMatch(/\.map-spot-back\s*{[^}]*border: 0;[^}]*background: none;/)
})
