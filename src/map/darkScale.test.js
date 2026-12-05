import { expect, test } from 'vitest'
import { STEPS, advancedLine, homeSkyNote, skyFacts } from './darkScale.js'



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
  expect(homeSkyNote(null)).toBeNull()
  expect(advancedLine(null)).toBeNull()
})



// HOME SKY

test('a bright home sky says how many stars and how much Milky Way you’ll see', () => {
  expect(homeSkyNote(8)).toBe('You’ll see about 200 stars and no Milky Way.')
  expect(homeSkyNote(5)).toBe('You’ll see about 1,000 stars and only a faint Milky Way.')
  expect(homeSkyNote(9)).toBe('You’ll see fewer than 100 stars and no Milky Way.')
})

test('a dark home sky (4 or less) is celebrated', () => {
  expect(homeSkyNote(3)).toBe('Already dark! The Milky Way should be easy to see from home.')
})
