import { describe, expect, it } from 'vitest'
import samples from './samples.json'
import { photoContents } from './contents.js'
import { FAIL_WORDS, fieldWords, hours, listWords, summary } from './words.js'



// SUMMARY

function wordsFor(id) {
  const sample = samples.find((item) => item.id === id)
  const { wcs } = sample.answer
  const contents = photoContents({
    wcs,
    annotations: sample.answer.annotations,
    taken: new Date(sample.taken),
    observer: sample.observer,
    isBright: () => true,
  })

  return summary(contents, wcs)
}

describe('summary', () => {
  it('describes the Orion photo', () => {
    expect(wordsFor('orion')).toBe('Your photo shows a patch of sky about 65° wide, around Orion.')
  })

  it('describes the Jupiter photo', () => {
    expect(wordsFor('jupiter')).toBe('Your photo shows a patch of sky about 70° wide, around Sagittarius.')
  })

  it('describes the Pleiades photo', () => {
    expect(wordsFor('pleiades')).toBe('Your photo shows a patch of sky just 2.8° wide, about five full Moons across, around the Pleiades.')
  })
})



// SMALL WORDS

describe('small words', () => {
  it('lists names', () => {
    expect(listWords(['Orion', 'Taurus', 'Lepus'])).toBe('Orion, Taurus and Lepus')
    expect(listWords(['Orion', 'Taurus'])).toBe('Orion and Taurus')
  })

  it('writes a field of view', () => {
    expect(fieldWords(2.8)).toBe('168′')
    expect(fieldWords(65)).toBe('65°')
  })

  it('writes hours', () => {
    expect(hours(2.5)).toBe('2h 30m')
  })

  it('has a sentence for every failure', () => {
    for (const reason of ['nomatch', 'timeout', 'busy', 'offline', 'notphoto', 'nokey', 'big']) {
      expect(FAIL_WORDS[reason]).toBeTruthy()
    }
    expect(FAIL_WORDS.big).toBe(FAIL_WORDS.notphoto)
  })
})
