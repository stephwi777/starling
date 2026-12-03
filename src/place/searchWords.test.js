import { expect, test } from 'vitest'
import { foundMessage, searchFailed } from './searchWords.js'



// MESSAGES

test('found messages read plainly', () => {
  expect(foundMessage(0, 'zzz')).toBe('No places match ‘zzz’. Check the spelling or try a nearby town.')
  expect(foundMessage(1, 'x')).toBe('1 place found')
  expect(foundMessage(3, 'x')).toBe('3 places found')
})

test('a failed search says what to do', () => {
  expect(searchFailed).toBe('Search isn’t working right now. Check your connection and try again.')
})
