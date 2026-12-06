import { expect, test } from 'vitest'
import { SHELF } from './shelfList.js'

const PICKS = SHELF.flatMap(group => group.picks)



// SHELF LIST

test('the shelf has four groups of three picks, grouped by what you do', () => {
  expect(SHELF.map(group => group.title)).toEqual(['Play with space', 'Fly through space', 'Help real scientists', 'Read and watch'])
  for (const group of SHELF) expect(group.picks).toHaveLength(3)
})

test('every group has its own scene for the featured tile', () => {
  for (const group of SHELF) expect(typeof group.Scene).toBe('function')
})

test('every pick has a title, a reason, a tag and its own secure link', () => {
  for (const pick of PICKS) {
    expect(pick.title).toBeTruthy()
    expect(pick.line).toBeTruthy()
    expect(pick.tag).toBeTruthy()
    expect(pick.href).toMatch(/^https:\/\//)
  }

  expect(new Set(PICKS.map(pick => pick.href)).size).toBe(PICKS.length)
})

test('the reference sites the user named and the retired projects stay off the shelf', () => {
  const links = PICKS.map(pick => pick.href).join(' ')

  for (const left of ['stellarium', 'earthsky', 'skyandtelescope', 'sky.esa.int', 'planet-hunters-tess']) expect(links).not.toContain(left)
})
