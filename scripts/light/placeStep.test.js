import { expect, test } from 'vitest'
import { allowedOut } from './allowedOut.mjs'
import { round4, roundedPlace } from './placeStep.mjs'



// ROUNDED PLACE STEP

test('round4 rounds to 4 decimals', () => {
  expect(round4(12.34566)).toBe(12.3457)
  expect(round4(-0.00004)).toBe(-0)
})

test('roundedPlace asks for the step at exactly the rounded coordinates it returns', () => {
  const calls = []
  const stepAt = (lon, lat) => {
    calls.push([lon, lat])
    return 4
  }

  const result = roundedPlace(10.123456, 50.987654, stepAt)

  expect(calls).toEqual([[10.1235, 50.9877]])
  expect(result).toEqual({ longitude: 10.1235, latitude: 50.9877, step: 4 })
})



// ALLOWED OUT

const CWD = '/home/me/project'

test.each(['public/light', '/home/me/project/public/light', '.cache/x', '.cache/a/b', './.cache/tiles'])('allows %s', out => {
  expect(allowedOut(out, CWD)).toBe(true)
})

test.each(['.', '..', '.cache', '.cache/', 'public', 'public/light/..', '/home/me', '~', '/tmp/x', '', '/home/me/project', 'public/lights', '.cache/../src'])('refuses %s', out => {
  expect(allowedOut(out, CWD)).toBe(false)
})
