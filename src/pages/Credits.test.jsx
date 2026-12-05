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



// PASSES CREDITS

test('the passes credits name CelesTrak and satellite.js', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('Space station orbits: CelesTrak')
  expect(html).toContain('Orbit math: satellite.js, MIT')
})
