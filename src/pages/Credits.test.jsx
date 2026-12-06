import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import Credits from './Credits.jsx'



// MAP CREDITS

test('the map credits name where the places come from', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('Certified place facts from DarkSky International')
  expect(html).toContain('Wikidata, CC0')
  expect(html).toContain('Positions found with Nominatim')
})

test('the map credits say OpenStreetMap gives the parks, campgrounds, viewpoints and observatories', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('The Sky map: how bright the night sky is, Earth’s city lights at night, and stargazing places: certified dark sky places, parks, campgrounds, viewpoints and observatories.')
})


test('the map credits cite the light pollution atlas, its data and its license', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('href="https://doi.org/10.1126/sciadv.1600377"')
  expect(html).toContain('href="https://doi.org/10.5880/GFZ.1.4.2016.001"')
  expect(html).toContain('Light pollution: Falchi et al. 2016, The new world atlas of artificial night sky brightness, Science Advances, CC BY-NC 4.0')
  expect(html).toContain('Atlas data: Falchi et al. 2016, GFZ Data Services')
})



// PASSES CREDITS

test('the passes credits name CelesTrak and satellite.js', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('Space station orbits: CelesTrak')
  expect(html).toContain('Orbit math: satellite.js, MIT')
})

test('the Star dome’s Milky Way credits ESA’s Gaia with its licence', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('Milky Way picture: ESA/Gaia/DPAC, CC BY-SA 3.0 IGO')
})
