import { expect, test } from 'vitest'
import { holdStill, wheelZoom } from './stillMap.js'



// HELPERS

function fakeMap() {
  const listeners = {}
  const calls = []
  const map = {
    zoom: 5,
    getZoom: () => map.zoom,
    easeTo: (options, data) => calls.push(['ease', options, data]),
    zoomTo: (zoom, options) => calls.push(['zoom', zoom, options]),
    unproject: ([x, y]) => ({ x, y }),
    getContainer: () => ({
      addEventListener: (type, listener, options) => { listeners[type] = { listener, options } },
      getBoundingClientRect: () => ({ left: 10, top: 20 }),
    }),
  }

  return { map, calls, listeners }
}

function wheel(deltaY, deltaMode = 0) {
  const event = { deltaY, deltaMode, clientX: 110, clientY: 220, stopped: false, prevented: false }
  event.stopPropagation = () => { event.stopped = true }
  event.preventDefault = () => { event.prevented = true }
  return event
}



// EASES

test('with motion off, the map’s own eases (keys, double-click, flick) finish at once', () => {
  let off = true
  const { map, calls } = fakeMap()

  holdStill(map, () => off)
  map.easeTo({ zoom: 6, duration: 300 }, { a: 1 })
  off = false
  map.easeTo({ zoom: 7, duration: 300 })

  expect(calls[0]).toEqual(['ease', { zoom: 6, duration: 300, animate: false }, { a: 1 }])
  expect(calls[1][1]).toEqual({ zoom: 7, duration: 300 })
})



// WHEEL

test('a wheel notch zooms like MapLibre’s, in or out', () => {
  expect(wheelZoom(-100, 0)).toBeGreaterThan(0)
  expect(wheelZoom(100, 0)).toBeCloseTo(-wheelZoom(-100, 0))
  expect(wheelZoom(-3, 1)).toBeCloseTo(wheelZoom(-120, 0))
})

test('with motion off, the wheel zooms at once around the pointer and MapLibre never sees it', () => {
  const { map, calls, listeners } = fakeMap()
  const event = wheel(-100)

  holdStill(map, () => true)
  listeners.wheel.listener(event)

  expect(listeners.wheel.options).toEqual({ capture: true, passive: false })
  expect(event.stopped && event.prevented).toBe(true)
  expect(calls[0]).toEqual(['zoom', 5 + wheelZoom(-100, 0), { around: { x: 100, y: 200 }, animate: false }])
})

test('with motion on, the wheel is left to MapLibre', () => {
  const { map, calls, listeners } = fakeMap()
  const event = wheel(-100)

  holdStill(map, () => false)
  listeners.wheel.listener(event)

  expect(event.stopped || event.prevented).toBe(false)
  expect(calls).toEqual([])
})
