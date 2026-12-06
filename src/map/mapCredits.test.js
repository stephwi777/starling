import { expect, test } from 'vitest'
import { keepCreditsClosed } from './mapCredits.js'



// HELPERS

function fakeMap() {
  const shown = new Set(['maplibregl-compact', 'maplibregl-compact-show'])
  const clicks = []
  const handlers = {}
  const button = { addEventListener: (type, run) => clicks.push(run) }
  const box = {
    classList: { remove: name => shown.delete(name), add: name => shown.add(name) },
    querySelector: () => button,
  }

  return {
    shown,
    click: () => clicks.forEach(run => run()),
    fire: type => handlers[type]?.forEach(run => run()),
    getContainer: () => ({ querySelector: () => box }),
    on: (type, run) => (handlers[type] ??= []).push(run),
  }
}



// MAP CREDITS

test('the map credits start closed', () => {
  const map = fakeMap()

  keepCreditsClosed(map)

  expect(map.shown.has('maplibregl-compact-show')).toBe(false)
})

test('the credits close again when MapLibre reopens them as layers load', () => {
  const map = fakeMap()

  keepCreditsClosed(map)
  map.shown.add('maplibregl-compact-show')
  map.fire('sourcedata')

  expect(map.shown.has('maplibregl-compact-show')).toBe(false)
})

test('once the visitor taps the i, the credits stay as they chose', () => {
  const map = fakeMap()

  keepCreditsClosed(map)
  map.click()
  map.shown.add('maplibregl-compact-show')
  map.fire('sourcedata')

  expect(map.shown.has('maplibregl-compact-show')).toBe(true)
})
