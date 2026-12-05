import { expect, test } from 'vitest'
import { loadOrbits, STATIONS } from './orbitStore.js'
import saved from './fixtures/orbits.json'



// HELPERS

const HOUR = 60 * 60 * 1000
const NOW = new Date(saved.fetchedAt)

function memory(value) {
  const store = new Map(value ? [['starling.orbits', JSON.stringify(value)]] : [])

  return { getItem: key => store.get(key) ?? null, setItem: (key, text) => store.set(key, text), read: () => JSON.parse(store.get('starling.orbits')) }
}

function answers(fail = []) {
  const calls = []
  const fetcher = async url => {
    calls.push(url)
    const station = STATIONS.find(each => url.includes(`CATNR=${each.catalog}`))

    if (fail.includes(station.id)) throw new Error('offline')
    return { ok: true, json: async () => [saved[station.id]] }
  }

  return { calls, fetcher }
}

function copy(fetchedAt, triedAt = fetchedAt) {
  return { orbits: { iss: saved.iss, tiangong: saved.tiangong, hubble: saved.hubble }, fetchedAt, triedAt }
}



// STATIONS

test('the three stations have their catalog numbers', () => {
  expect(STATIONS.map(station => [station.id, station.catalog])).toEqual([['iss', 25544], ['tiangong', 48274], ['hubble', 20580]])
})



// LOADING

test('uses the saved copy when it is under 12 hours old', async () => {
  const { calls, fetcher } = answers()
  const result = await loadOrbits({ fetcher, storage: memory(copy(NOW.getTime() - 11 * HOUR)), now: NOW })

  expect(calls).toHaveLength(0)
  expect(result.status).toBe('ready')
  expect(result.orbits.iss.NORAD_CAT_ID).toBe(25544)
})

test('fetches all three stations when the copy is old, without the place', async () => {
  const { calls, fetcher } = answers()
  const storage = memory(copy(NOW.getTime() - 13 * HOUR))
  const result = await loadOrbits({ fetcher, storage, now: NOW })

  expect(calls).toHaveLength(3)
  expect(calls.every(url => url.includes('FORMAT=JSON') && !/lat|lon/i.test(url))).toBe(true)
  expect(calls.map(url => url.match(/CATNR=(\d+)/)[1])).toEqual(['25544', '48274', '20580'])
  expect(result.status).toBe('ready')
  expect(storage.read().fetchedAt).toBe(NOW.getTime())
})

test('keeps the stations that worked when one request fails', async () => {
  const { fetcher } = answers(['hubble'])
  const result = await loadOrbits({ fetcher, storage: memory(), now: NOW })

  expect(result.status).toBe('ready')
  expect(result.orbits.hubble).toBe(null)
  expect(result.orbits.iss.NORAD_CAT_ID).toBe(25544)
  expect(result.orbits.tiangong.NORAD_CAT_ID).toBe(48274)
})

test('does not ask again within 2 hours of a failed try', async () => {
  const storage = memory()
  const first = answers(['iss', 'tiangong', 'hubble'])

  await loadOrbits({ fetcher: first.fetcher, storage, now: NOW })

  const second = answers()
  const result = await loadOrbits({ fetcher: second.fetcher, storage, now: new Date(NOW.getTime() + HOUR) })

  expect(second.calls).toHaveLength(0)
  expect(result.status).toBe('failed')
})

test('falls back to the old copy when every request fails', async () => {
  const { fetcher } = answers(['iss', 'tiangong', 'hubble'])
  const result = await loadOrbits({ fetcher, storage: memory(copy(NOW.getTime() - 20 * HOUR)), now: NOW })

  expect(result.status).toBe('ready')
  expect(result.orbits.iss.NORAD_CAT_ID).toBe(25544)
})

test('calls a copy older than 3 days stale', async () => {
  const { fetcher } = answers(['iss', 'tiangong', 'hubble'])
  const result = await loadOrbits({ fetcher, storage: memory(copy(NOW.getTime() - 80 * HOUR)), now: NOW })

  expect(result.status).toBe('stale')
})

test('reports failed with no copy and no answer', async () => {
  const { fetcher } = answers(['iss', 'tiangong', 'hubble'])
  const result = await loadOrbits({ fetcher, storage: memory(), now: NOW })

  expect(result.status).toBe('failed')
  expect(result.orbits).toEqual({ iss: null, tiangong: null, hubble: null })
})

test('Try again asks right away, even within 2 hours of a failed try', async () => {
  const storage = memory()

  await loadOrbits({ fetcher: answers(['iss', 'tiangong', 'hubble']).fetcher, storage, now: NOW })

  const again = answers()
  const result = await loadOrbits({ fetcher: again.fetcher, storage, now: new Date(NOW.getTime() + HOUR), force: true })

  expect(again.calls).toHaveLength(3)
  expect(result.status).toBe('ready')
})
