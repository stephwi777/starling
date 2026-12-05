import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import samples from './samples.json'



// SAMPLES

describe('sample photos', () => {
  const byId = (id) => samples.find((sample) => sample.id === id)

  it('lists the three photos in order', () => {
    expect(samples.map((sample) => sample.id)).toEqual(['orion', 'jupiter', 'pleiades'])
  })

  it('stores the size of each photo', () => {
    expect(samples.map((sample) => sample.answer.wcs.width)).toEqual([2000, 2000, 2000])
    expect(samples.map((sample) => sample.answer.wcs.height)).toEqual([1261, 1333, 1362])
  })

  it('stores when each photo was taken in UTC', () => {
    expect(byId('jupiter').taken).toBe('2020-07-21T04:54:13.000Z')
    expect(byId('orion').taken).toBe('2022-03-19T05:14:00.000Z')
    expect(byId('pleiades').taken).toBe('2019-10-01T01:52:00.000Z')
  })

  it('keeps every annotation inside its frame', () => {
    for (const { answer } of samples) {
      for (const item of answer.annotations) {
        expect(item.x).toBeGreaterThanOrEqual(0)
        expect(item.x).toBeLessThan(answer.wcs.width)
        expect(item.y).toBeGreaterThanOrEqual(0)
        expect(item.y).toBeLessThan(answer.wcs.height)
      }
    }
  })

  it('credits each photo on the Credits page', () => {
    const credits = readFileSync(new URL('../../pages/Credits.jsx', import.meta.url), 'utf8')

    for (const { credit } of samples) expect(credits).toContain(`href: '${credit.page}'`)
  })

  it('stores the Pleiades scale', () => {
    expect(Math.abs(byId('pleiades').answer.calibration.pixscale - 4.953)).toBeLessThan(0.01)
  })
})
