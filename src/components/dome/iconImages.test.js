import { expect, test } from 'vitest'
import { iconKey, iconSize, inlineTokens } from './iconImages.js'



// TOKENS

test('inlineTokens swaps a token for its value', () => {
  expect(inlineTokens('<circle fill="var(--teal)"/>', { '--teal': '#55bcab' })).toBe('<circle fill="#55bcab"/>')
})

test('inlineTokens swaps every token and uses a fallback when a token is missing', () => {
  const markup = '<g fill="var(--frost)" stroke="var(--snow)"><path fill="var(--none, #123456)"/></g>'

  expect(inlineTokens(markup, { '--frost': '#eef0fb', '--snow': '#b9ade4' })).toBe('<g fill="#eef0fb" stroke="#b9ade4"><path fill="#123456"/></g>')
})



// CACHE KEYS

test('the Moon key changes in 10° steps', () => {
  const moon = { kind: 'moon', name: 'Moon' }

  expect(iconKey(moon, 92)).toBe(iconKey(moon, 88))
  expect(iconKey(moon, 92)).not.toBe(iconKey(moon, 102))
})

test('different planets and different objects of the same type get different keys', () => {
  expect(iconKey({ kind: 'planet', name: 'Mars' })).not.toBe(iconKey({ kind: 'planet', name: 'Venus' }))
  expect(iconKey({ kind: 'globular', type: null, id: 'M13' })).not.toBe(iconKey({ kind: 'globular', type: null, id: 'M92' }))
})



// SIZE

test('a small body is drawn 8 pixels out from its center', () => {
  expect(iconSize({ kind: 'planet', name: 'Saturn' }, 0.4)).toBe(8)
})

test('a large Moon is drawn so its disc matches its true size', () => {
  expect(iconSize({ kind: 'moon', name: 'Moon' }, 100)).toBeCloseTo(130, 9)
})
