import { expect, test } from 'vitest'
import { markerSides, touchingRings } from './markerSides.js'



// MARKER SIDES

test('labels sit to the right when there’s room', () => {
  expect(markerSides([{ region: 4584, left: 0.3, top: 0.5 }], 300)).toEqual({ 4584: 'right' })
})

test('a label that would cover another marker flips to the left', () => {
  const sides = markerSides([
    { region: 4585, left: 0.62, top: 0.48 },
    { region: 4583, left: 0.5, top: 0.5 },
  ], 300)

  expect(sides).toEqual({ 4585: 'right', 4583: 'left' })
})

test('labels that would run off the right side flip to the left', () => {
  expect(markerSides([{ region: 4585, left: 0.9, top: 0.5 }], 300)).toEqual({ 4585: 'left' })
})

test('a label may run a little past the picture’s edge into its padding', () => {
  const sides = markerSides([
    { region: 4585, left: 0.85, top: 0.43 },
    { region: 4583, left: 0.65, top: 0.46 },
  ], 298)

  expect(sides).toEqual({ 4585: 'right', 4583: 'left' })
})

test('with more room around the picture, an edge label stays right instead of covering a neighbor', () => {
  const items = [
    { region: 4583, left: 0.63, top: 0.45 },
    { region: 4585, left: 0.93, top: 0.42 },
  ]

  expect(markerSides(items, 400, 48)).toEqual({ 4583: 'right', 4585: 'right' })
})

test('when neither side has room, the label goes under its ring', () => {
  const items = [
    { region: 4583, left: 0.62, top: 0.47 },
    { region: 4585, left: 0.93, top: 0.44 },
  ]

  expect(markerSides(items, 343, 16)).toEqual({ 4583: 'right', 4585: 'below' })
})



// TOUCHING RINGS

test('rings far apart are not touching', () => {
  expect(touchingRings([
    { region: 4584, left: 0.3, top: 0.5 },
    { region: 4585, left: 0.7, top: 0.5 },
  ], 300)).toEqual(new Set())
})

test('two rings that touch are both marked, and a third far away is not', () => {
  expect(touchingRings([
    { region: 4584, left: 0.9, top: 0.5 },
    { region: 4589, left: 0.88, top: 0.55 },
    { region: 4590, left: 0.3, top: 0.3 },
  ], 300)).toEqual(new Set([4584, 4589]))
})
