import { expect, test } from 'vitest'
import { apodOnce } from './useApod.js'



// HELPERS

const READY = { apod: { date: '2026-12-06', title: 'Rho Ophiuchi' }, status: 'ready' }
const FAILED = { apod: null, status: 'failed' }



// TESTS

test('a failed load is not remembered, so the next visit tries again', async () => {
  let calls = 0
  const load = async () => {
    calls += 1

    return calls === 1 ? FAILED : READY
  }

  expect(await apodOnce(load)).toEqual(FAILED)
  expect(await apodOnce(load)).toEqual(READY)
  expect(await apodOnce(load)).toEqual(READY)
  expect(calls).toBe(2)
})
