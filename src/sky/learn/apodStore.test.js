import { expect, test } from 'vitest'
import { loadApod } from './apodStore.js'

const TODAY = new Date('2026-12-05T18:00:00Z')
const APOD = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: '...', media_type: 'image', image: 'https://assets.science.nasa.gov/rho.jpg', alt: 'Dust clouds around bright stars.', credit: '', page: 'https://science.nasa.gov/image-article/apod-rho/' }
const ENTRY = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: '...', media_type: 'image', hdurl: 'https://assets.science.nasa.gov/rho.jpg', alt: 'Dust clouds around bright stars.', credit: '', permalink: 'https://science.nasa.gov/image-article/apod-rho/' }

function memory(saved = null) {
  const items = new Map(saved ? [['starling.apod.v2', JSON.stringify(saved)]] : [])
  return { items, getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) }
}

function fetcher(body = [ENTRY], ok = true) {
  const calls = []
  return { calls, fetch: async url => { calls.push(url); return { ok, status: 500, json: async () => body } } }
}

test('uses a cached copy for the same date without fetching', async () => {
  const storage = memory({ apod: APOD })
  const network = fetcher()
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(network.calls).toHaveLength(0)
  expect(result).toEqual({ apod: APOD, status: 'ready' })
})

test('fetches and caches when the cached date is not today', async () => {
  const storage = memory({ apod: { ...APOD, date: '2026-12-04' } })
  const network = fetcher()
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(network.calls).toHaveLength(1)
  expect(result).toEqual({ apod: APOD, status: 'ready' })
  expect(JSON.parse(storage.items.get('starling.apod.v2'))).toEqual({ apod: APOD })
})

test('a failed request falls back to a stale cached copy', async () => {
  const stale = { ...APOD, date: '2026-12-04' }
  const storage = memory({ apod: stale })
  const network = fetcher(null, false)
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(result).toEqual({ apod: stale, status: 'ready' })
})

test('a failed request with nothing cached reports failure', async () => {
  const network = fetcher(null, false)
  const result = await loadApod({ fetcher: network.fetch, storage: memory(), now: TODAY })

  expect(result).toEqual({ apod: null, status: 'failed' })
})

test('today follows APOD’s own US Eastern day, not UTC', async () => {
  const stillEvening = new Date('2026-12-06T02:00:00Z') // 9pm Eastern on Dec 5
  const storage = memory({ apod: APOD }) // apod.date is 2026-12-05
  const network = fetcher()
  const result = await loadApod({ fetcher: network.fetch, storage, now: stillEvening })

  expect(network.calls).toHaveLength(0)
  expect(result).toEqual({ apod: APOD, status: 'ready' })
})

test('ignores a copy saved in the old format under the old name', async () => {
  const storage = memory()
  storage.items.set('starling.apod', JSON.stringify({ apod: { date: '2026-12-05', url: 'https://apod.nasa.gov/img.jpg' } }))
  const network = fetcher()
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(network.calls).toHaveLength(1)
  expect(result).toEqual({ apod: APOD, status: 'ready' })
})
