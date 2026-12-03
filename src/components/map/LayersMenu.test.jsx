import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { startLayers } from '../../map/layers.js'
import LayersMenu, { LayerSwitches } from './LayersMenu.jsx'



// HELPERS

const draw = (layers, lightsView = 'night') => renderToStaticMarkup(<LayerSwitches layers={layers} lightsView={lightsView} onChange={() => {}} onLightsView={() => {}} />)



// SWITCHES

test('only layers that exist get a switch', () => {
  const html = draw(startLayers([]))

  expect(html).toContain('Light pollution')
  expect(html).toContain('Roads')
  expect(html).toContain('Highways and main roads')
  for (const later of ['Aurora', 'Clouds', 'Observatories']) expect(html).not.toContain(later)
})

test('switches say whether they’re on', () => {
  expect(draw(startLayers([]))).toContain('role="switch" aria-checked="false"')
  expect(draw(startLayers(['roads']))).toContain('role="switch" aria-checked="true"')
})

test('the key shows the home dot in words', () => {
  expect(draw(startLayers([]))).toContain('Your location')
  expect(draw(startLayers([]))).not.toContain('Your place')
})



// LIGHT POLLUTION VIEW

test('with light pollution on, a choice of two views sits under its switch', () => {
  const html = draw(startLayers([]))

  expect(html).toContain('<legend>Show light pollution as</legend>')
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
  expect(html).toContain('Higher means more light.')
})



// MENU

test('the menu starts closed behind its button', () => {
  const html = renderToStaticMarkup(<LayersMenu layers={startLayers([])} onChange={() => {}} />)

  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('aria-controls="map-layers"')
  expect(html).not.toContain('role="switch"')
})
