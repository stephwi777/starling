import { expect, test } from 'vitest'
import { labelSides, nearestDot } from './labelSides.js'



// HELPERS

const item = (id, left, top, important = true) => ({ id, name: 'Ptolemaeus', left, top, important })



// SIDES

test('a lone name sits to the right of its dot', () => {
  expect(labelSides([item('a', 0.5, 0.5)], 400, false)).toEqual({ a: 'right' })
})

test('a name that would cover another flips to the left', () => {
  expect(labelSides([item('a', 0.5, 0.5), item('b', 0.5, 0.52)], 400, false)).toEqual({ a: 'right', b: 'left' })
})

test('a name with no room on either side is hidden, unless chosen', () => {
  const crowded = [item('a', 0.5, 0.5), item('b', 0.3, 0.5), item('c', 0.42, 0.51)]

  expect(labelSides(crowded, 400, false).c).toBeNull()
})

test('names for unpicked features only show with “Show all names”', () => {
  expect(labelSides([item('a', 0.5, 0.5, false)], 400, false)).toEqual({ a: null })
  expect(labelSides([item('a', 0.5, 0.5, false)], 400, true)).toEqual({ a: 'right' })
})



// TAPS

test('a tap picks the dot nearest the finger', () => {
  const dots = [{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 120, y: 100 }]

  expect(nearestDot(dots, 114, 102, 'a')).toBe('b')
  expect(nearestDot(dots, 104, 98, 'b')).toBe('a')
})

test('a tap far from every dot keeps the button that was pressed', () => {
  expect(nearestDot([{ id: 'a', x: 100, y: 100 }], 200, 200, 'a')).toBe('a')
})
