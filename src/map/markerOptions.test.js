import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { markerOptions } from './markerOptions.js'



// HELPERS

const FOLDER = 'src/components/map'



// MARKERS

test('markers move smoothly with the map instead of snapping to whole pixels', () => {
  expect(markerOptions()).toEqual({ subpixelPositioning: true })
  expect(markerOptions({ anchor: 'bottom' })).toEqual({ anchor: 'bottom', subpixelPositioning: true })
})

test('every marker on the map is made with the smooth options', () => {
  const makers = readdirSync(FOLDER).filter(name => name.endsWith('.js') && !name.endsWith('.test.js')).map(name => readFileSync(`${FOLDER}/${name}`, 'utf8')).filter(text => text.includes('new maplibregl.Marker('))

  expect(makers.length).toBe(3)
  expect(makers.every(text => !/new maplibregl\.Marker\((?!markerOptions\()/.test(text))).toBe(true)
})
