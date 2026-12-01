import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { buildDomeStars, buildMilkyWay } from './build-dome-sky.mjs'



// HELPERS

function readRaw(file) {
  return JSON.parse(readFileSync(new URL(`../data/raw/${file}`, import.meta.url), 'utf8'))
}



// STARS

test('stars keep their color and Hipparcos number, brightest first', () => {
  const raw = { features: [
    { id: 32349, properties: { mag: -1.44, bv: '0.009' }, geometry: { coordinates: [101.287, -16.716] } },
    { id: 88, properties: { mag: 5.71, bv: '' }, geometry: { coordinates: [-179.5, -48.81] } },
  ] }

  expect(buildDomeStars(raw)).toEqual([[101.287, -16.716, -1.44, 0.01, 32349], [180.5, -48.81, 5.71, 0.6, 88]])
})



// MILKY WAY

test('the Milky Way keeps four brightness levels', () => {
  const levels = buildMilkyWay(readRaw('mw.json')).map(part => part.level)

  expect([...new Set(levels)]).toEqual([1, 2, 3, 4])
})
