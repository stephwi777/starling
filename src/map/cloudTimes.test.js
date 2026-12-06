import { expect, test } from 'vitest'
import { loadFrames, nextFrame, photoFrames, readTimes } from './cloudTimes.js'



// HELPERS

const MINUTE = 60000
const LAST_SHARP = Date.parse('2026-12-05T21:58:00Z')
const LAST_WORLD = Date.parse('2026-12-05T21:00:00Z')
const ST_LOUIS = { latitude: 38.63, longitude: -90.2, country: 'US' }

const fiveMinutes = hours => Array.from({ length: hours * 12 }, (_, i) => LAST_SHARP - (hours * 12 - 1 - i) * 5 * MINUTE)
const hourly = count => Array.from({ length: count }, (_, i) => LAST_WORLD - (count - 1 - i) * 60 * MINUTE)
const worldXml = `<Layer><Dimension name="time" default="current" units="ISO8601">${hourly(5).map(time => new Date(time).toISOString()).join(',')}</Dimension></Layer>`



// TIMES

test('readTimes reads the comma list in the time dimension', () => {
  const xml = '<Layer><Dimension name="elevation">0</Dimension><Dimension name="time" default="current" units="ISO8601">2026-12-05T21:00:00.000Z,2026-12-05T20:55:00.000Z</Dimension></Layer>'

  expect(readTimes(xml)).toEqual([Date.parse('2026-12-05T20:55:00Z'), Date.parse('2026-12-05T21:00:00Z')])
})

test('readTimes returns nothing when the time dimension is missing', () => {
  expect(readTimes('<Layer></Layer>')).toEqual([])
})



// FRAMES

test('photoFrames gives 13 sharp frames 15 minutes apart for a home in the sharp area', () => {
  const frames = photoFrames({ sharp: fiveMinutes(4), world: hourly(5), home: ST_LOUIS })

  expect(frames).toHaveLength(13)
  expect(frames[1].time - frames[0].time).toBe(15 * MINUTE)
  expect(frames.at(-1).time).toBe(fiveMinutes(4).at(-1))
  expect(frames.every(frame => frame.sharp)).toBe(true)
})

test('photoFrames blends the hourly world pictures between each sharp frame', () => {
  const frames = photoFrames({ sharp: fiveMinutes(4), world: hourly(5), home: ST_LOUIS })
  const middle = frames.find(frame => frame.worldNext)

  expect(middle.blend).toBeCloseTo((middle.time - middle.world) / (middle.worldNext - middle.world))
  expect(frames.at(-1).worldNext).toBe(null)
})

test('photoFrames uses the hourly world pictures of the last 3 hours for a home outside the sharp area', () => {
  const frames = photoFrames({ sharp: fiveMinutes(4), world: hourly(6), home: { latitude: 51.5, longitude: -0.1 } })

  expect(frames.map(frame => frame.time)).toEqual(hourly(6).slice(-4))
  expect(frames.every(frame => !frame.sharp && frame.blend === 0)).toBe(true)
})

test('photoFrames blends 21:30 halfway between the 21:00 and 22:00 world pictures', () => {
  const at = text => Date.parse(`2026-12-05T${text}:00Z`)
  const frames = photoFrames({ sharp: [at('21:30')], world: [at('21:00'), at('22:00')], home: ST_LOUIS })

  expect(frames.at(-1)).toEqual({ time: at('21:30'), world: at('21:00'), worldNext: at('22:00'), blend: 0.5, sharp: true })
})

test('photoFrames keeps blend finite when every world picture is later than the frame', () => {
  const at = text => Date.parse(`2026-12-05T${text}:00Z`)
  const frames = photoFrames({ sharp: [at('21:30')], world: [at('22:00'), at('23:00')], home: ST_LOUIS })

  expect(frames.at(-1)).toEqual({ time: at('21:30'), world: at('22:00'), worldNext: null, blend: 0, sharp: true })
})

test('photoFrames snaps each frame to the nearest sharp time', () => {
  const at = text => Date.parse(`2026-12-05T${text}:00Z`)
  const frames = photoFrames({ sharp: [at('21:00'), at('21:40'), at('22:00')], world: hourly(5), home: ST_LOUIS })

  expect(frames.at(-1).time).toBe(at('22:00'))
  expect(frames.at(-3).time).toBe(at('21:40'))
  expect(frames.at(-4).time).toBe(at('21:00'))
})

test('photoFrames with no home uses the sharp frames', () => {
  expect(photoFrames({ sharp: fiveMinutes(4), world: hourly(5), home: null })).toHaveLength(13)
})

test('photoFrames falls back to the world pictures when the sharp list is empty', () => {
  const frames = photoFrames({ sharp: [], world: hourly(6), home: ST_LOUIS })

  expect(frames.every(frame => !frame.sharp)).toBe(true)
  expect(frames.map(frame => frame.time)).toEqual(hourly(6).slice(-4))
})

test('photoFrames is empty when both lists are empty', () => {
  expect(photoFrames({ sharp: [], world: [], home: ST_LOUIS })).toEqual([])
})



// LOADING

test('loadFrames treats a failed layer as empty', async () => {
  const fetcher = async url => (url.includes('goes_') ? { ok: false, status: 500 } : { ok: true, text: async () => worldXml })

  expect((await loadFrames(ST_LOUIS, { fetcher })).every(frame => !frame.sharp)).toBe(true)
})

test('loadFrames rethrows an abort', async () => {
  const fetcher = async () => { throw new DOMException('stop', 'AbortError') }

  await expect(loadFrames(ST_LOUIS, { fetcher })).rejects.toThrow('stop')
})

test('nextFrame steps forward and stops at the newest', () => {
  expect(nextFrame(3, 13)).toBe(4)
  expect(nextFrame(12, 13)).toBe(null)
})
