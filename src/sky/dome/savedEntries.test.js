import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { prepareSky, skyAt } from './skyAt.js'
import { searchEntries } from './search.js'
import { savedEntries } from './savedEntries.js'



// HELPERS

const time = new Date('2026-11-27T03:40Z')
const prepared = prepareSky(time)
const sky = skyAt(time, SAMPLE_PLACE, prepared)
const entries = searchEntries(sky, prepared)
const faintIndex = prepared.stars.hip.findIndex(hip => !prepared.stars.named.has(hip))
const faintId = `HIP ${prepared.stars.hip[faintIndex]}`



// SAVED ENTRIES

test('named items come straight from the search entries', () => {
  const saturn = entries.find(entry => entry.name === 'Saturn')

  expect(savedEntries([saturn.item.id], entries, prepared)).toEqual([saturn])
})

test('a saved faint star is found again by its HIP number', () => {
  const [entry] = savedEntries([faintId], entries, prepared)

  expect(entry.item.kind).toBe('faint')
  expect(entry.item.id).toBe(faintId)
  expect(entry.name).toBe(faintId)
  expect(entry.line).toMatch(/^Faint star, magnitude \d+\.\d$/)
})

test('ids that can’t be found are skipped, and the order is kept', () => {
  const saturn = entries.find(entry => entry.name === 'Saturn')
  const found = savedEntries([faintId, 'Nothing here', 'HIP 999999999', saturn.item.id], entries, prepared)

  expect(found.map(entry => entry.item.id)).toEqual([faintId, saturn.item.id])
})
