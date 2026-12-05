import { test, expect } from 'vitest'
import { camera } from './view.js'
import { pickHero, holdHero, heroWords, heroRank, inViewGroups } from './hero.js'

const body = (name, kind, mag, x, y) => ({ x, y, r: 22, item: { kind: 'body', id: name, name, mag, object: { kind } } })
const star = (name, mag, x, y) => ({ x, y, r: 14, item: { kind: 'star', id: name, name, mag, object: {} } })
const shape = (name, x, y) => ({ x, y, r: 26, item: { kind: 'shape', id: name, name, object: { rank: 1 } } })


test('the Moon at the edge never steals the label from Jupiter in the ring', () => {
  expect(pickHero([body('Moon', 'moon', -12, 20, 90), body('Jupiter', 'planet', -2.7, 205, 410)], 390, 844).name).toBe('Jupiter')
})

test('inside the ring the Moon beats a planet, and a planet beats Sirius', () => {
  expect(pickHero([body('Jupiter', 'planet', -2.7, 200, 430), body('Moon', 'moon', -12, 230, 400)], 390, 844).name).toBe('Moon')
  expect(pickHero([star('Sirius', -1.46, 190, 420), body('Mars', 'planet', 0.4, 230, 400)], 390, 844).name).toBe('Mars')
})

test('the Sun anywhere on screen wins', () => {
  expect(pickHero([body('Sun', 'sun', -26, 10, 10), body('Moon', 'moon', -12, 195, 422)], 390, 844).name).toBe('Sun')
})

test('Uranus and Neptune never count', () => {
  expect(pickHero([body('Uranus', 'planet', 5.7, 195, 422), body('Neptune', 'planet', 7.8, 195, 422)], 390, 844)).toBe(null)
})

test('with nothing bright in the ring, the nearest constellation is the hero', () => {
  expect(pickHero([star('Vega', 0.03, 20, 20), shape('Orion', 220, 470), shape('Taurus', 300, 200)], 390, 844).name).toBe('Orion')
})

test('ranks put the Sun first and others in order', () => {
  expect(heroRank(body('Sun', 'sun', -26, 0, 0).item)).toBe(-10)
  expect(heroRank(star('Dim', 2, 0, 0).item)).toBe(Infinity)
  expect(heroRank(shape('Orion', 0, 0).item)).toBe(5)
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
