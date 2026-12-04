import { expect, test } from 'vitest'
import { PIN_PATH } from '../ui/pinPath.js'
import { spotPinMarkup } from './spotMarker.js'



// SPOT PIN

test('the spot pin is the header’s location pin', () => {
  expect(spotPinMarkup()).toContain(`<path d="${PIN_PATH}"`)
  expect(spotPinMarkup()).toContain('aria-hidden="true"')
})
