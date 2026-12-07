import { afterEach, expect, test, vi } from 'vitest'
import { WAIT_MS, fetchJson, fetchWithin } from './fetchWithin.js'
import { loadAuroraLine } from './map/auroraLine.js'
import { loadGrid } from './map/cloudGrid.js'
import { loadFrames } from './map/cloudTimes.js'
import { searchPlaces } from './place/placeApi.js'
import { fetchAir } from './sky/air.js'
import { fetchColors } from './sky/colorsSpots.js'
import { fetchApod } from './sky/learn/apod.js'
import { fetchWeather } from './sky/weather.js'



// HELPERS

function stalled() {
  return (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason))
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})



// TIME LIMIT

test('a download that never answers gives up after the time limit', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', stalled())

  const asked = fetchWithin('a.png', response => response.blob())
  const check = expect(asked).rejects.toMatchObject({ name: 'TimeoutError' })

  await vi.advanceTimersByTimeAsync(WAIT_MS)
  await check
})

test('reading the answer counts toward the time limit too', async () => {
  vi.useFakeTimers()

  let reading = null

  vi.stubGlobal('fetch', async (url, { signal }) => ({ blob: () => new Promise((resolve, reject) => { reading = signal; signal.addEventListener('abort', () => reject(signal.reason)) }) }))

  const asked = fetchWithin('a.png', response => response.blob())
  const check = expect(asked).rejects.toMatchObject({ name: 'TimeoutError' })

  await vi.advanceTimersByTimeAsync(WAIT_MS)
  await check
  expect(reading.aborted).toBe(true)
})

test('a quick answer is read and the timer is cleared', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', async () => ({ text: async () => 'hello' }))

  expect(await fetchWithin('a.txt', response => response.text())).toBe('hello')
  expect(vi.getTimerCount()).toBe(0)
})

test('the caller can still stop the download', async () => {
  vi.stubGlobal('fetch', stalled())

  const stop = new AbortController()
  const asked = fetchWithin('a.png', response => response.blob(), { signal: stop.signal })

  stop.abort()

  await expect(asked).rejects.toMatchObject({ name: 'AbortError' })
})



// JSON

test('a good answer is read as JSON', async () => {
  const fetcher = async () => ({ ok: true, json: async () => ({ hello: 'sky' }) })

  expect(await fetchJson('a.json', { fetcher })).toEqual({ hello: 'sky' })
})

test('a bad answer is a failure, not data', async () => {
  const fetcher = async () => ({ ok: false, status: 503, json: async () => ({}) })

  await expect(fetchJson('a.json', { fetcher })).rejects.toThrow('503')
})

test('extra request settings are passed along with the time limit', async () => {
  let asked = null
  const fetcher = async (url, init) => {
    asked = init

    return { ok: true, json: async () => null }
  }

  await fetchJson('a.json', { fetcher, init: { method: 'POST' } })

  expect(asked.method).toBe('POST')
  expect(asked.signal).toBeInstanceOf(AbortSignal)
})



// EVERY DATA DOWNLOAD

const PLACE = { name: 'Testville', latitude: 40, longitude: -90, timeZone: 'America/Chicago', country: 'US' }

const DOWNLOADS = [
  ['the weather forecast', () => fetchWeather(PLACE, undefined, stalled()), 'rejects'],
  ['the haze forecast', () => fetchAir(PLACE, undefined, stalled()), 'rejects'],
  ['the sky colors forecast', () => fetchColors([{ latitude: 40, longitude: -90 }], undefined, stalled()), 'rejects'],
  ['the picture of the day', () => fetchApod(stalled()), 'rejects'],
  ['the map cloud grid', () => loadGrid(PLACE, new Date(), { fetcher: stalled(), storage: new Map() }), null],
  ['the map aurora line', () => loadAuroraLine(PLACE, new Date(), { fetcher: stalled() }), null],
  ['the cloud photo times', () => loadFrames(PLACE, { fetcher: stalled() }), 'resolves'],
]

test.each(DOWNLOADS)('%s gives up after the time limit instead of waiting forever', async (name, start, kind) => {
  vi.useFakeTimers()

  const asked = start()
  const check = kind === 'rejects' ? expect(asked).rejects.toMatchObject({ name: 'TimeoutError' }) : asked.then(value => (kind === null ? expect(value).toBeNull() : value))

  await vi.advanceTimersByTimeAsync(WAIT_MS)
  await check
})

test('place search gives up after the time limit and says search isn’t working', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', stalled())

  const asked = searchPlaces('Paris')
  const check = expect(asked).rejects.toMatchObject({ name: 'SearchError' })

  await vi.advanceTimersByTimeAsync(WAIT_MS)
  await check
})
