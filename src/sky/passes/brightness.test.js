import { expect, test } from 'vitest'
import { brightWords, passMagnitude } from './brightness.js'



// MAGNITUDE

test('a station half lit at 1000 km shines at its standard brightness', () => {
  expect(passMagnitude(-1.8, 1000, 90)).toBeCloseTo(-1.8, 5)
})

test('twice as far is fainter by 5 times log 2', () => {
  expect(passMagnitude(-1.8, 2000, 90)).toBeCloseTo(-1.8 + 5 * Math.log10(2), 5)
})

test('more of it lit makes it brighter', () => {
  expect(passMagnitude(-1.8, 1000, 40)).toBeLessThan(-1.8)
})



// WORDS

test('brightness words follow the plan’s steps', () => {
  expect(brightWords(-2)).toEqual({ word: 'Brighter than any star', short: 'Very bright', size: 4 })
  expect(brightWords(-1.99)).toEqual({ word: 'As bright as the brightest stars', short: 'Bright', size: 3 })
  expect(brightWords(0).short).toBe('Bright')
  expect(brightWords(2)).toEqual({ word: 'Like a Big Dipper star', short: 'Easy to miss', size: 2 })
  expect(brightWords(2.01)).toEqual({ word: 'Faint, easy to miss', short: 'Faint', size: 1 })
})
