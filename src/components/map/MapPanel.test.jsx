import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import MapPanel from './MapPanel.jsx'
import ListView from './ListView.jsx'
import StepPill from './StepPill.jsx'
import { swatch } from '../../map/swatch.js'



// HELPERS

const none = () => {}
const panel = props => renderToStaticMarkup(<MapPanel open expanded={false} onClose={none} onExpand={none} {...props}>x</MapPanel>)
const list = isSample => renderToStaticMarkup(<MemoryRouter><ListView isSample={isSample} onSetPlace={none} onTown={none} onPlace={none} /></MemoryRouter>)
const stLouis = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const hawn = { id: 'hawn', name: 'Hawn State Park', kind: 'park', latitude: 37.83, longitude: -90.2, step: 3 }
const stacy = { id: 'stacy', name: 'Stacy Park', kind: 'urban', latitude: 38.6708, longitude: -90.3922, step: 8 }
const bigBend = { id: 'big-bend', name: 'Big Bend National Park', kind: 'park', latitude: 29.25, longitude: -103.25, step: 1 }
const near = props => renderToStaticMarkup(
  <MemoryRouter>
    <ListView isSample={false} placeName="St. Louis" home={stLouis} homeStep={8} places={[]} onSetPlace={none} onTown={none} onPlace={none} onChoose={none} {...props} />
  </MemoryRouter>,
)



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
  const html = renderToStaticMarkup(<MemoryRouter><ListView isSample={false} placeName="St. Louis" homeStep={8} onSetPlace={none} onTown={none} onPlace={none} /></MemoryRouter>)

  expect(html).toContain('<p class="map-home-sky">Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.</p>')
})

test('while the step is unknown or failed, or with no place set, there is no sky line', () => {
  expect(renderToStaticMarkup(<MemoryRouter><ListView isSample={false} placeName="St. Louis" homeStep={null} onSetPlace={none} onTown={none} onPlace={none} /></MemoryRouter>)).not.toContain('map-home-sky')
  expect(renderToStaticMarkup(<MemoryRouter><ListView isSample placeName="Anywhere" homeStep={3} onSetPlace={none} onTown={none} onPlace={none} /></MemoryRouter>)).not.toContain('map-home-sky')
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



// PLACES NEAR YOU

test('with a place set, the list opens with the answer and the nearest places', () => {
  const html = near({ places: [hawn, stacy] })

  expect(html).toContain('<p class="map-answer">The nearest dark sky is Hawn State Park, 55 miles south.</p>')
  expect(html).toContain('<h2>Stargazing places near you</h2>')
  expect(html.indexOf('Stacy Park')).toBeLessThan(html.indexOf('Hawn State Park</strong>'))
  expect(html).toContain('Dark sky park · 55 mi south')
  expect(html).toContain('Dark · 3 of 9')
})

test('only the 12 nearest show until Show more', () => {
  const many = Array.from({ length: 15 }, (_, i) => ({ ...hawn, id: `p${i}`, name: `Place ${i}`, latitude: 38 - i * 0.1 }))

  expect(near({ places: many }).match(/class="map-place"/g)).toHaveLength(12)
  expect(near({ places: many })).toContain('Show 3 more')
})

test('with nothing within 300 miles, the list says so', () => {
  expect(near({ places: [bigBend] })).toContain('No certified dark sky places within 300 miles yet.')
})

test('a kilometer home is told about its own distance in kilometers', () => {
  expect(near({ places: [bigBend], home: { name: 'Berlin', country: 'DE', latitude: 52.52, longitude: 13.4 } })).toContain('No certified dark sky places within 500 kilometers yet.')
})

test('list rows never carry a chosen mark, since the list hides while a place is open', () => {
  expect(readFileSync(new URL('./ListView.jsx', import.meta.url), 'utf8')).not.toContain('chosenId')
})

test('a small Suggest link sits at the end, opening Contact with the topic set', () => {
  expect(near({})).toContain('href="/contact?topic=suggestion"')
  expect(near({})).toContain('Suggest a place we missed')
})

test('with no place set there is no answer and no nearby list', () => {
  const html = near({ isSample: true, home: null })

  expect(html).not.toContain('map-answer')
  expect(html).not.toContain('Stargazing places near you')
})

test('the pill shows the step in words beside its color as it looks on the map, or nothing when unknown', () => {
  expect(renderToStaticMarkup(<StepPill step={7} />)).toBe(`<span class="map-pill"><i style="background:${swatch(7, 'normal')}"></i>Bright · 7 of 9</span>`)
  expect(renderToStaticMarkup(<StepPill step={null} />)).toBe('')
})

test('a place row’s light pollution pill keeps its color dot to the left of its words', () => {
  const css = readFileSync('src/components/map/MapPanel.css', 'utf8')
  const stacked = css.match(/\.map-place > span:not\(([^)]*)\) \{[^}]*display: grid/)

  expect(stacked).not.toBeNull()
  expect(stacked[1]).toContain('.map-pill')
})
