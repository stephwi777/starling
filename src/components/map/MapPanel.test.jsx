import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import MapPanel from './MapPanel.jsx'
import ListView, { PlaceList } from './ListView.jsx'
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

test('the panel shows a named arrow back to Sky tools, before the title, only when opened from the Tools page', () => {
  const html = renderToStaticMarkup(<MemoryRouter><MapPanel open expanded={false} onClose={none} onExpand={none} fromTools>x</MapPanel></MemoryRouter>)
  const link = html.match(/<a [^>]*>/)[0]

  expect(link).toContain('href="/tools"')
  expect(link).toContain('aria-label="Back to Sky tools"')
  expect(html.indexOf('Back to Sky tools')).toBeLessThan(html.indexOf('<h1 id="map-title">'))
  expect(panel({ sheet: false })).not.toContain('Back to Sky tools')
})

test('the phone sheet keeps its handle beside the back arrow', () => {
  const html = renderToStaticMarkup(<MemoryRouter><MapPanel sheet open expanded={false} onClose={none} onExpand={none} fromTools>x</MapPanel></MemoryRouter>)

  expect(html).toContain('Back to Sky tools')
  expect(html).toContain('Show more')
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

test('the panel hands its element to the page, so the page can measure the sheet', () => {
  expect(readFileSync(new URL('./MapPanel.jsx', import.meta.url), 'utf8')).toMatch(/function MapPanel\(\{ panelRef, [^}]*\}\)[\s\S]*<aside ref=\{panelRef\} id="map-panel"/)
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

test('with a place set, the purple box is titled for home, then says what you’ll see, then gives home’s darkness as a dot and number', () => {
  const html = near({})

  expect(html).toContain('<section class="map-answer-box" aria-labelledby="home-sky-title"><h2 id="home-sky-title">Your sky in St. Louis</h2><p class="map-answer">You’ll see about 200 stars and no Milky Way.</p><p class="map-step"><i style="background:')
  expect(html).toMatch(/<p class="map-step"><i [^>]*><\/i>City · 8 of 9<\/p>/)
})

test('while home’s step is unknown, the box keeps its title and key but says nothing it doesn’t know; with no place set there is no box', () => {
  const html = near({ homeStep: null })

  expect(html).toContain('Your sky in St. Louis')
  expect(html).not.toContain('class="map-answer"')
  expect(html).not.toContain('of 9</p>')
  expect(near({ isSample: true, home: null })).not.toContain('map-answer-box')
})



// PHONE SHEET

const css = readFileSync(new URL('./MapPanel.css', import.meta.url), 'utf8')

test('the small phone sheet still asks for a location when none is set', () => {
  expect(css).toMatch(/\[data-state="small"\] \.map-panel-body > :not\(\.map-search, \.map-no-place\)/)
})

test('the small phone sheet slides down to show just its heading and search, keeping one height so it can glide', () => {
  expect(css).toMatch(/\.map-panel\[data-state="small"\]\s*{\s*transform: translateY\(calc\(100% - var\(--peek, 124px\)\)\);\s*}/)
  expect(css).toMatch(/\[data-state="small"\] \.map-panel-body > :not\(\.map-search, \.map-no-place\)\s*{\s*visibility: hidden;/)
  expect(css).not.toMatch(/\.map-panel\[data-state="small"\]\s*{[^}]*height: auto/)
})

test('the phone sheet’s heading can be dragged up and down without scrolling the page', () => {
  expect(css).toMatch(/\.map-panel-head\s*{[^}]*touch-action: none;/)
  expect(css).toMatch(/\.map-panel\[data-dragging\]\s*{\s*transition: none;/)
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

test('under the purple box come the nearest dark sky and the nearest darkest sky, as place rows, before the list', () => {
  const html = near({ places: [hawn, stacy, bigBend] })

  expect(html).toContain('<em>Nearest dark sky</em><strong>Hawn State Park</strong>')
  expect(html).toContain('<em>Nearest darkest sky</em><strong>Big Bend National Park</strong>')
  expect(html).toContain('Darkest, </span>1 of 9')
  expect(html.indexOf('map-answer-box')).toBeLessThan(html.indexOf('Nearest dark sky'))
  expect(html.indexOf('Nearest darkest sky')).toBeLessThan(html.indexOf('<h2>Stargazing places near you</h2>'))
})

test('with a place set, the list shows the nearest places', () => {
  const html = near({ places: [hawn, stacy] })
  const section = html.slice(html.indexOf('<h2>Stargazing places near you</h2>'))

  expect(html).toContain('<h2>Stargazing places near you</h2>')
  expect(section.indexOf('Stacy Park')).toBeLessThan(section.indexOf('Hawn State Park</strong>'))
  expect(html).toContain('Dark sky park · 55 mi south')
  expect(html).toContain('Dark, </span>3 of 9')
})

const many = Array.from({ length: 25 }, (_, i) => ({ ...hawn, id: `p${i}`, name: `Place ${i}`, latitude: 38 - i * 0.05, step: 6 }))

test('only the 12 nearest show at first, then 10 more at a time, saying how many are left', () => {
  const html = near({ places: many })

  expect(html.match(/class="map-place"/g)).toHaveLength(12)
  expect(html).toContain('Show 10 more <span>· 13 left</span>')
  expect(html).not.toContain('Show fewer')
})

test('after Show more, the last batch is only what’s left, and Show fewer goes back to the first 12', () => {
  const list = shown => renderToStaticMarkup(<PlaceList title="Stargazing places near you" places={many} home={stLouis} first={12} shown={shown} onShown={none} onChoose={none} />)

  expect(list(22).match(/class="map-place"/g)).toHaveLength(22)
  expect(list(22)).toContain('Show 3 more <span>· 3 left</span>')
  expect(list(22)).toContain('Show fewer')
  expect(list(25)).not.toContain('more <span>')
  expect(list(25)).toContain('Show fewer')
})

test('a long list counts what’s left with a thousands comma', () => {
  const lots = Array.from({ length: 1300 }, (_, i) => ({ ...many[0], id: `l${i}` }))

  expect(renderToStaticMarkup(<PlaceList title="x" places={lots} home={stLouis} first={12} shown={12} onShown={none} onChoose={none} />)).toContain('· 1,288 left')
})

test('Show more moves keyboard focus to the first new place', () => {
  const code = readFileSync(new URL('./ListView.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/focusAt\.current = count/)
  expect(code).toMatch(/rows\.current\[focusAt\.current\]\?\.focus\(\)/)
})

test('Show fewer hands keyboard focus to Show more, since Show fewer goes away', () => {
  const code = readFileSync(new URL('./ListView.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/ref=\{moreButton\}/)
  expect(code).toMatch(/moreButton\.current\?\.focus\(\)/)
})

test('with nothing within 300 miles, the list says so', () => {
  expect(near({ places: [bigBend] })).toContain('No stargazing places within 300 miles yet.')
})

test('a kilometer home is told about its own distance in kilometers', () => {
  expect(near({ places: [bigBend], home: { name: 'Berlin', country: 'DE', latitude: 52.52, longitude: 13.4 } })).toContain('No stargazing places within 500 kilometers yet.')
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

test('the step shows its color as it looks on the map and “7 of 9”, with the word for screen readers, or nothing when unknown', () => {
  expect(renderToStaticMarkup(<StepPill step={7} />)).toBe(`<span class="map-step"><i style="background:${swatch(7, 'normal')}"></i><span class="visually-hidden">Bright, </span>7 of 9</span>`)
  expect(renderToStaticMarkup(<StepPill step={null} />)).toBe('')
})

test('each place row gives the name, then kind and distance, then darkness on its own line', () => {
  const html = near({ places: [hawn] })

  expect(html).toMatch(/<small>Dark sky park · 55 mi south<\/small><span class="map-step">.*3 of 9<\/span><\/span>/)
  const unknown = near({ places: [{ ...hawn, step: null }] })

  expect(unknown.slice(unknown.indexOf('Stargazing places near you'))).not.toContain('class="map-step"')
  expect(css).toMatch(/\.map-step\s*{[^}]*justify-self: start;[^}]*color: var\(--mist\)/)
})

test('a faint line sits between places, and section headings stay on screen while their list scrolls', () => {
  expect(css).toMatch(/\.map-places li \+ li\s*{[^}]*border-top: 1px solid var\(--raised\)/)
  expect(css).toMatch(/\.map-places h2\s*{[^}]*position: sticky;[^}]*top: 0;[^}]*background: var\(--high\)/)
})



// OBSERVATORIES AND STAR NIGHTS

const lookout = { id: 'lookout-35n90w-n1', name: 'Lookout', kind: 'observatory', source: 'osm', latitude: 38.5, longitude: -90.4, step: 7 }
const stacyNights = { ...stacy, id: 'stacy-park-urban-night-sky-place' }

test('observatories and planetariums get their own list: the nearest 5, then Show more, without pills', () => {
  const seven = Array.from({ length: 7 }, (_, i) => ({ ...lookout, id: `o${i}`, name: `Dome ${i}`, latitude: 38.5 - i * 0.05 }))
  const html = near({ places: [hawn, ...seven] })
  const section = html.slice(html.indexOf('Observatories and planetariums'))

  expect(html).toContain('<h2>Observatories and planetariums</h2>')
  expect(section.match(/class="map-place"/g)).toHaveLength(5)
  expect(section).toContain('Show 2 more <span>· 2 left</span>')
  expect(section).toContain('Observatory · ')
  expect(section.slice(0, section.indexOf('Show 2 more'))).not.toContain('map-step')
})

test('list rows carry no Star nights chip', () => {
  expect(near({ places: [stacyNights], now: new Date('2027-01-01') })).not.toContain('Star nights')
})

test('Find star parties sits above the OpenStreetMap credit', () => {
  const html = near({ places: [{ ...hawn, source: 'osm' }] })

  expect(html.indexOf('Find star parties near you')).toBeLessThan(html.indexOf('openstreetmap.org/copyright'))
})

test('lists with OpenStreetMap places credit OpenStreetMap beside them', () => {
  expect(near({ places: [{ ...hawn, source: 'osm' }] })).toContain('href="https://www.openstreetmap.org/copyright"')
  expect(near({ places: [hawn] })).not.toContain('openstreetmap.org/copyright')
})

test('the Star nights chip is gone, and the place view’s extra lines are quiet', () => {
  expect(css).not.toContain('.map-tag')
  expect(css).toMatch(/\.map-place-nights,\s*\.map-place-check\s*{[^}]*color: var\(--mist\)/)
})

test('until the parks near home have loaded, the picks wait and the purple box shows alone', () => {
  const html = near({ places: [hawn], answerReady: false })

  expect(html).not.toContain('Nearest dark sky')
  expect(html).toContain('map-answer-box')
})



// HOVER

test('pointing at or tabbing to a list row lights up its marker, and leaving or closing the list clears it', () => {
  const code = readFileSync(new URL('./ListView.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/onMouseEnter=\{\(\) => onHover\(place\)\}/)
  expect(code).toMatch(/onMouseLeave=\{\(\) => onHover\(null\)\}/)
  expect(code).toMatch(/onFocus=\{\(\) => onHover\(place\)\}/)
  expect(code).toMatch(/onBlur=\{\(\) => onHover\(null\)\}/)
  expect(code).toMatch(/useEffect\(\(\) => \(\) => hoverNow\.current\(null\), \[\]\)/)
  expect(readFileSync(new URL('../../pages/SkyMap.jsx', import.meta.url), 'utf8')).toMatch(/onHover=\{found => placeMarks\.current\?\.hover\(found\)\}/)
})



// DARKNESS KEY

test('inside the purple box, a closed “What 1–9 means” key shows the nine darkness colors as dots, without the estimate note', () => {
  const html = near({ places: [hawn] })
  const box = html.slice(html.indexOf('map-answer-box'), html.indexOf('</section>'))

  expect(box).toContain('<details class="map-how"><summary>What 1–9 means</summary><p>1 is the darkest sky on Earth, 9 a city center. The dot beside each place shows its color on the map.</p><ol class="map-steps">')
  expect(box.match(/<li>/g)).toHaveLength(9)
  expect(box).toContain('<p class="map-scale-ends" aria-hidden="true"><span>Darkest</span><span>Very bright</span></p></details>')
  expect(html).not.toContain('Estimated from NASA')
  expect(html).not.toMatch(/<details class="map-how" open/)
})

test('with no place set there is no darkness key', () => {
  expect(near({ isSample: true, home: null })).not.toContain('What 1–9 means')
})

test('in the key the colors are round dots, like the dots beside each place', () => {
  expect(css).toMatch(/\.map-answer-box \.map-steps i\s*{[^}]*width: 14px;[^}]*height: 14px;[^}]*border-radius: 50%/)
})

test('the closing links sit together in one footer: star parties, then the credit and Suggest as small print', () => {
  const html = near({ places: [{ ...hawn, source: 'osm' }] })
  const foot = html.slice(html.indexOf('<footer class="map-foot">'), html.indexOf('</footer>'))

  expect(foot).toContain('Find star parties near you')
  expect(foot).toContain('Parks and observatories © <a class="map-suggest" href="https://www.openstreetmap.org/copyright"')
  expect(foot).toContain('Suggest a place we missed')
  expect(foot).toMatch(/<p class="map-credit"><a class="map-suggest" href="\/about"[^>]*>About Starling<\/a> · <a class="map-suggest" href="\/credits"[^>]*>Where our sky data comes from<\/a><\/p>/)
  expect(css).toMatch(/\.map-foot\s*{[^}]*gap: 4px;[^}]*border-top: 1px solid/)
})

test('a layer’s view choice is one rounded track split into two equal halves', () => {
  expect(css).toMatch(/\.map-choice-track\s*{[^}]*grid-template-columns: 1fr 1fr;[^}]*border-radius: 999px;[^}]*background: var\(--zenith\)/)
  expect(css).toMatch(/\.map-view-choice\s*{[^}]*margin: 0 12px 10px 8px;/)
  expect(css).toMatch(/\.map-view-choice label\s*{[^}]*min-height: 36px;/)
})
