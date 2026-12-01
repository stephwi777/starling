import { expect, test } from 'vitest'
import { addRecent, chosenSetup, loadDome, saveDome, toggleFavorite } from './domeStorage.js'
import { telescope } from './gear.js'



// FAKE STORAGE

function fakeStorage() {
  const items = new Map()

  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
  }
}

function throwingStorage() {
  return {
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
  }
}

const EMPTY = { favorites: [], recents: [], setups: [], gearId: null }



// TESTS

test('saved things load back exactly', () => {
  const storage = fakeStorage()
  const state = { favorites: ['moon'], recents: ['saturn', 'moon'], setups: [telescope({ focal: 1200, eyepiece: 25 })], gearId: 't-1200-25-52' }
  saveDome(state, storage)
  expect(JSON.parse(storage.getItem('starling.dome'))).toEqual({ version: 1, ...state })
  expect(loadDome(storage)).toEqual(state)
})

test('nothing saved gives the empty state', () => {
  expect(loadDome(fakeStorage())).toEqual(EMPTY)
})

test('blocked, broken or old storage gives the empty state', () => {
  expect(loadDome(throwingStorage())).toEqual(EMPTY)

  const broken = fakeStorage()
  broken.setItem('starling.dome', '{bad')
  expect(loadDome(broken)).toEqual(EMPTY)

  const old = fakeStorage()
  old.setItem('starling.dome', JSON.stringify({ version: 0 }))
  expect(loadDome(old)).toEqual(EMPTY)
})

test('wrong shapes fall back piece by piece', () => {
  const storage = fakeStorage()
  storage.setItem('starling.dome', JSON.stringify({ version: 1, favorites: 'moon', recents: ['a', 3], setups: [{ id: 'x' }], gearId: 7 }))
  expect(loadDome(storage)).toEqual(EMPTY)
})

test('saving into blocked storage never throws', () => {
  expect(() => saveDome(EMPTY, throwingStorage())).not.toThrow()
})

test('recents keep the 8 newest and move a repeat to the front', () => {
  let state = EMPTY

  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']) {
    state = addRecent(state, id)
  }

  expect(state.recents).toEqual(['i', 'h', 'g', 'f', 'e', 'd', 'c', 'b'])
  expect(addRecent(state, 'd').recents).toEqual(['d', 'i', 'h', 'g', 'f', 'e', 'c', 'b'])
  expect(state.recents).toHaveLength(8)
})

test('favorites toggle on and off', () => {
  const on = toggleFavorite(EMPTY, 'moon')
  expect(on.favorites).toEqual(['moon'])
  expect(toggleFavorite(on, 'moon').favorites).toEqual([])
})

test('the chosen setup comes from the presets, then the saved setups', () => {
  const scope = telescope({ focal: 1200, eyepiece: 25 })
  expect(chosenSetup(EMPTY)).toBe(null)
  expect(chosenSetup({ ...EMPTY, gearId: 'b1050' }).name).toBe('Binoculars 10×50')
  expect(chosenSetup({ ...EMPTY, setups: [scope], gearId: scope.id })).toEqual(scope)
  expect(chosenSetup({ ...EMPTY, gearId: 'gone' })).toBe(null)
})
