import { expect, test } from 'vitest'
import { distance, inUnits, unitText, usesMiles } from './units.js'



// RULE

test('miles in the US and UK, kilometers everywhere else', () => {
  expect(['US', 'GB'].every(usesMiles)).toBe(true)
  expect(['FR', 'DE', 'CA', 'AU', 'LR', 'MM'].some(usesMiles)).toBe(false)
  expect(usesMiles(undefined)).toBe(false)
})

test('a length comes back in the visitor’s units', () => {
  expect(inUnits(100, 'FR')).toEqual({ value: 100, unit: 'km' })
  expect(inUnits(160.9344, 'US')).toEqual({ value: 100, unit: 'mi' })
})



// WORDS

test('distances use mi to match km, rounded to a step when asked', () => {
  expect(distance(384400, 'US')).toBe('238,855\u00a0mi')
  expect(distance(384400, 'FR')).toBe('384,400\u00a0km')
  expect(distance(820, 'GB', 50)).toBe('500\u00a0mi')
  expect(distance(820, 'DE', 50)).toBe('800\u00a0km')
})

test('written sentences swap their km for mi in the US and UK, rounded gently', () => {
  const line = 'Usually about 7 people live aboard, {420 km} up, moving {8 km} every second.'

  expect(unitText(line, 'US')).toBe('Usually about 7 people live aboard, 260\u00a0mi up, moving 5\u00a0mi every second.')
  expect(unitText(line, 'FR')).toBe('Usually about 7 people live aboard, 420\u00a0km up, moving 8\u00a0km every second.')
  expect(unitText('Peaks rise {5 km} high', 'GB')).toBe('Peaks rise 3\u00a0mi high')
})
