import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import * as markers from './placeMarkers.js'

const { nearCenter, placesInView } = markers



// HELPERS

const flat = ([longitude, latitude]) => ({ x: longitude * 10, y: -latitude * 10 })
const at = (id, longitude, latitude) => ({ id, longitude, latitude })



// MARKERS

test('every place in view gets its own star, even when they sit on top of each other', () => {
  const places = [at('a', 10, -10), at('b', 10.1, -10), at('c', 10.2, -10.1)]

  expect(placesInView(places, { project: flat, width: 400, height: 400, center: 0, chosenId: null }).map(place => place.id)).toEqual(['a', 'b', 'c'])
})

test('places well off screen get no star, and the chosen place is drawn on its own', () => {
  const places = [at('a', 10, -10), at('far', 200, -10), at('chosen', 12, -10)]

  expect(placesInView(places, { project: flat, width: 400, height: 400, center: 0, chosenId: 'chosen' }).map(place => place.id)).toEqual(['a'])
})

test('a place across the 180° line shows on the world copy nearest the middle', () => {
  const [star] = placesInView([at('niue', -169.9, -19)], { project: flat, width: 4000, height: 400, center: 175, chosenId: null })

  expect(star.longitude).toBeCloseTo(190.1)
})

test('a place is moved to the world copy nearest the map’s middle, so choosing it never flies the long way round', () => {
  expect(nearCenter(at('niue', -169.9, -19), 175).longitude).toBeCloseTo(190.1)
  expect(nearCenter(at('fiji', 179, -17), -170).longitude).toBeCloseTo(-181)
  expect(nearCenter(at('home', -90, 38), -90).longitude).toBe(-90)
})

test('each marker is a teal dot with the shared dark edge and a dark picture inside', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon svg \{[^}]*fill: var\(--teal\);[^}]*stroke: var\(--zenith\)/)
  expect(css).toMatch(/\.place-icon \.cut \{[^}]*fill: var\(--zenith\);[^}]*stroke: none/)
})

test('every marker is one fixed size, so zooming never shifts where its dot sits', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon \{[^}]*width: 44px;[^}]*height: 44px/)
  expect(css).not.toContain('--tap')
  expect(markers.tapSizes).toBeUndefined()
})

test('only the drawn dot catches clicks, so a click opens the dot you see, even where dots overlap', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon \{[^}]*pointer-events: none/)
  expect(css).toMatch(/\.place-icon path \{[^}]*pointer-events: visiblePainted/)
})
