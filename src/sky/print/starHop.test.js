import { expect, test } from 'vitest'
import { chartDirection, distanceWords, findHop, hopSteps, objectName } from './starHop.js'
import SKY from './printSky.json'



// STARS

const STARS = SKY.stars.map(([ra, dec, mag, label = '']) => ({ ra, dec, mag, label }))
const ANDROMEDA = { ra: 10.68, dec: 41.27, mag: 3.4, name: 'Andromeda Galaxy' }



// WORDS

test('directions follow the chart, with north up and east to the left', () => {
  const here = { ra: 10, dec: 40 }

  expect(chartDirection(here, { ra: 10, dec: 45 })).toBe('up')
  expect(chartDirection(here, { ra: 15, dec: 40 })).toBe('left')
  expect(chartDirection(here, { ra: 15, dec: 40 }, true)).toBe('right')
  expect(chartDirection(here, { ra: 5, dec: 35 })).toBe('down and to the right')
})

test('distances use fingers and fists, with degrees in advanced mode', () => {
  expect(distanceWords(1)).toBe('one finger')
  expect(distanceWords(5)).toBe('half a fist')
  expect(distanceWords(10)).toBe('one fist')
  expect(distanceWords(14)).toBe('a fist and a half')
  expect(distanceWords(21)).toBe('2 fists')
  expect(distanceWords(5.24, true)).toBe('half a fist (5.2°)')
})



// HOPS

test('the Andromeda Galaxy is found by hopping from a bright named star', () => {
  const hop = findHop(ANDROMEDA, [...STARS, ANDROMEDA])

  expect(['Mirach', 'Alpheratz']).toContain(hop.start.label)
  expect(hop.path.at(-1)).toBe(ANDROMEDA)
  expect(hop.path.length).toBeGreaterThan(2)
  expect(hop.direct).toBe(false)
})

test('every step is a short hop', () => {
  const hop = findHop(ANDROMEDA, [...STARS, ANDROMEDA])
  const steps = hopSteps(hop, ANDROMEDA)

  expect(steps[0]).toMatch(/^Start at /)
  expect(steps.at(-1)).toMatch(/the Andromeda Galaxy!$/)
  expect(steps).toHaveLength(hop.path.length)
})

test('names get "the" unless they are catalog numbers or belong to someone', () => {
  expect(objectName('Pleiades')).toBe('the Pleiades')
  expect(objectName('M2')).toBe('M2')
  expect(objectName('Bode’s Galaxy')).toBe('Bode’s Galaxy')
})

test('nothing to hop from far from any bright star gives no path', () => {
  const lonely = { ra: 0, dec: -89, mag: 9, name: 'nothing' }

  expect(findHop(lonely, [lonely, ...STARS.filter(star => star.dec > 0)])).toBeNull()
})
