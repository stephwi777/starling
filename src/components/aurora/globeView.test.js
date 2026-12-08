import { readFileSync } from 'node:fs'
import { range } from 'd3-array'
import { expect, test } from 'vitest'
import { toGrid } from '../../sky/auroraGrid.js'
import { viewLines } from '../../sky/auroraLines.js'
import { globeHeading, globeLabel, homeRotation, readout, spotWords } from './globeView.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58 }
const ring = toGrid({ coordinates: range(0, 360).flatMap(lon => range(60, 72).map(lat => [lon, lat, 20])) })



// VIEW

test('the globe faces the place, tilted toward its pole', () => {
  expect(homeRotation({ latitude: 39.1, longitude: -94.58 })).toEqual([94.58, -56])
  expect(homeRotation({ latitude: -42.9, longitude: 147.3 })).toEqual([-147.3, 56])
})



// WORDS

test('reading a spot', () => {
  expect(spotWords(ring, [19, 69.5], { advanced: false })).toBe('Near Tromsø: Bright.')
  expect(spotWords(ring, [19, 69.5], { advanced: true })).toBe('Near Tromsø: Bright (20 out of 100).')
  expect(spotWords(ring, [-40, 30], { advanced: false })).toBe('Over 30°N, 40°W: None.')
})

test('the globe’s label says where it’s strongest and how far away the eyes line is', () => {
  const label = globeLabel({ grid: ring, lines: viewLines(ring, 1), place: KC, hemisphere: 1, estimate: false })

  expect(label).toMatch(/^The aurora: strongest (near|over) .+ \(bright\)\. The line where eyes might see it is about [\d,]+\u00a0km from Kansas City\.$/)
  expect(globeLabel({ grid: ring, lines: viewLines(ring, 1), place: { ...KC, country: 'US' }, hemisphere: 1, estimate: false })).toMatch(/about [\d,]+\u00a0mi from Kansas City\.$/)
  expect(globeLabel({ grid: ring, lines: viewLines(ring, 1), place: { ...KC, latitude: 55 }, hemisphere: 1, estimate: true })).toMatch(/^Estimated aurora: .+ Kansas City is inside the line where eyes might see it\.$/)
})



// FIXES

test('the readout is worked out from the tapped spot, so it follows the chosen time', () => {
  expect(readout(ring, null, { advanced: false })).toBe('Tap or click anywhere on the globe to read the aurora’s strength there.')
  expect(readout(ring, [19, 69.5], { advanced: false })).toBe('Near Tromsø: Bright.')
})

test('the globe heading keeps weekday capitals', () => {
  expect(globeHeading({ isNow: true })).toBe('Where the aurora is right now')
  expect(globeHeading({ isNow: false, night: 'Tonight', time: '9pm' })).toBe('Where the aurora is tonight at 9pm')
  expect(globeHeading({ isNow: false, night: 'Wednesday night', time: '9pm' })).toBe('Where the aurora is Wednesday night at 9pm')
})

test('phones can still scroll the page over the globe', () => {
  const css = readFileSync(new URL('./Aurora.css', import.meta.url), 'utf8')

  expect(css).toMatch(/\.globe \{[^}]*touch-action: pan-y;/)
})

test('the globe shrinks with the screen height so the time strip fits under it', () => {
  const css = readFileSync(new URL('./Aurora.css', import.meta.url), 'utf8')

  expect(css).toMatch(/\.globe-turn \{[^}]*max-width: clamp\(260px, calc\(100svh - 490px\), 520px\);/)
})
