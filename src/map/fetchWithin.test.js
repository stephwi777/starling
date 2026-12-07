import { afterEach, expect, test, vi } from 'vitest'
import { WAIT_MS, fetchWithin } from './fetchWithin.js'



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
