import { expect, test } from 'vitest'
import { GEAR_PRESETS, gearLine, telescope } from './gear.js'



// TESTS

test('the presets are three binoculars', () => {
  expect(GEAR_PRESETS.map(setup => setup.id)).toEqual(['b735', 'b1050', 'b1570'])
  expect(GEAR_PRESETS[1]).toEqual({ id: 'b1050', name: 'Binoculars 10×50', kind: 'binoculars', power: 10, field: 6.5 })
})

test('a telescope works out its power and field', () => {
  const setup = telescope({ focal: 1200, eyepiece: 25 })
  expect(setup.id).toBe('t-1200-25-52')
  expect(setup.name).toBe('Telescope 1200mm + 25mm')
  expect(setup.kind).toBe('telescope')
  expect(setup.power).toBe(48)
  expect(setup.field).toBeCloseTo(1.0833, 3)
})

test('a different eyepiece field changes the id and the field', () => {
  const setup = telescope({ focal: 1000, eyepiece: 10, apparent: 68 })
  expect(setup.id).toBe('t-1000-10-68')
  expect(setup.field).toBeCloseTo(0.68, 3)
})

test('the gear line says the power, the field and Moon-widths', () => {
  expect(gearLine(telescope({ focal: 1200, eyepiece: 25 }))).toBe('48× · shows about 1.1° of sky, 2 Moon-widths')
  expect(gearLine(GEAR_PRESETS[1])).toBe('10× · shows about 6.5° of sky, 13 Moon-widths')
})

test('the gear line always shows at least one Moon-width', () => {
  expect(gearLine({ id: 'x', name: 'x', kind: 'telescope', power: 200, field: 0.26 })).toBe('200× · shows about 0.3° of sky, 1 Moon-width')
})
