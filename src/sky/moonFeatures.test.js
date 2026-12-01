import { expect, test } from 'vitest'
import { FEATURES, GROUPS, SEA_NAMED } from './moonFeatures.js'



// SHAPE

test('every feature has a unique id', () => {
  const ids = FEATURES.map(feature => feature.id)

  expect(new Set(ids).size).toBe(ids.length)
})

test('every feature sits on the Moon’s grid', () => {
  for (const feature of FEATURES) {
    expect(feature.lat, feature.id).toBeGreaterThanOrEqual(-90)
    expect(feature.lat, feature.id).toBeLessThanOrEqual(90)
    expect(feature.lon, feature.id).toBeGreaterThanOrEqual(-180)
    expect(feature.lon, feature.id).toBeLessThanOrEqual(180)
  }
})

test('every feature has gear, best light and both card lines', () => {
  for (const feature of FEATURES) {
    expect([1, 2, 3], feature.id).toContain(feature.gear)
    expect(['low', 'high', 'any'], feature.id).toContain(feature.light)
    expect(feature.look?.length, feature.id).toBeGreaterThan(0)
    expect((feature.named ?? (feature.type === 'sea' ? SEA_NAMED : '')).length, feature.id).toBeGreaterThan(0)
  }
})



// GROUPS

test('every feature belongs to one of the four groups', () => {
  const types = GROUPS.map(group => group.type)
  const counted = GROUPS.reduce((total, group) => total + FEATURES.filter(feature => feature.type === group.type).length, 0)

  expect(types).toEqual(['sea', 'crater', 'mountain', 'landing'])
  expect(counted).toBe(FEATURES.length)
})
