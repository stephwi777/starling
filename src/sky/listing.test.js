import { expect, test } from 'vitest'
import { sortEasiest } from './listing.js'



// HELPERS

function object(name, extra = {}) {
  return { name, gear: 1, mag: 1, visible: true, bestIndex: 0, track: [{ alt: 30 }, { alt: -5 }], ...extra }
}



// TESTS

test('easiest first puts naked-eye and bright objects first', () => {
  const sorted = sortEasiest([object('Faint', { mag: 5 }), object('Scope', { gear: 3, mag: -2 }), object('Bright', { mag: -1 })])
  expect(sorted.map(item => item.name)).toEqual(['Bright', 'Faint', 'Scope'])
})
