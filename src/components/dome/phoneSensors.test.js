import { expect, test, vi } from 'vitest'
import { askForMotion, canFollow, keepAwake, listenToMotion, NO_SENSOR_WAIT, waitForReading } from './phoneSensors.js'



// FAKES

function fakeWindow({ ask, absolute = true, coarse = true } = {}) {
  const listeners = {}
  const win = {
    DeviceOrientationEvent: ask ? { requestPermission: ask } : {},
    matchMedia: () => ({ matches: coarse }),
    addEventListener: (type, fn) => { listeners[type] = fn },
    removeEventListener: type => { delete listeners[type] },
    fire: (type, event) => listeners[type]?.({ type, ...event }),
    listeners,
  }
  if (absolute) win.ondeviceorientationabsolute = null
  return win
}



// TESTS

test('phones with a sensor can follow; mice cannot', () => {
  expect(canFollow(fakeWindow())).toBe(true)
  expect(canFollow(fakeWindow({ coarse: false }))).toBe(false)
})

test('iPhone asks, and a no or an error means denied', async () => {
  expect(await askForMotion(fakeWindow({ ask: async () => 'granted' }))).toBe('granted')
  expect(await askForMotion(fakeWindow({ ask: async () => 'denied' }))).toBe('denied')
  expect(await askForMotion(fakeWindow({ ask: async () => { throw new Error('no gesture') } }))).toBe('denied')
  expect(await askForMotion(fakeWindow())).toBe('granted')
})

test('asking for motion calls requestPermission before anything else runs', () => {
  const ask = vi.fn(async () => 'granted')

  askForMotion(fakeWindow({ ask }))

  expect(ask).toHaveBeenCalledTimes(1)
})

test('Android listens to the absolute event and skips empty readings', () => {
  const win = fakeWindow()
  const seen = []
  const stop = listenToMotion(win, reading => seen.push(reading))
  win.fire('deviceorientationabsolute', { absolute: true, alpha: null, beta: null, gamma: null })
  win.fire('deviceorientationabsolute', { absolute: true, alpha: 90, beta: 80, gamma: 0 })
  expect(seen.map(r => r.heading)).toEqual([270])
  stop()
  expect(win.listeners.deviceorientationabsolute).toBeUndefined()
})

test('without the absolute event it listens to deviceorientation', () => {
  const win = fakeWindow({ absolute: false })
  const seen = []
  listenToMotion(win, reading => seen.push(reading))
  win.fire('deviceorientation', { webkitCompassHeading: 40, alpha: 0, beta: 80, gamma: 0 })
  expect(seen.map(r => r.heading)).toEqual([40])
})

test('no readings in time means no sensor', async () => {
  vi.useFakeTimers()
  const win = fakeWindow()
  const result = waitForReading(win, NO_SENSOR_WAIT)
  vi.advanceTimersByTime(NO_SENSOR_WAIT)
  expect(await result).toBe(false)
  expect(win.listeners.deviceorientationabsolute).toBeUndefined()
  vi.useRealTimers()
})

test('a real reading resolves true and stops listening', async () => {
  const win = fakeWindow()
  const result = waitForReading(win, NO_SENSOR_WAIT)
  win.fire('deviceorientationabsolute', { absolute: true, alpha: 90, beta: 80, gamma: 0 })
  expect(await result).toBe(true)
  expect(win.listeners.deviceorientationabsolute).toBeUndefined()
})

test('Wake Lock asks again when the page comes back, and is fine when missing', async () => {
  const requests = []
  const doc = { visibilityState: 'visible', addEventListener: (t, fn) => { doc.back = fn }, removeEventListener: () => { doc.back = null } }
  const stop = keepAwake({ wakeLock: { request: async () => { requests.push(1); return { release: async () => {} } } } }, doc)
  await Promise.resolve()
  doc.back()
  await Promise.resolve()
  expect(requests).toHaveLength(2)
  stop()
  expect(() => keepAwake({}, doc)()).not.toThrow()
})
