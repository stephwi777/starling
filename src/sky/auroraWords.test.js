import { expect, test } from 'vitest'
import { answerDetail, cloudWord, judge, kpWord, LEVELS, STEP_NAMES, strengthWord } from './auroraWords.js'



// ANSWER

test('the answer rules', () => {
  expect(judge(55, 50, -20, 10)).toEqual({ level: 2, reason: null })
  expect(judge(51, 50, -20, 10)).toEqual({ level: 1, reason: null })
  expect(judge(39.1, 50.8, -20, 10)).toEqual({ level: 0, reason: 'far', km: 1300 })
  expect(judge(55, 50, -6, 10).reason).toBe('light')
  expect(judge(55, 50, -20, 80).reason).toBe('clouds')
  expect(judge(55, 50, -20, 50)).toEqual({ level: 1, reason: 'gaps' })
  expect(judge(55, 50, -20, null).level).toBe(2)
  expect(judge(-55, 50, -20, 10).level).toBe(2)
})

test('answer copy, both hemispheres', () => {
  expect(answerDetail('eyes', { level: 0, reason: 'far', km: 1300 }, 1, 10)).toBe('The aurora would need to reach about 1,300 km farther south.')
  expect(answerDetail('eyes', { level: 0, reason: 'far', km: 400 }, -1, 10)).toBe('The aurora would need to reach about 400 km farther north.')
  expect(answerDetail('eyes', { level: 0, reason: 'light' }, 1, 10)).toBe('It isn’t dark enough here yet.')
  expect(answerDetail('eyes', { level: 0, reason: 'clouds' }, 1, 90)).toBe('Clouds are likely in the way (90% cover).')
  expect(answerDetail('eyes', { level: 1, reason: 'gaps' }, 1, 50)).toBe('Look north through gaps in the clouds.')
  expect(answerDetail('eyes', { level: 2, reason: null }, 1, 10)).toBe('Look north. It could reach high into the sky!')
  expect(answerDetail('eyes', { level: 1, reason: null }, -1, 10)).toBe('Low in the southern sky, away from city lights.')
  expect(answerDetail('camera', { level: 2, reason: null }, 1, 10)).toBe('Your phone should catch it easily, facing north.')
  expect(answerDetail('camera', { level: 1, reason: null }, 1, 10)).toBe('Try a 3–5 second photo facing north, held very still.')
})



// WORDS

test('words', () => {
  expect(LEVELS).toEqual(['Unlikely', 'Possible', 'Likely'])
  expect(STEP_NAMES).toEqual(['Faint', 'Fair', 'Bright', 'Strong', 'Very strong'])
  expect([2.67, 3, 5, 6, 7, 8, 9].map(kpWord)).toEqual(['Quiet', 'Active', 'Minor storm', 'Moderate storm', 'Strong storm', 'Severe storm', 'Extreme storm'])
  expect([2.9, 3, 14, 40].map(strengthWord)).toEqual(['None', 'Faint', 'Fair', 'Very strong'])
  expect([null, 10, 50, 70, 90].map(cloudWord)).toEqual(['Clouds unknown', 'Clear', 'Partly cloudy', 'Mostly cloudy', 'Cloudy'])
})
