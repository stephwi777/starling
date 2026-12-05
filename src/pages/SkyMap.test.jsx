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

test('on phones the open credits wrap before the Layers button instead of running under it', () => {
  expect(css).toMatch(/@media \(width < 700px\)[\s\S]*\.maplibregl-ctrl-bottom-right \.maplibregl-ctrl-attrib\s*{[^}]*max-width: calc\(100vw - 200px\)/)
})

test('the scale chip stays in the left corner, on top of the open panel, and moves into Layers on phones', () => {
  expect(css).toMatch(/\.map-bottom-bar\s*{[^}]*left: 16px;[^}]*z-index: 6;/)
  expect(css).not.toMatch(/\.map-bottom-bar\[data-panel="closed"\]/)
  expect(css).toMatch(/\.map-stage:has\(\.map-bottom-bar \.map-scale\) \.map-panel-body\s*{[^}]*padding-bottom/)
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

test('a chosen place sits above the tall phone sheet, both from a link and when picked', () => {
  const code = readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')

  expect(code).toMatch(/jumpTo\(\{ \.\.\.view, padding: linked \? tallRoom\(made\) : room\(\) \}\)/)
  expect(code).toMatch(/motionOff\(\), tallRoom\(map\)\)/)
})

test('choosing a place moves the map to its copy nearest the middle', () => {
  expect(readFileSync(new URL('./SkyMap.jsx', import.meta.url), 'utf8')).toMatch(/nearCenter\(next, map\.getCenter\(\)\.lng\)/)
})

test('a link to a place that doesn’t exist opens the map plainly', () => {
  const html = page('?place=nope', false)

  expect(html).not.toContain('place-title')
  expect(html).toContain('Stargazing places near you')
})
