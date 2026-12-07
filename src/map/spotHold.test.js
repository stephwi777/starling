import { expect, test } from 'vitest'
import { CHECKING, spotOnShow } from './spotHold.js'



// HELPERS

const before = { spot: { id: 1 }, step: 8, clouds: 'Clear all night.' }
const checking = { spot: { id: 2 }, step: undefined, clouds: CHECKING }



// SHOWING

test('the first spot shows at once, even while it is still checking', () => {
  expect(spotOnShow({ latest: checking, held: null, waited: false })).toBe(checking)
})

test('moving to a new spot keeps the last facts until the new ones are in', () => {
  expect(spotOnShow({ latest: checking, held: before, waited: false })).toBe(before)
  expect(spotOnShow({ latest: { ...checking, step: 3 }, held: before, waited: false })).toBe(before)
  expect(spotOnShow({ latest: { ...checking, clouds: 'Cloudy all night.' }, held: before, waited: false })).toBe(before)
})

test('the new spot shows in one go once its light pollution and clouds are in, even if they failed', () => {
  const ready = { spot: { id: 2 }, step: 3, clouds: 'Cloudy all night.' }
  const failed = { spot: { id: 2 }, step: null, clouds: 'Couldn’t get clouds right now.' }

  expect(spotOnShow({ latest: ready, held: before, waited: false })).toBe(ready)
  expect(spotOnShow({ latest: failed, held: before, waited: false })).toBe(failed)
})

test('after the short wait, the new spot shows with whatever is still checking', () => {
  expect(spotOnShow({ latest: checking, held: before, waited: true })).toBe(checking)
})
