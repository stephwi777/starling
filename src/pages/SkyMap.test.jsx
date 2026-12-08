import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { beforeAll, expect, test, vi } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import SkyMap from './SkyMap.jsx'
import { MapFailed } from '../components/map/MapCanvas.jsx'



// HELPERS

beforeAll(() => vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })))

function page(address = '', isSample = true) {
  const place = { place: { ...SAMPLE_PLACE, name: 'St. Louis', latitude: 38.63, longitude: -90.2 }, isSample, openPicker: () => {} }

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/map${address}`]}>
      <PlaceContext value={place}>
        <SettingsContext value={{ mode: 'hobbyist', light: 'normal' }}>
          <SkyMap />
        </SettingsContext>
      </PlaceContext>
    </MemoryRouter>,
  )
}



// PAGE

test('the page is the Sky map, with the map named for screen readers', () => {
  const html = page()

  expect(html).toContain('<title>Sky map | Starling</title>')
  expect(html).toContain('aria-label="Map of stargazing places and light pollution"')
})

test('without a place there is no way back home; with one there is', () => {
  expect(page('', true)).not.toContain('Back to my location')
  expect(page('', false)).toContain('Back to my location')
  expect(page('', false)).not.toContain('my place')
})

test('zoom buttons are there, and room is kept for the clouds timeline', () => {
  const html = page()

  expect(html).toContain('aria-label="Zoom in"')
  expect(html).toContain('aria-label="Zoom out"')
  expect(html).toContain('class="map-bottom-bar"')
})



// PANEL

test('the panel starts open on wide screens, so its opener is hidden', () => {
  const html = page()

  expect(html).toContain('aria-label="Close the panel"')
  expect(html).not.toContain('Places near you')
})

test('without a place, the panel asks for one', () => {
  expect(page('', true)).toContain('Set your location to see places near you')
})



// CLOUDS

test('a clouds link with a saved home starts checking the clouds and loading the photos', () => {
  const html = page('?layers=clouds', false)

  expect(html).toContain('Clouds tonight')
  expect(html).toContain('Getting the cloud forecast…')
  expect(html).toContain('Getting the satellite photos…')
})

test('any linked view, including a park link that loads later, keeps its place instead of fitting the clouds ring', () => {
  expect(readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')).toMatch(/Boolean\(address\.at \|\| address\.place\)/)
})

test('the ring fit and its in-view check keep clear of the bottom bar and the phone’s top buttons, measured when they run, and never ask for more padding than the canvas has', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/<div ref=\{bottomBar\} className="map-bottom-bar">/)
  expect(code).toMatch(/const controls = sheet \? Math\.max\(0, \.\.\.\[\.\.\.bar\.parentElement\.querySelectorAll\('\.map-buttons, \.map-layers-button'\)\]\.map\(element => element\.getBoundingClientRect\(\)\.bottom - box\.top\)\) : 0/)
  expect(code).toMatch(/fitInside\(ringPadding\(room\(\), \{ offset: parseFloat\(getComputedStyle\(bar\)\.bottom\) \|\| 0, height: bar\.offsetHeight, timeline: bar\.querySelector\('\.cloud-timeline'\)\?\.offsetHeight \?\? 0, loaded: frames\.list\.length > 0, sheet, controls \}\), size\)/)
  expect(code).toMatch(/const padding = ringRoom\(target\)\s+if \(ringInView\(seenBounds\(target, padding\), home\)\) return\s+moveMap\(target, \{ bounds: ringBounds\(home\) \}, motionOff\(\), padding\)/)
})

test('a home set or changed later fits the clouds ring in Near you mode, except in a linked view', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/shownKey\.current = placeKey\s+if \(layers\.clouds && reach === 'near' && !address\.at && !address\.place\) fitRing\(map\)\s+else if \(goesHome/)
})

test('without the clouds layer there is no clouds answer or timeline', () => {
  const html = page('', false)

  expect(html).not.toContain('Clouds tonight')
  expect(html).not.toContain('Getting the cloud forecast…')
  expect(html).not.toContain('Getting the satellite photos…')
})

test('a clouds link with no home shows the photos but no answer', () => {
  const html = page('?layers=clouds', true)

  expect(html).not.toContain('Clouds tonight')
  expect(html).toContain('Getting the satellite photos…')
})



// MAP CREDITS

const css = readFileSync(new URL('./SkyMap.css', import.meta.url), 'utf8')

test('the map credits button has the site’s focus ring and stays visible when open', () => {
  expect(css).toMatch(/\.maplibregl-ctrl-attrib-button:focus\s*{[^}]*box-shadow: none/)
  expect(css).toMatch(/\.maplibregl-ctrl-attrib-button:focus-visible\s*{[^}]*var\(--beak\)/)
  expect(css).toMatch(/\.maplibregl-compact-show \.maplibregl-ctrl-attrib-button\s*{[^}]*var\(--frost\)/)
})

test('the spot pin is a yellow location pin with a dark edge that drops in gently, only when motion is allowed', () => {
  expect(css).toMatch(/\.spot-pin svg\s*{[^}]*fill: var\(--beak\);[^}]*stroke: var\(--zenith\)/)
  expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*{\s*:root:not\(\.still\) \.spot-pin svg\s*{[^}]*animation: spot-pin-drop/)
  expect(css).not.toMatch(/border-radius: 50% 50% 50% 0/)
})

test('the home dot and the spot pin wear the same thick dark edge', () => {
  expect(css).toMatch(/--mark-edge: 3px/)
  expect(css).toMatch(/\.home-dot\s*{[^}]*border: var\(--mark-edge\) solid var\(--zenith\)/)
  expect(css).toMatch(/\.spot-pin svg\s*{[^}]*stroke-width: calc\(var\(--mark-edge\) \* 2\);/)
  expect(css).toMatch(/\.spot-pin path\s*{[^}]*vector-effect: non-scaling-stroke/)
})

test('on wide screens the credits button sits centered under the zoom buttons, one gap below them', () => {
  expect(css).toMatch(/\.map-buttons\s*{[^}]*right: 16px;[^}]*bottom: 48px;/)
  expect(css).toMatch(/@media \(width >= 700px\)\s*{[^@]*\.map-stage \.maplibregl-ctrl-bottom-right \.maplibregl-ctrl-attrib\s*{[^}]*margin: 0 26px 16px 0/)
})

test('on phones the cloud timeline sits just above the small sheet, at its measured top', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(css).toMatch(/@media \(width < 700px\)[\s\S]*\.map-bottom-bar\s*{\s*bottom: calc\(var\(--sheet-top, 132px\) \+ 8px\);\s*left: 12px;\s*right: 12px;/)
  expect(code).toMatch(/<MapPanel panelRef=\{panel\} /)
  expect(code).toMatch(/onPeek=\{peek => setSheetTop\(peek \+ SHEET_GAP\)\}/)
  expect(code).toMatch(/style=\{sheet && sheetTop \? \{ '--sheet-top': `\$\{sheetTop\}px` \} : undefined\}/)
})

test('on phones the cloud timeline hides while the sheet is open, and Play stops with it', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(css).toMatch(/@media \(width < 700px\)[\s\S]*\.map-stage:has\(\.map-panel\[data-state="open"\]:not\(\[data-dragging\]\)\) \.map-bottom-bar\s*{\s*visibility: hidden;\s*}/)
  expect(code).toMatch(/if \(sheet && expanded && playing\) setPlaying\(false\)/)
})

test('on phones the open credits wrap before the Layers button instead of running under it', () => {
  expect(css).toMatch(/@media \(width < 700px\)[\s\S]*\.maplibregl-ctrl-bottom-right \.maplibregl-ctrl-attrib\s*{[^}]*max-width: calc\(100vw - 200px\)/)
})

test('the scale chip shows only for Darkness steps, beside the open panel rather than over it, and moves into Layers on phones', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/\{layers\.lights && lightsView === 'steps' && <LightScale/)
  expect(css).toMatch(/\.map-bottom-bar\s*{[^}]*left: 16px;[^}]*z-index: 6;/)
  expect(css).toMatch(/@media \(width >= 700px\)\s*{[^@]*\.map-stage:has\(\.map-panel\[data-state="open"\]\) \.map-bottom-bar\s*{[^}]*bottom: 40px;[^}]*left: 402px/)
  expect(css).not.toMatch(/padding-bottom: 176px/)
  expect(css).toMatch(/@media \(width < 700px\)[\s\S]*\.map-bottom-bar \.map-scale\s*{[^}]*display: none/)
})



// MAP FAILED

test('if the map can’t load, the stage says so in words', () => {
  expect(renderToStaticMarkup(<MapFailed />)).toContain('The map can’t load on this device. Search still works.')
})



// PLACE LINKS

test('a link to a certified place opens its place view', () => {
  expect(page('?place=stacy-park-urban-night-sky-place', false)).toContain('<h2 id="place-title">Stacy Park</h2>')
})

test('on phones a link to a place opens the sheet tall, so the place is in view', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))

  try {
    expect(page('?place=stacy-park-urban-night-sky-place', false)).toContain('data-state="open"')
    expect(page('', false)).toContain('data-state="small"')
  } finally {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  }
})

test('a chosen place sits above the tall phone sheet, from a link, a park that loaded before the map, or a pick', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/jumpTo\(\{ \.\.\.openingView\(\{ view, opened, at: address\.at \}\), padding: opened \? tallRoom\(made\) : room\(\) \}\)/)
  expect(code).toMatch(/const opened = chosenNow\.current/)
  expect(code).toMatch(/motionOff\(\), tallRoom\(map\)\)/)
})

test('an open place view’s Moon and Fully dark lines move on with the weather round, so a page left open stays current', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/const weatherFresh = useFreshTime\(spot \? `spot \$\{spot\.id\}` : chosen\?\.id \?\? null\)/)
  expect(code).toMatch(/const weatherRound = weatherFresh\.round/)
  expect(code).toMatch(/placeTonight\(\{ \.\.\.chosen, timeZone: zone \}, weatherFresh\.at\)/)
  expect(code).toMatch(/\}, \[chosen, zone, weatherFresh\.at\]\)/)
})

test('choosing a place moves the map to its copy nearest the middle', () => {
  expect(readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')).toMatch(/nearCenter\(next, map\.getCenter\(\)\.lng\)/)
})

test('a link to a place that doesn’t exist opens the map plainly', () => {
  const html = page('?place=nope', false)

  expect(html).not.toContain('place-title')
  expect(html).toContain('Stargazing places near you')
})



// PARKS FROM OPENSTREETMAP

test('the page loads only the park squares that reach 500 km of home, which covers 300 miles too', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/cellsNear\(home, HOME_REACH_KM\)/)
  expect(code).toMatch(/const HOME_REACH_KM = 500/)
  expect(code).not.toMatch(/cellsInView\(/)
})

test('a shared link to a park loads its square before opening it', () => {
  expect(readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')).toMatch(/cellOfId\(address\.place\)/)
})

test('a park link with no home set opens the map plainly while its square loads', () => {
  const html = page('?place=hawn-state-park-35n95w-w33166421', true)

  expect(html).not.toContain('place-title')
  expect(html).toContain('Set your location to see places near you')
})



// KEYBOARD

test('the zoom and home buttons come before the map, so Tab reaches them without passing every marker', () => {
  const html = page('', false)

  expect(html.indexOf('class="map-buttons"')).toBeGreaterThan(-1)
  expect(html.indexOf('class="map-buttons"')).toBeLessThan(html.indexOf('class="map-canvas"'))
})



// SLIM PHONE TIMELINE

test('on phones the cloud bar is one slim row: Play, the slider and the short time', () => {
  const phone = css.slice(css.indexOf('/* SLIM PHONE TIMELINE */'))

  expect(phone).toMatch(/@media \(width < 700px\)/)
  expect(phone).toMatch(/\.cloud-timeline\s*{[^}]*grid-template-columns: auto 1fr auto;/)
  expect(phone).toMatch(/\.cloud-readout,\s*\.cloud-timeline > \.cloud-parts\s*{[^}]*clip-path: inset\(50%\);/)
  expect(phone).toMatch(/\.cloud-controls button:is\(:first-child, :last-child\):not\(:only-child\),\s*\.cloud-ruler \.cloud-parts\s*{\s*display: none;/)
  expect(phone).toMatch(/\.cloud-timeline > \.cloud-short\s*{\s*grid-column: auto;\s*display: block;/)
  expect(css.slice(0, css.indexOf('/* SLIM PHONE TIMELINE */'))).toMatch(/\.cloud-short\s*{\s*display: none;/)
})

test('on phones the cloud bar stays put and the sheet slides over it, hiding it from keyboards only once it is covered', () => {
  const panel = readFileSync(new URL('../components/map/MapPanel.jsx', import.meta.url), 'utf8')
  const phone = css.slice(css.indexOf('/* PHONES */'))

  expect(phone).toMatch(/\.map-bottom-bar\s*{\s*bottom: calc\(var\(--sheet-top, 132px\) \+ 8px\);\s*left: 12px;\s*right: 12px;\s*z-index: 4;\s*}/)
  expect(phone).toMatch(/\.map-stage:has\(\.map-panel\[data-state="open"\]:not\(\[data-dragging\]\)\) \.map-bottom-bar\s*{\s*visibility: hidden;\s*}/)
  expect(phone).toMatch(/:root:not\(\.still\) \.map-stage:has\(\.map-panel\[data-state="open"\]:not\(\[data-dragging\]\)\) \.map-bottom-bar\s*{\s*transition: visibility 0s 0\.32s;/)
  expect(panel).not.toContain('--sheet-drag')
  expect(css).not.toContain('--sheet-drag')
})

