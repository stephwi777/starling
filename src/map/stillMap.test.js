import { expect, test } from 'vitest'
import { holdStill, keyMove, wheelZoom } from './stillMap.js'



// HELPERS

function fakeMap() {
  const listeners = {}
  const calls = []
  const box = type => ({
    addEventListener: (name, listener, options) => { listeners[`${type} ${name}`] = { listener, options } },
    getBoundingClientRect: () => ({ left: 10, top: 20 }),
  })
  const map = {
    zoom: 5,
    getZoom: () => map.zoom,
    getBearing: () => 10,
    getPitch: () => 20,
    zoomTo: (zoom, options) => calls.push(['zoom', zoom, options]),
    panBy: (offset, options) => calls.push(['pan', offset, options]),
    jumpTo: options => calls.push(['jump', options]),
    unproject: ([x, y]) => ({ x, y }),
    getContainer: () => box('map'),
    getCanvasContainer: () => box('canvas'),
    dragPan: { enable: options => calls.push(['drag', options]) },
  }

  return { map, calls, listeners }
}

function key(name, more = {}) {
  const event = { key: name, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, stopped: false, prevented: false, ...more }
  event.stopPropagation = () => { event.stopped = true }
  event.preventDefault = () => { event.prevented = true }
  return event
}

function wheel(deltaY, deltaMode = 0) {
  const event = { deltaY, deltaMode, clientX: 110, clientY: 220, stopped: false, prevented: false }
  event.stopPropagation = () => { event.stopped = true }
  event.preventDefault = () => { event.prevented = true }
  return event
}



// KEYS

test('keys move the map the way MapLibre’s own keys do', () => {
  expect(keyMove(key('ArrowRight'))).toEqual({ pan: [100, 0] })
  expect(keyMove(key('ArrowUp'))).toEqual({ pan: [0, -100] })
  expect(keyMove(key('='))).toEqual({ zoom: 1 })
  expect(keyMove(key('+', { shiftKey: true }))).toEqual({ zoom: 2 })
  expect(keyMove(key('-'))).toEqual({ zoom: -1 })
  expect(keyMove(key('ArrowLeft', { shiftKey: true }))).toEqual({ bearing: -15 })
  expect(keyMove(key('ArrowDown', { shiftKey: true }))).toEqual({ pitch: -10 })
  expect(keyMove(key('Enter'))).toBe(null)
  expect(keyMove(key('=', { ctrlKey: true }))).toBe(null)
})

test('with motion off, arrow, plus and minus keys move the map at once and MapLibre never sees them', () => {
  const { map, calls, listeners } = fakeMap()
  const right = key('ArrowRight')
  const plus = key('=')
  const turn = key('ArrowRight', { shiftKey: true })

  holdStill(map, () => true)
  listeners['canvas keydown'].listener(right)
  listeners['canvas keydown'].listener(plus)
  listeners['canvas keydown'].listener(turn)

  expect(listeners['canvas keydown'].options).toEqual({ capture: true })
  expect(right.stopped && right.prevented && plus.stopped).toBe(true)
  expect(calls).toEqual([
    ['pan', [100, 0], { animate: false }],
    ['zoom', 6, { animate: false }],
    ['jump', { bearing: 25, pitch: 20 }],
  ])
})

test('with motion on, and for every other key, the keys are left to MapLibre and the page', () => {
  const { map, calls, listeners } = fakeMap()
  const right = key('ArrowRight')
  const enter = key('Enter')
  let off = false

  holdStill(map, () => off)
  listeners['canvas keydown'].listener(right)
  off = true
  listeners['canvas keydown'].listener(enter)

  expect(right.stopped || right.prevented || enter.stopped || enter.prevented).toBe(false)
  expect(calls).toEqual([])
})



// DRAG

test('a drag only coasts on after letting go while motion is on', () => {
  let off = true
  const { map, calls, listeners } = fakeMap()

  holdStill(map, () => off)
  listeners['canvas pointerdown'].listener()
  off = false
  listeners['canvas pointerdown'].listener()

  expect(listeners['canvas pointerdown'].options).toEqual({ capture: true })
  expect(calls).toEqual([['drag', { maxSpeed: 0 }], ['drag', undefined]])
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
  listeners['map wheel'].listener(event)

  expect(listeners['map wheel'].options).toEqual({ capture: true, passive: false })
  expect(event.stopped && event.prevented).toBe(true)
  expect(calls[0]).toEqual(['zoom', 5 + wheelZoom(-100, 0), { around: { x: 100, y: 200 }, animate: false }])
})

test('with motion on, the wheel is left to MapLibre', () => {
  const { map, calls, listeners } = fakeMap()
  const event = wheel(-100)

  holdStill(map, () => false)
  listeners['map wheel'].listener(event)

  expect(event.stopped || event.prevented).toBe(false)
  expect(calls).toEqual([])
})
