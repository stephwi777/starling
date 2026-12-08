import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import Credits from './Credits.jsx'



// PLANETS

test('the credits sit on five planets, one for each kind of source', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html.match(/<h2>/g).length).toBe(6)
  expect(html).toContain('<h2>Stars and planets</h2>')
  expect(html).toContain('<h2>Weather and places</h2>')
  expect(html).toContain('<h2>The Sun and aurora</h2>')
  expect(html).toContain('<h2>Pictures</h2>')
  expect(html).toContain('<h2>The Sky map</h2>')
})



// MAP CREDITS

test('the map credits name where the places come from', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('href="https://darksky.org/what-we-do/international-dark-sky-places/"')
  expect(html).toContain('href="https://www.wikidata.org"')
  expect(html).toContain('href="https://nominatim.org"')
  expect(html).toContain('href="https://www.openstreetmap.org/copyright"')
  expect(html).toContain('ODbL')
})

test('the map credits cite the light pollution atlas, its data and its license', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('href="https://doi.org/10.1126/sciadv.1600377"')
  expect(html).toContain('href="https://doi.org/10.5880/GFZ.1.4.2016.001"')
  expect(html).toContain('Falchi et al. 2016')
  expect(html).toContain('CC BY-NC 4.0')
})



// PASSES CREDITS

test('the passes credits name CelesTrak and satellite.js', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('href="https://celestrak.org"')
  expect(html).toContain('href="https://github.com/shashwatak/satellite-js"')
})

test('the Star dome’s Milky Way credits ESA’s Gaia with its licence', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('ESA/Gaia/DPAC')
  expect(html).toContain('A. Moitinho, CC BY-SA 3.0 IGO')
})



// EVERY SOURCE

test('every source keeps its link', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)
  const links = [
    'https://github.com/cosinekitty/astronomy',
    'https://github.com/ofrohn/d3-celestial',
    'https://open-meteo.com',
    'https://www.geonames.org',
    'https://www.swpc.noaa.gov',
    'https://sdo.gsfc.nasa.gov',
    'https://www.ncei.noaa.gov/products/world-magnetic-model',
    'https://www.naturalearthdata.com',
    'https://d3js.org',
    'https://apod.nasa.gov',
    'https://svs.gsfc.nasa.gov/4720',
    'https://planetarynames.wr.usgs.gov',
    'https://nova.astrometry.net',
    'https://maplibre.org',
    'https://openfreemap.org',
    'https://earthobservatory.nasa.gov/features/NightLights',
  ]

  links.forEach(link => expect(html).toContain(`href="${link}"`))
})
