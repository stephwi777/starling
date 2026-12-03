import { expect, test } from 'vitest'
import { STEPS, advancedLine, homeSkyLine, skyFacts } from './darkScale.js'



// TABLE

test('the scale has 9 steps from Darkest to Very bright, with the spec’s words', () => {
  expect(STEPS.map(s => s.word)).toEqual(['Darkest', 'Very dark', 'Dark', 'Fairly dark', 'In between', 'Suburban', 'Bright', 'City', 'Very bright'])
  expect(STEPS.map(s => s.milkyWay)).toEqual(['Stunning', 'Stunning', 'Easy to see', 'Easy to see', 'Faint', 'Very faint', 'Not visible', 'Not visible', 'Not visible'])
  expect(STEPS.map(s => s.stars)).toEqual(['Over 5,000', 'About 4,000', 'About 2,500', 'About 1,500', 'About 1,000', 'About 600', 'About 400', 'About 200', 'Under 100'])
  expect(skyFacts(7).range).toBe('18.38–18.94')
  expect(skyFacts(1).range).toBe('21.99 and darker')
  expect(skyFacts(9).range).toBe('brighter than 17.80')
})

test('missing or out-of-range steps have no facts, never a made-up step', () => {
  expect(skyFacts(null)).toBeNull()
  expect(skyFacts(0)).toBeNull()
  expect(skyFacts(10)).toBeNull()
  expect(homeSkyLine('St. Louis', null)).toBeNull()
  expect(advancedLine(null)).toBeNull()
})



// HOME SKY

test('a bright home sky says how bright, how many stars and the Milky Way', () => {
  expect(homeSkyLine('St. Louis', 8)).toBe('Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.')
  expect(homeSkyLine('Lyon', 5)).toBe('Your sky in Lyon is somewhat bright (5 of 9), so you’ll see about 1,000 stars and only a faint Milky Way.')
  expect(homeSkyLine('Tokyo', 9)).toBe('Your sky in Tokyo is very bright (9 of 9), so you’ll see fewer than 100 stars and no Milky Way.')
})

test('a dark home sky (4 or less) is celebrated', () => {
  expect(homeSkyLine('Marfa', 3)).toBe('Your sky is already dark (3 of 9)! The Milky Way should be easy to see from home.')
})



// ADVANCED

test('Advanced mode gets the brightness range and about-Bortle number', () => {
  expect(advancedLine(7)).toBe('18.38–18.94 mag/arcsec² · about Bortle 7')
})
