import { expect, test } from 'vitest'
import { apodOnce, keepShowing } from './useApod.js'



// HELPERS

const READY = { apod: { date: '2026-12-06', title: 'Rho Ophiuchi' }, status: 'ready' }
const NEXT = { apod: { date: '2026-12-07', title: 'The Horsehead' }, status: 'ready' }
const FAILED = { apod: null, status: 'failed' }



// TESTS

test('a failed load is not remembered, so the next visit tries again', async () => {
  let calls = 0
  const load = async () => {
    calls += 1

    return calls === 1 ? FAILED : READY
  }

  expect(await apodOnce('2026-12-06', load)).toEqual(FAILED)
  expect(await apodOnce('2026-12-06', load)).toEqual(READY)
  expect(await apodOnce('2026-12-06', load)).toEqual(READY)
  expect(calls).toBe(2)
})

test('a page left open overnight loads the next day’s picture', async () => {
  let calls = 0
  const load = async () => {
    calls += 1

    return NEXT
  }

  expect(await apodOnce('2026-12-07', load)).toEqual(NEXT)
  expect(await apodOnce('2026-12-07', load)).toEqual(NEXT)
  expect(calls).toBe(1)
})

test('if the new day’s picture won’t load, yesterday’s stays on the page', () => {
  expect(keepShowing(READY, FAILED)).toBe(READY)
  expect(keepShowing(READY, NEXT)).toBe(NEXT)
  expect(keepShowing({ apod: null, status: 'loading' }, FAILED)).toBe(FAILED)
})
