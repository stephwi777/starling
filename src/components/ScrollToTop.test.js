import { expect, test } from 'vitest'
import { focusHeading, notePath, previousPath, scrollTarget } from './ScrollToTop.jsx'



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

test('after moving to a new page, focus goes to its title without scrolling', () => {
  const calls = []
  const heading = {
    attributes: {},
    hasAttribute: name => name in heading.attributes,
    setAttribute: (name, value) => { heading.attributes[name] = value },
    focus: options => calls.push(options),
  }

  expect(focusHeading({ querySelector: () => heading })).toBe(true)
  expect(heading.attributes.tabindex).toBe('-1')
  expect(calls).toEqual([{ preventScroll: true }])
})

test('focus waits when the new page has not drawn its title yet', () => {
  expect(focusHeading({ querySelector: () => null })).toBe(false)
})
