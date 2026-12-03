import { expect, test } from 'vitest'
import { homeKey } from './homeMarker.js'



// HELPERS

const place = { name: 'St. Louis', region: 'Missouri', country: 'US', latitude: 38.63, longitude: -90.2 }



// REDRAWING

test('the home dot is redrawn when the place moves or its name changes, so its label stays right', () => {
  expect(homeKey({ ...place, name: 'Saint Louis' })).not.toBe(homeKey(place))
  expect(homeKey({ ...place, latitude: 39 })).not.toBe(homeKey(place))
  expect(homeKey({ ...place })).toBe(homeKey(place))
})
