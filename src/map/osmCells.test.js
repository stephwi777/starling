import { expect, test } from 'vitest'
import { cellOfId, cellsInView, cellsNear, makeCellLoader } from './osmCells.js'



// SQUARES

test('a view asks for every square it touches, across the 180° line too', () => {
  expect(cellsInView({ west: -96, south: 34, east: -89, north: 41 })).toEqual(['30n100w', '30n95w', '30n90w', '35n100w', '35n95w', '35n90w', '40n100w', '40n95w', '40n90w'])
  expect(cellsInView({ west: 178, south: -20, east: 182, north: -16 })).toEqual(['20s175e', '20s180w'])
})

test('a whole-world view asks for each square once', () => {
  const all = cellsInView({ west: -400, south: -85, east: 400, north: 85 })

  expect(new Set(all).size).toBe(all.length)
  expect(all).toHaveLength(72 * 35)
})

test('home asks for the squares within reach of the list', () => {
  expect(cellsNear({ latitude: 38.63, longitude: -90.2 }, 483)).toContain('35n95w')
  expect(cellsNear({ latitude: 38.63, longitude: -90.2 }, 483)).not.toContain('50n95w')
})

test('a park id says which square it lives in', () => {
  expect(cellOfId('hawn-state-park-35n95w-w33166421')).toBe('35n95w')
  expect(cellOfId('broemmelsiek-viewing-area-35n95w-hand')).toBe('35n95w')
  expect(cellOfId('stacy-park-urban-night-sky-place')).toBeNull()
})



// LOADING

test('only squares that exist are fetched, each once, and a failed one gives no places', async () => {
  const asked = []
  const fetcher = async url => {
    asked.push(url)
    if (url.endsWith('cells.json')) return { ok: true, json: async () => ['35n95w', '30n95w'] }
    if (url.endsWith('30n95w.json')) return { ok: false }
    return { ok: true, json: async () => ({ cell: '35n95w', places: [{ id: 'p', name: 'Hawn State Park', kind: 'state-park' }] }) }
  }
  const cells = makeCellLoader({ fetcher, base: '/x/' })

  expect((await cells.load(['35n95w', '30n95w', '0n0e'])).map(place => place.kindName)).toEqual(['State park'])
  await cells.load(['35n95w'])
  expect(asked).toEqual(['/x/cells.json', '/x/35n95w.json', '/x/30n95w.json'])
})

test('a failed square is asked again next time, and offline gives no places instead of waiting', async () => {
  let tries = 0
  const fetcher = async url => {
    if (url.endsWith('cells.json')) return { ok: true, json: async () => ['35n95w'] }
    tries++
    throw new TypeError('offline')
  }
  const cells = makeCellLoader({ fetcher, base: '/x/' })

  expect(await cells.load(['35n95w'])).toEqual([])
  expect(await cells.load(['35n95w'])).toEqual([])
  expect(tries).toBe(2)
})

test('without the list of squares, nothing is fetched and nothing breaks', async () => {
  const cells = makeCellLoader({ fetcher: async () => ({ ok: false }), base: '/x/' })

  expect(await cells.load(['35n95w'])).toEqual([])
})
