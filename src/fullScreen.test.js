import { expect, test } from 'vitest'
import { hasFooter, isFullScreen, isMapPage } from './fullScreen.js'



// FULL SCREEN

test('the Star dome fills the screen, with or without a trailing slash', () => {
  expect(isFullScreen('/tools/dome')).toBe(true)
  expect(isFullScreen('/tools/dome/')).toBe(true)
})

test('the phone sky view fills the screen too', () => {
  expect(isFullScreen('/tools/phone')).toBe(true)
  expect(isFullScreen('/tools/phone/')).toBe(true)
})

test('other pages keep the header and footer', () => {
  expect(isFullScreen('/tools')).toBe(false)
  expect(isFullScreen('/')).toBe(false)
  expect(isFullScreen('/tools/dome-extra')).toBe(false)
})



// MAP PAGE

test('the map page is /map, with or without a trailing slash, and nothing else', () => {
  expect(isMapPage('/map')).toBe(true)
  expect(isMapPage('/map/')).toBe(true)
  expect(isMapPage('/mapping')).toBe(false)
  expect(isMapPage('/tools/map')).toBe(false)
})



// FOOTER

test('the map page has no footer, so a stray swipe never scrolls the page away from the map', () => {
  expect(hasFooter('/map')).toBe(false)
  expect(hasFooter('/map/')).toBe(false)
  expect(hasFooter('/tools/dome')).toBe(false)
  expect(hasFooter('/tonight')).toBe(true)
  expect(hasFooter('/tools/map')).toBe(true)
})

