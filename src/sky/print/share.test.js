import { expect, test } from 'vitest'
import { readChoices, writeChoices } from './share.js'



// HELPERS

const PLAIN = readChoices('')



// READING

test('a plain link opens the star wheel with the usual settings', () => {
  expect(PLAIN).toEqual({ chart: 'wheel', disk: 'constellations', gear: 'binoculars', mirror: false, large: false, object: null, skyDate: null, skyHour: 21 })
})

test('a shared finder chart link opens the same object, circles and mirror setting', () => {
  expect(readChoices('?chart=finder&object=M42&gear=telrad&mirror=1&large=1')).toMatchObject({ chart: 'finder', object: 'M42', gear: 'telrad', mirror: true, large: true })
})

test('a shared Tonight’s sky link opens the same night and time', () => {
  expect(readChoices('?chart=sky&date=2026-12-25&hour=2')).toMatchObject({ chart: 'sky', skyDate: '2026-12-25', skyHour: 2 })
})

test('a broken link falls back to the usual settings instead of breaking the page', () => {
  expect(readChoices('?chart=poster&disk=glitter&gear=laser&date=next-friday&hour=13')).toEqual(PLAIN)
})



// WRITING

test('the usual settings keep the link short', () => {
  expect(writeChoices(PLAIN)).toBe('?')
})

test('every choice you make is written into the link', () => {
  const search = writeChoices({ ...PLAIN, chart: 'finder', object: 'Andromeda Galaxy', gear: 'eyes', mirror: true, large: true })

  expect(search).toBe('?chart=finder&object=Andromeda+Galaxy&gear=eyes&mirror=1&large=1')
  expect(readChoices(search)).toMatchObject({ chart: 'finder', object: 'Andromeda Galaxy', gear: 'eyes', mirror: true, large: true })
})

test('tonight is left out of the link, so the chart moves on to the next night when the page stays open', () => {
  expect(writeChoices({ ...PLAIN, chart: 'sky', skyDate: '2026-12-07', skyHour: 22 }, '2026-12-07')).toBe('?chart=sky&hour=22')
  expect(writeChoices({ ...PLAIN, chart: 'sky', skyDate: '2026-12-25' }, '2026-12-07')).toBe('?chart=sky&date=2026-12-25')
})

test('the wheel’s disk choice is kept', () => {
  expect(readChoices(writeChoices({ ...PLAIN, disk: 'blank' })).disk).toBe('blank')
})
