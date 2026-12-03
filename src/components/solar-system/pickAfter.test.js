import { expect, test } from 'vitest'
import pickAfter from './pickAfter.js'



// PICK

test('switching Real distances off while Pluto is picked picks Neptune', () => {
  expect(pickAfter('Pluto', false)).toBe('Neptune')
  expect(pickAfter('Pluto', true)).toBe('Pluto')
  expect(pickAfter('Mars', false)).toBe('Mars')
})
