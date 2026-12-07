import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { LAYERS, startLayers } from '../../map/layers.js'
import LayersMenu, { LayerSwitches } from './LayersMenu.jsx'



// HELPERS

const ST_LOUIS = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const draw = (layers, lightsView = 'night', home = ST_LOUIS) => renderToStaticMarkup(<LayerSwitches layers={layers} lightsView={lightsView} home={home} onChange={() => {}} onLightsView={() => {}} />)



// SWITCHES

test('only layers that exist get a switch', () => {
  const html = draw(startLayers([]))

  expect(html).toContain('Light pollution')
  expect(html).toContain('Roads')
  expect(html).toContain('Highways and main roads')
  expect(html).toContain('Observatories and planetariums')
  expect(html).toContain('Clouds')
  expect(html).not.toContain('Aurora')
})

test('switches say whether they’re on', () => {
  expect(draw(startLayers([]))).toContain('role="switch" aria-checked="false"')
  expect(draw(startLayers(['roads']))).toContain('role="switch" aria-checked="true"')
})

test('the light pollution choices sit inside one track under their legend', () => {
  const html = draw(startLayers([]))

  expect(html).toMatch(/<legend class="visually-hidden">Show light pollution as<\/legend><div class="map-choice-track"><label><input type="radio"[^>]*value="night"/)
})

test('every switch’s note is short enough to stay on one line', () => {
  for (const layer of LAYERS) expect(layer.note.length, layer.note).toBeLessThanOrEqual(30)
})

test('the key names the new place markers and says when they show', () => {
  const html = draw(startLayers([]))

  expect(html).toContain('Campground')
  expect(html).toContain('Observatory or planetarium')
  expect(html).toContain('Parks, campgrounds, viewpoints and observatories show within 300 miles of your location.')
  expect(html).not.toContain('zoom in')
})

test('the key gives the reach in kilometers for a kilometer home, and asks for a location when there is none', () => {
  expect(draw(startLayers([]), 'night', { name: 'Toronto', country: 'CA', latitude: 43.65, longitude: -79.38 })).toContain('show within 500 kilometers of your location.')
  expect(draw(startLayers([]), 'night', null)).toContain('Set your location to see parks, campgrounds, viewpoints and observatories near you.')
})

test('a home in the UK or Australia calls campgrounds campsites in the key and its note', () => {
  const keswick = { name: 'Keswick', country: 'GB', latitude: 54.6, longitude: -3.13 }
  const html = draw(startLayers(['places']), 'night', keswick)

  expect(html).toContain('Campsite</p>')
  expect(html).not.toContain('Campground')
  expect(html).toContain('Parks, campsites, viewpoints and observatories show within 300 miles of your location.')
  expect(draw(startLayers(['places']))).toContain('Campground</p>')
})

test('with observatories off, the key leaves out the observatory', () => {
  const html = draw({ ...startLayers([]), observatories: false })

  expect(html).toContain('Campground')
  expect(html).not.toContain('Observatory or planetarium')
})

test('with places off, the key leaves out parks but still says where observatories show', () => {
  const html = draw({ ...startLayers([]), places: false })

  expect(html).not.toContain('Campground')
  expect(html).toContain('Observatory or planetarium')
  expect(html).toContain('show within 300 miles of your location.')
})

test('the key shows the home dot in words', () => {
  expect(draw(startLayers([]))).toContain('Your location')
  expect(draw(startLayers([]))).not.toContain('Your place')
})



// LIGHT POLLUTION VIEW

test('with light pollution on, a choice of two views sits under its switch', () => {
  const html = draw(startLayers([]))

  expect(html).toContain('<legend class="visually-hidden">Show light pollution as</legend>')
  expect(html).toMatch(/<input type="radio"[^>]*checked=""[^>]*value="night"/)
  expect(html).not.toMatch(/<input type="radio"[^>]*checked=""[^>]*value="steps"/)
  expect(html).toContain('Darkness steps')
})

test('with light pollution off, the view choice goes away', () => {
  expect(draw({ ...startLayers([]), lights: false })).not.toContain('Show light pollution as')
})

test('the Layers card explains how the scale works', () => {
  const html = draw(startLayers([]), 'steps')

  expect(html).toContain('<summary>How the scale works</summary>')
  expect(html).toContain('Higher means more light. 1 is the darkest sky on Earth, 9 a city center. The steps come from the World Atlas of Artificial Night Sky Brightness (Falchi and others, 2016), built from satellite measurements made in 2014, so treat them as a guide.')
})



// MENU

test('the menu starts closed behind its button', () => {
  const html = renderToStaticMarkup(<LayersMenu layers={startLayers([])} onChange={() => {}} />)

  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('aria-controls="map-layers"')
  expect(html).not.toContain('role="switch"')
})



// KEY LAYOUT

test('key rows are evenly spaced with every picture in the same 24px column, and the card is wide enough for one line each', () => {
  const css = readFileSync(new URL('./MapPanel.css', import.meta.url), 'utf8')

  expect(css).toMatch(/\.map-layers-card\s*{[^}]*width: min\(340px, calc\(100vw - 24px\)\)/)
  expect(css).toMatch(/\.map-key \+ \.map-key\s*{[^}]*margin-top: 8px/)
  expect(css).toMatch(/\.map-key \.place-icon\s*{[^}]*flex: none;[^}]*width: 24px/)
  expect(css).toMatch(/\.map-key \.home-dot\s*{[^}]*margin-inline: 3px/)
})

test('the “within 300 miles” note is its own quiet line, not a key row', () => {
  expect(draw(startLayers([]))).toMatch(/<p class="map-key-note">Parks, campgrounds/)
})



// CLOUD CHOICE

test('turning clouds on shows Near you and Worldwide under a hidden legend', () => {
  const html = draw({ ...startLayers([]), clouds: true })

  expect(html).toContain('<legend class="visually-hidden">Show clouds near you (150 miles) or worldwide</legend>')
  expect(html).toMatch(/Near you[\s\S]*Worldwide/)
})

test('Near you is chosen by default', () => {
  expect(draw({ ...startLayers([]), clouds: true })).toMatch(/<input type="radio"[^>]*checked=""[^>]*value="near"/)
})

test('Worldwide is checked when it is the chosen reach', () => {
  const html = renderToStaticMarkup(<LayerSwitches layers={{ ...startLayers([]), clouds: true }} lightsView="night" home={ST_LOUIS} cloudReach="world" onChange={() => {}} onLightsView={() => {}} />)

  expect(html).toMatch(/<input type="radio"[^>]*checked=""[^>]*value="world"/)
  expect(html).not.toMatch(/<input type="radio"[^>]*checked=""[^>]*value="near"/)
})

test('the choice is hidden when clouds are off or there is no home', () => {
  expect(draw({ ...startLayers([]), clouds: false })).not.toContain('Worldwide')
  expect(draw({ ...startLayers([]), clouds: true }, 'night', null)).not.toContain('Worldwide')
})

test('a kilometer home reads 240 km in the legend', () => {
  expect(draw({ ...startLayers([]), clouds: true }, 'night', { ...ST_LOUIS, country: 'DE' })).toContain('near you (240 km)')
})
