import { expect, test } from 'vitest'
import { FLY_ALL, FLY_GROW, FLY_ZOOM, HOME, flyFrame, nextFlight } from './flight.js'



// HELPERS

const POINTS = { Jupiter: { x: 4, y: -2 }, Saturn: { x: -6, y: 8 } }
const point = name => POINTS[name]



// FRAME

test('at home the model looks at the Sun, unzoomed, with no planet grown', () => {
  const frame = flyFrame(HOME, point)

  expect(frame.look).toEqual({ x: 0, y: 0 })
  expect(frame.zoom).toBe(1)
  expect(frame.all).toBe(1)
  expect(frame.grow('Jupiter')).toBe(1)
})

test('after flying to Jupiter every planet is drawn bigger, like moving closer, and Jupiter a little more', () => {
  const frame = flyFrame({ from: null, to: 'Jupiter', k: 1, trip: 1 }, point)

  expect(frame.look).toEqual({ x: 4, y: -2 })
  expect(frame.zoom).toBe(FLY_ZOOM)
  expect(frame.all).toBeCloseTo(FLY_ALL)
  expect(frame.grow('Saturn')).toBeCloseTo(FLY_ALL)
  expect(frame.grow('Jupiter')).toBeCloseTo(FLY_GROW)
  expect(FLY_GROW / FLY_ALL).toBeLessThan(1.4)
})

test('half way from Jupiter to Saturn the look is half way and both are half grown', () => {
  const frame = flyFrame({ from: 'Jupiter', to: 'Saturn', k: 0.5, trip: 2 }, point)

  expect(frame.look).toEqual({ x: -1, y: 3 })
  expect(frame.zoom).toBe(FLY_ZOOM)
  expect(frame.grow('Jupiter')).toBeCloseTo(FLY_ALL + (FLY_GROW - FLY_ALL) / 2)
  expect(frame.grow('Saturn')).toBeCloseTo(FLY_ALL + (FLY_GROW - FLY_ALL) / 2)
})

test('the flight eases in and out rather than moving at a steady speed', () => {
  const frame = flyFrame({ from: null, to: 'Jupiter', k: 0.25, trip: 1 }, point)

  expect(frame.look.x).toBeLessThan(1)
})



// NEXT FLIGHT

test('picking the planet already flown to changes nothing', () => {
  const here = { from: null, to: 'Jupiter', k: 1, trip: 1 }

  expect(nextFlight(here, 'Jupiter')).toBe(here)
})

test('a new pick starts a new trip from where the model is', () => {
  expect(nextFlight({ from: null, to: 'Jupiter', k: 1, trip: 1 }, 'Saturn')).toEqual({ from: 'Jupiter', to: 'Saturn', k: 0, trip: 2 })
  expect(nextFlight({ from: null, to: 'Jupiter', k: 0.2, trip: 1 }, 'Saturn')).toEqual({ from: null, to: 'Saturn', k: 0, trip: 2 })
})

test('flying home goes back to the whole system', () => {
  expect(nextFlight({ from: null, to: 'Saturn', k: 1, trip: 3 }, null)).toEqual({ from: 'Saturn', to: null, k: 0, trip: 4 })
})
