import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { useFreshTime } from './useWake.js'



// HELPERS

afterEach(() => vi.useRealTimers())

function Probe({ active }) {
  const fresh = useFreshTime(active)

  return <p>{fresh.round} {fresh.at.toISOString()}</p>
}



// FRESH TIME

test('a fresh time starts at round 0 with the time it was first asked for', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-06T23:00:00Z'))

  expect(renderToStaticMarkup(<Probe active="stacy" />)).toBe('<p>0 2026-12-06T23:00:00.000Z</p>')
})
