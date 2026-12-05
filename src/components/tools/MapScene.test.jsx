import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import MapScene from './MapScene.jsx'
import { CITY_GLOWS, DARK_PLACES, LAND } from './mapTile.js'



// TILE

test('the tile is the night Earth on the tile color: land, warm city glows and teal dark places', () => {
  const html = renderToStaticMarkup(<MapScene />)

  expect(html).toContain('aria-hidden="true"')
  expect(html).toContain('<rect width="320" height="200" fill="var(--raised)"')
  expect(html).toContain(`d="${LAND}" fill="var(--wing)"`)
  expect(html.match(/fill="var\(--teal\)"/g)).toHaveLength(DARK_PLACES.length)
  expect(html.match(/fill="var\(--moon\)"/g)).toHaveLength(CITY_GLOWS.length)
  expect(html.match(/class="map-city-glow"/g)).toHaveLength(CITY_GLOWS.length)
  expect(html.match(/class="map-dark-place"/g)).toHaveLength(DARK_PLACES.length)
})

test('every dot stays clear of the edges, even in the phone tile’s wider crop', () => {
  for (const [x, y] of [...DARK_PLACES, ...CITY_GLOWS]) {
    expect(x).toBeGreaterThanOrEqual(14)
    expect(x).toBeLessThanOrEqual(306)
    expect(y).toBeGreaterThanOrEqual(30)
    expect(y).toBeLessThanOrEqual(170)
  }
})
