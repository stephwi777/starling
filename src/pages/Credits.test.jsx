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

  expect(html).toContain('The Sky map, Earth’s city lights at night, and stargazing places: certified dark sky places, parks, campgrounds, viewpoints and observatories.')
})



// PASSES CREDITS

test('the passes credits name CelesTrak and satellite.js', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('Space station orbits: CelesTrak')
  expect(html).toContain('Orbit math: satellite.js, MIT')
})
