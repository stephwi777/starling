import { expect, test } from 'vitest'
import { isFullScreen } from './fullScreen.js'



// FULL SCREEN

test('the Star dome fills the screen, with or without a trailing slash', () => {
  expect(isFullScreen('/tools/dome')).toBe(true)
  expect(isFullScreen('/tools/dome/')).toBe(true)
})

test('other pages keep the header and footer', () => {
  expect(isFullScreen('/tools')).toBe(false)
  expect(isFullScreen('/')).toBe(false)
  expect(isFullScreen('/tools/dome-extra')).toBe(false)
})
