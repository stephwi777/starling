import { test, expect } from 'vitest'
import { camera } from './view.js'
import { pickHero, holdHero, heroWords, heroRank, inViewGroups, RING_REACH } from './hero.js'

const body = (name, kind, mag, x, y) => ({ x, y, r: 22, item: { kind: 'body', id: name, name, mag, object: { kind } } })
const star = (name, mag, x, y) => ({ x, y, r: 14, item: { kind: 'star', id: name, name, mag, object: {} } })
const shape = (name, x, y) => ({ x, y, r: 26, item: { kind: 'shape', id: name, name, object: { rank: 1 } } })


const deep = (name, x, y) => ({ x, y, r: 14, item: { kind: 'deep', id: name, name, mag: 4, object: {} } })


test('only what sits inside the ring counts, however bright the rest is', () => {
  expect(pickHero([body('Moon', 'moon', -12, 20, 90), body('Jupiter', 'planet', -2.7, 205, 410)], 390, 844).name).toBe('Jupiter')
  expect(pickHero([body('Sun', 'sun', -26, 10, 10), star('Vega', 0.03, 240, 422)], 390, 844)).toBe(null)
})

test('the ring reaches 36 pixels from the middle', () => {
  expect(pickHero([star('Vega', 0.03, 195 + RING_REACH, 422)], 390, 844).name).toBe('Vega')
  expect(pickHero([star('Vega', 0.03, 195 + RING_REACH + 1, 422)], 390, 844)).toBe(null)
})

test('inside the ring the Moon beats a planet, a planet beats Sirius, and a star beats a cluster', () => {
  expect(pickHero([body('Jupiter', 'planet', -2.7, 200, 430), body('Moon', 'moon', -12, 210, 410)], 390, 844).name).toBe('Moon')
  expect(pickHero([star('Sirius', -1.46, 190, 420), body('Mars', 'planet', 0.4, 215, 410)], 390, 844).name).toBe('Mars')
  expect(pickHero([deep('M45', 196, 422), star('Alcyone', 2.9, 210, 430)], 390, 844).name).toBe('Alcyone')
})

test('faint stars and Uranus and Neptune count when they are in the ring, and the Sun keeps its warning', () => {
  expect(pickHero([star('Mizar', 2.2, 200, 420)], 390, 844).name).toBe('Mizar')
  expect(pickHero([body('Uranus', 'planet', 5.7, 195, 422)], 390, 844).name).toBe('Uranus')
  expect(heroWords(body('Sun', 'sun', -26, 0, 0).item, { icon: null }).line).toBe('Never look at it directly.')
})

test('a constellation counts only when its name sits in the ring', () => {
  expect(pickHero([shape('Orion', 220, 470)], 390, 844)).toBe(null)
  expect(pickHero([shape('Orion', 205, 430)], 390, 844).name).toBe('Orion')
  expect(pickHero([shape('Orion', 200, 425), star('Rigel', 0.1, 210, 430)], 390, 844).name).toBe('Rigel')
})

test('ranks put the Sun first, then the Moon, planets, stars, clusters and constellations', () => {
  expect(heroRank(body('Sun', 'sun', -26, 0, 0).item)).toBe(-10)
  expect(heroRank(star('Dim', 2, 0, 0).item)).toBe(3.2)
  expect(heroRank(deep('M31', 0, 0).item)).toBe(6)
  expect(heroRank(shape('Orion', 0, 0).item)).toBe(8)
})

test('a new hero waits before it shows', () => {
  const jupiter = { id: 'Jupiter' }, moon = { id: 'Moon' }
  const shown = holdHero({ item: jupiter, pending: null, since: 0 }, moon, 1000)
  expect(holdHero(shown, moon, 1200).item).toBe(jupiter)
  expect(holdHero(shown, moon, 1500).item).toBe(moon)
})

test('holdHero compares by id, shows the first at once and clears pending', () => {
  const jupiter = { id: 'Jupiter' }
  expect(holdHero(null, jupiter, 5)).toEqual({ item: jupiter, pending: null, since: 5 })
  const shown = holdHero({ item: jupiter, pending: { item: { id: 'Moon' } }, since: 0 }, { id: 'Jupiter' }, 100)
  expect(shown.pending).toBe(null)
  expect(shown.item).toBe(jupiter)
})

test('a hero that leaves the ring clears after the hold, not before', () => {
  const jupiter = { id: 'Jupiter' }
  const shown = holdHero({ item: jupiter, pending: null, since: 0 }, null, 1000)
  expect(holdHero(shown, null, 1200).item).toBe(jupiter)
  expect(holdHero(shown, null, 1500).item).toBe(null)
  expect(holdHero(holdHero(shown, null, 1500), null, 1600).item).toBe(null)
  expect(holdHero(shown, jupiter, 1200).pending).toBe(null)
})

test('hero words', () => {
  const icon = { a: 1 }
  expect(heroWords({ kind: 'body', object: { kind: 'sun' } }, { title: 'x', hint: 'y', icon })).toEqual({ title: 'The Sun', line: 'Never look at it directly.', icon })
  expect(heroWords({ kind: 'star', object: {} }, { title: 'Vega', hint: 'Bright', icon })).toEqual({ title: 'Vega', line: 'Bright', icon })
})

test('In view now groups and sorts what is on screen', () => {
  const cam = camera({ az: 90, alt: 25, fov: 38 }, 390, 844)
  const groups = inViewGroups([body('Mars', 'planet', 0.4, 210, 400), body('Jupiter', 'planet', -2.7, 190, 420), shape('Gemini', 100, 300), body('Jupiter', 'planet', -2.7, 190, 420)], cam)
  expect(groups.map(group => group.title)).toEqual(['Planets and the Moon', 'Constellations'])
  expect(groups[0].rows.map(row => row.name)).toEqual(['Jupiter', 'Mars'])
  expect(groups[0].rows[0].where).toMatch(/^East, /)
})
