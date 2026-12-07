import { expect, test } from 'vitest'
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './settingsStorage.js'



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



// TESTS

test('saved settings load back exactly', () => {
  const storage = fakeStorage()
  const settings = { mode: 'advanced', gear: 2, light: 'red', still: true }
  saveSettings(settings, storage)
  expect(JSON.parse(storage.getItem('starling.settings'))).toEqual({ version: 1, settings })
  expect(loadSettings(storage)).toEqual(settings)
})

test('nothing saved gives the defaults', () => {
  expect(loadSettings(fakeStorage())).toEqual({ mode: 'hobbyist', gear: 3, light: 'normal', still: false })
  expect(DEFAULT_SETTINGS).toEqual({ mode: 'hobbyist', gear: 3, light: 'normal', still: false })
})

test('settings saved before Pause animations moved in still load, keeping the old paused choice', () => {
  const storage = fakeStorage()
  storage.setItem('starling.settings', JSON.stringify({ version: 1, settings: { mode: 'advanced', gear: 2, light: 'red' } }))
  expect(loadSettings(storage)).toEqual({ mode: 'advanced', gear: 2, light: 'red', still: false })

  storage.setItem('starling-still', 'yes')
  expect(loadSettings(storage)).toEqual({ mode: 'advanced', gear: 2, light: 'red', still: true })
})

test('an old paused choice counts even with no settings saved', () => {
  const storage = fakeStorage()
  storage.setItem('starling-still', 'yes')
  expect(loadSettings(storage).still).toBe(true)
})

test('a saved still choice wins over the old paused choice', () => {
  const storage = fakeStorage()
  storage.setItem('starling-still', 'yes')
  saveSettings({ ...DEFAULT_SETTINGS, still: false }, storage)
  expect(loadSettings(storage).still).toBe(false)
})

test('broken JSON gives the defaults', () => {
  const storage = fakeStorage()
  storage.setItem('starling.settings', '{oops')
  expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS)
})

test('a different version gives the defaults', () => {
  const storage = fakeStorage()
  storage.setItem('starling.settings', JSON.stringify({ version: 2, settings: { mode: 'advanced', gear: 1, light: 'red' } }))
  expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS)
})

test('unknown values give the defaults', () => {
  const storage = fakeStorage()

  for (const settings of [
    { mode: 'expert', gear: 2, light: 'normal' },
    { mode: 'advanced', gear: 4, light: 'normal' },
    { mode: 'advanced', gear: '2', light: 'normal' },
    { mode: 'advanced', gear: 2, light: 'green' },
    { mode: 'advanced', gear: 2, light: 'normal', still: 'yes' },
  ]) {
    storage.setItem('starling.settings', JSON.stringify({ version: 1, settings }))
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS)
  }
})

test('blocked storage never throws', () => {
  expect(loadSettings(throwingStorage())).toEqual(DEFAULT_SETTINGS)
  expect(() => saveSettings(DEFAULT_SETTINGS, throwingStorage())).not.toThrow()
})
