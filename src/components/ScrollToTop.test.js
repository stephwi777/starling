import { expect, test } from 'vitest'
import { notePath, previousPath, scrollTarget } from './ScrollToTop.jsx'



// TESTS

const saved = new Map([['abc', 1240]])

test('a new page starts at the top', () => {
  expect(scrollTarget('PUSH', 'abc', saved)).toBe(0)
  expect(scrollTarget('REPLACE', 'abc', saved)).toBe(0)
})

test('going back returns to where you were on that page', () => {
  expect(scrollTarget('POP', 'abc', saved)).toBe(1240)
})

test('going back to a page with no saved place starts at the top', () => {
  expect(scrollTarget('POP', 'xyz', saved)).toBe(0)
})

test('the page before this one is remembered', () => {
  notePath('/tools')
  notePath('/tools/sun')

  expect(previousPath()).toBe('/tools')
})
