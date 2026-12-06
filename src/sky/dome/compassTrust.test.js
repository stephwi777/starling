import { test, expect } from 'vitest'
import { addSample, isSettling, isShaky, steadyBadge } from './compassTrust.js'

const still = (azs, alt = 20) => azs.reduce((list, az, i) => addSample(list, { t: i * 100, az, alt }), [])

test('a steady phone is not shaky', () => expect(isShaky(still([90, 91, 90, 92]), null)).toBe(false))
test('jumps while the phone is still are shaky', () => expect(isShaky(still([90, 104, 88, 101]), null)).toBe(true))
test('jumps across north count the short way', () => expect(isShaky(still([358, 2, 359, 1]), null)).toBe(false))
test('turning on purpose is not shaky', () => {
  const turning = [0, 1, 2, 3].reduce((list, i) => addSample(list, { t: i * 100, az: 90 + i * 15, alt: 20 + i * 4 }), [])
  expect(isShaky(turning, null)).toBe(false)
})
test('a poor iPhone accuracy is shaky', () => {
  expect(isShaky(still([90, 90]), 40)).toBe(true)
  expect(isShaky(still([90, 90]), -1)).toBe(true)
})
test('old samples drop out', () => expect(addSample(still([1, 2, 3]), { t: 5000, az: 4, alt: 20 })).toHaveLength(1))
test('the badge holds shaky for three seconds', () => {
  expect(steadyBadge(false, 4000, 3500).shaky).toBe(true)
  expect(steadyBadge(false, 4000, 4100).shaky).toBe(false)
})
test('a steady pan at one height is not shaky', () => {
  const pan = Array.from({ length: 15 }, (_, i) => i).reduce((list, i) => addSample(list, { t: i * 100, az: 90 + i * 2, alt: 30 }), [])
  expect(isShaky(pan, null)).toBe(false)
})
test('a small wobble near the top of the sky is not shaky', () => {
  const wobble = Array.from({ length: 15 }, (_, i) => i).reduce((list, i) => addSample(list, { t: i * 100, az: i % 2 ? 191.5 : 168.5, alt: i % 2 ? 87.3 : 86.7 }), [])
  expect(isShaky(wobble, null)).toBe(false)
})
test('back-and-forth jumps while still are shaky', () => {
  const jumps = Array.from({ length: 15 }, (_, i) => i).reduce((list, i) => addSample(list, { t: i * 100, az: 90 + [0, 7, 0, -7][i % 4], alt: 20 }), [])
  expect(isShaky(jumps, null)).toBe(true)
})
test('tiny sensor noise every frame while panning is not shaky', () => {
  const frames = Array.from({ length: 94 }, (_, i) => i).reduce((list, i) => addSample(list, { t: i * 16, az: 90 + i * 0.32 + (i % 2 ? 0.3 : -0.3), alt: 30 }), [])
  expect(isShaky(frames, null)).toBe(false)
})



// SETTLING

function gaps(values, every = 100) {
  return values.map((gap, i) => ({ t: i * every, az: gap, alt: 0 }))
}

test('a compass sliding steadily against the gyro is still settling', () => {
  expect(isSettling(gaps(Array.from({ length: 15 }, (_, i) => 40 - i * 0.4)))).toBe(true)
})

test('a compass that only jitters around one value has settled', () => {
  expect(isSettling(gaps([40, 41, 39.5, 40.5, 39, 40, 41, 40, 39.5, 40.5, 40, 39, 41, 40, 40]))).toBe(false)
})

test('settling slides across north the short way', () => {
  expect(isSettling(gaps(Array.from({ length: 15 }, (_, i) => (358 + i * 0.4) % 360)))).toBe(true)
  expect(isSettling(gaps([359, 1, 0, 359.5, 0.5, 359, 1, 0, 359.5, 0.5, 0, 359, 1, 0, 0]))).toBe(false)
})

test('too short a stretch is not called settling yet', () => {
  expect(isSettling(gaps([40, 38, 36]))).toBe(false)
})
