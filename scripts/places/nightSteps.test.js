import { expect, test } from 'vitest'
import { recent } from './nightSteps.mjs'



// TILE MEMORY

test('only the most recently used tiles stay in memory', () => {
  const made = []
  const keep = recent(2, key => {
    made.push(key)
    return key.toUpperCase()
  })

  expect(keep('a')).toBe('A')
  keep('b')
  keep('a')
  keep('c')
  keep('a')
  keep('b')

  expect(made).toEqual(['a', 'b', 'c', 'b'])
})
