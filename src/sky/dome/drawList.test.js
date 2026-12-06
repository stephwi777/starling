import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { circleRadius } from '../print/projections.js'
import { altAzOf, camera, direction, project } from './view.js'
import { nearHeight } from './horizon.js'
import { prepareSky, skyAt } from './skyAt.js'
import { buildDrawList, starBoost, starTint, thinLabels } from './drawList.js'



// HELPERS

const TIME = new Date('2026-11-27T03:40:00Z')
const prepared = prepareSky(TIME)
const sky = skyAt(TIME, SAMPLE_PLACE, prepared)

const NO_LAYERS = { lines: false, names: false, borders: false, planets: false, deep: false, milkyWay: false, grid: false, ground: false, labels: false }

function list({ view, width = 800, height = 600, layers = {}, selected = null, change = {} }) {
  const cam = camera(view, width, height)

  return buildDrawList({ cam, sky: { ...sky, ...change }, prepared, layers: { ...NO_LAYERS, ...layers }, selected, width, height })
}

function lookAt(v, fov) {
  const { az, alt } = altAzOf(v)

  return { az, alt, fov }
}

function body(name) {
  return sky.bodies.find(b => b.item.name === name)
}



// LABEL THINNING

test('an overlapping planet label keeps its place over a star label', () => {
  const placed = thinLabels([
    { x: 100, y: 200, w: 60, text: 'Capella', rank: 2.1, style: 'star' },
    { x: 110, y: 203, w: 60, text: 'Jupiter', rank: 0, style: 'planet' },
  ], 800, 600)

  expect(placed.map(label => label.text)).toEqual(['Jupiter'])
})

test('labels that do not overlap are all kept, lowest rank first', () => {
  const placed = thinLabels([
    { x: 100, y: 200, w: 60, text: 'Vega', rank: 2, style: 'star' },
    { x: 300, y: 300, w: 60, text: 'Mars', rank: 0, style: 'planet' },
  ], 800, 600)

  expect(placed.map(label => label.text)).toEqual(['Mars', 'Vega'])
})

test('labels in the top 70px or the bottom 84px are dropped', () => {
  const placed = thinLabels([
    { x: 100, y: 40, w: 60, text: 'Top', rank: 0, style: 'star' },
    { x: 100, y: 560, w: 60, text: 'Bottom', rank: 0, style: 'star' },
    { x: 100, y: 300, w: 60, text: 'Middle', rank: 0, style: 'star' },
  ], 800, 600)

  expect(placed.map(label => label.text)).toEqual(['Middle'])
})



// STARS

test('star tints follow the color index thresholds', () => {
  expect([-0.2, 0, 0.3, 0.6, 0.9, 1.2, 1.8].map(starTint)).toEqual(['icy', 'blue', 'white', 'cream', 'warm', 'orange', 'red'])
})

test('a star under the hill is missing with the ground on and present with it off', () => {
  const view = { az: 180, alt: 3, fov: 100 }
  const off = list({ view, layers: { ground: false } })
  const on = list({ view, layers: { ground: true } })

  expect(off.stars.length).toBeGreaterThan(on.stars.length)
  expect(on.stars.length).toBeGreaterThan(0)
})

test('bright stars get a halo and faint ones do not', () => {
  const result = list({ view: { az: 180, alt: 40, fov: 100 } })

  expect(result.stars.some(star => star.halo)).toBe(true)
  expect(result.stars.some(star => !star.halo)).toBe(true)
})



// DOUBLE STARS

function castorDots(fov) {
  const castor = prepared.stars.hip.indexOf(36850)
  const v = [sky.stars[castor * 3], sky.stars[castor * 3 + 1], sky.stars[castor * 3 + 2]]
  const result = list({ view: lookAt(v, fov), width: 1600, height: 1000 })

  return result.stars.filter(star => Math.abs(star.x - 800) < 40 && Math.abs(star.y - 500) < 40)
}

test('Castor is one dot at fov 1', () => {
  expect(castorDots(1)).toHaveLength(1)
})

test('Castor splits into two dots at fov 0.5, more than 3px apart', () => {
  const dots = castorDots(0.5)

  expect(dots).toHaveLength(2)
  expect(Math.abs(dots[0].x - dots[1].x)).toBeGreaterThan(3)
  expect(Math.abs(dots[0].x - dots[1].x)).toBeCloseTo(2 * circleRadius(0.5, 1600, 5 / 3600), 1)
})

test('stars fade in by brightness, and all of them dim together as daylight comes', () => {
  const view = { az: 180, alt: 60, fov: 90 }
  const night = list({ view, change: { limit: 5, glow: 1 } }).stars
  const dawn = list({ view, change: { limit: 5, glow: 0.5 } }).stars
  const alphas = night.map(star => star.alpha)

  expect(Math.max(...alphas)).toBe(1)
  expect(Math.min(...alphas)).toBeLessThan(0.4)
  expect(new Set(alphas.map(alpha => alpha.toFixed(2))).size).toBeGreaterThan(5)
  expect(dawn.map(star => star.alpha)).toEqual(alphas.map(alpha => alpha * 0.5))
})

function dotsAround(hip, fov, reach) {
  const index = prepared.stars.hip.indexOf(hip)
  const v = [sky.stars[index * 3], sky.stars[index * 3 + 1], sky.stars[index * 3 + 2]]
  const result = list({ view: lookAt(v, fov), width: 1600, height: 1000 })

  return result.stars.filter(star => Math.hypot(star.x - 800, star.y - 500) < reach)
}

test('zoomed far in, Polaris stays in its own spot and its companion is a smaller, fainter dot beside it', () => {
  const gap = 2 * circleRadius(0.1, 1600, 18 / 3600)
  const dots = dotsAround(11767, 0.1, gap + 20)
  const [star, companion] = [...dots].sort((a, b) => Math.hypot(a.x - 800, a.y - 500) - Math.hypot(b.x - 800, b.y - 500))

  expect(dots).toHaveLength(2)
  expect(Math.hypot(star.x - 800, star.y - 500)).toBeLessThan(1)
  expect(Math.hypot(companion.x - 800, companion.y - 500)).toBeCloseTo(gap, 0)
  expect(companion.r).toBeLessThan(star.r)
  expect(companion.alpha).toBeLessThan(star.alpha)
})

test('Mizar gets no made-up companion, because Alcor is already drawn as its own star', () => {
  const gap = 2 * circleRadius(2, 1600, 709 / 3600)

  expect(dotsAround(65378, 2, gap * 1.2)).toHaveLength(2)
})



// DEEP SKY

test('only deep sky brighter than magnitude 4.5 shows at fov 90', () => {
  const result = list({ view: { az: 180, alt: 60, fov: 90 }, layers: { deep: true } })

  expect(result.deep.every(d => d.item.object.mag < 4.5)).toBe(true)
})

test('M31 and M45 show at the opening fov of 118, and the fainter M1 waits for zooming in', () => {
  const ids = ['M31', 'M45', 'M1']
  const vectors = ids.map(id => sky.deep.find(d => d.item.id === id).v)
  const middle = [0, 1, 2].map(i => vectors.reduce((sum, v) => sum + v[i], 0))
  const length = Math.hypot(...middle)
  const view = { ...altAzOf(middle.map(c => c / length)), fov: 118 }
  const cam = camera(view, 800, 600)
  const result = list({ view, layers: { deep: true } })
  const shown = result.deep.map(d => d.item.id)

  expect(vectors.every(v => project(cam, v))).toBe(true)
  expect(shown).toContain('M31')
  expect(shown).toContain('M45')
  expect(shown).not.toContain('M1')
})

test('no deep sky shows at fov 130', () => {
  const m45 = sky.deep.find(d => d.item.id === 'M45')

  expect(list({ view: lookAt(m45.v, 130), layers: { deep: true } }).deep).toEqual([])
})

test('the Andromeda Galaxy has its true size at fov 10', () => {
  const m31 = sky.deep.find(d => d.item.id === 'M31')
  const result = list({ view: lookAt(m31.v, 10), layers: { deep: true } })
  const found = result.deep.find(d => d.item.id === 'M31')

  expect(found.rx).toBeCloseTo(circleRadius(10, 800, 190 / 60), 6)
  expect(found.ry).toBeCloseTo(circleRadius(10, 800, 60 / 60), 6)
})



// BODIES, LINES, COMPASS, GRID, RING

test('a planet is drawn with a size and is hittable', () => {
  const jupiter = body('Jupiter')
  const result = list({ view: lookAt(jupiter.v, 20), layers: { planets: true } })
  const found = result.bodies.find(b => b.item.name === 'Jupiter')

  expect(found.radiusPx).toBeCloseTo(circleRadius(20, 800, jupiter.sizeDeg), 6)
  expect(result.hits.some(hit => hit.item.name === 'Jupiter')).toBe(true)
})

test('lines come only when the layer is on, and break behind the camera', () => {
  const view = { az: 180, alt: 40, fov: 100 }

  expect(list({ view }).lines).toEqual([])
  expect(list({ view, layers: { lines: true } }).lines.length).toBeGreaterThan(0)
  expect(list({ view, layers: { lines: true } }).lines.every(line => line.points.length >= 1)).toBe(true)
})

test('the compass has eight letters at most, with the single letters marked main', () => {
  const result = list({ view: { az: 180, alt: 10, fov: 200 } })

  expect(result.compass.length).toBeGreaterThan(0)
  expect(result.compass.length).toBeLessThanOrEqual(8)
  expect(result.compass.every(c => c.main === (c.letter.length === 1))).toBe(true)
})

test('the grid comes only with its layer', () => {
  const view = { az: 180, alt: 40, fov: 100 }

  expect(list({ view }).grid).toEqual([])
  expect(list({ view, layers: { grid: true } }).grid.length).toBeGreaterThan(0)
})

test('the selected item gets a ring at its place, and nothing selected gives null', () => {
  const jupiter = body('Jupiter')
  const view = lookAt(jupiter.v, 30)
  const result = list({ view, selected: jupiter.item })

  expect(result.ring.x).toBeCloseTo(400, 3)
  expect(result.ring.y).toBeCloseTo(300, 3)
  expect(list({ view }).ring).toBe(null)
})

test('labels carry a style the painter can map', () => {
  const result = list({ view: { az: 180, alt: 40, fov: 100 }, layers: { names: true, labels: true, planets: true } })

  expect(result.labels.length).toBeGreaterThan(0)
  expect(result.labels.every(label => ['planet', 'star', 'shape', 'deep', 'moon'].includes(label.style))).toBe(true)
})



// BEHIND A HILL

test('a Sun behind a hill is left out with the ground on and present with it off', () => {
  const alt = nearHeight(150) - 0.2
  const sunVector = direction(150, alt)
  const hidden = { ...sky, bodies: sky.bodies.map(b => b.item.name === 'Sun' ? { ...b, v: sunVector } : b) }
  const width = 800
  const height = 600
  const run = ground => buildDrawList({ cam: camera({ az: 150, alt: 5, fov: 60 }, width, height), sky: hidden, prepared, layers: { ...NO_LAYERS, ground, labels: true }, selected: null, width, height })
  const has = result => [result.bodies.some(b => b.item.name === 'Sun'), result.hits.some(h => h.item.name === 'Sun'), result.labels.some(l => l.text === 'Sun')]

  expect(alt).toBeGreaterThan(-1)
  expect(has(run(true))).toEqual([false, false, false])
  expect(has(run(false))).toEqual([true, true, true])
})



// JUPITER'S MOONS

test('Jupiter\'s four moons show at fov 1 and not at fov 30', () => {
  const when = new Date('2026-11-27T10:00:00Z')
  const morning = skyAt(when, SAMPLE_PLACE, prepared)
  const jupiter = morning.bodies.find(b => b.item.name === 'Jupiter')
  const run = fov => {
    const width = 800
    const height = 600

    return buildDrawList({ cam: camera(lookAt(jupiter.v, fov), width, height), sky: morning, prepared, layers: { ...NO_LAYERS, ground: true }, selected: null, width, height })
  }

  expect(altAzOf(jupiter.v).alt).toBeGreaterThan(20)
  expect(run(1).moons.map(m => m.name)).toEqual(['Io', 'Europa', 'Ganymede', 'Callisto'])
  expect(run(30).moons).toEqual([])
})



// EMPTY

test('a 0 by 0 size gives empty arrays', () => {
  const result = buildDrawList({ cam: camera({ az: 0, alt: 0, fov: 90 }, 0, 0), sky, prepared, layers: NO_LAYERS, selected: null, width: 0, height: 0 })

  for (const key of ['lines', 'borders', 'grid', 'stars', 'bodies', 'deep', 'compass', 'moons', 'labels', 'hits']) expect(result[key]).toEqual([])
  expect(result.ring).toBe(null)
})



// MOON LABELS

test('Jupiter\'s moon labels never overlap each other, Jupiter\'s label or Jupiter itself', () => {
  const when = new Date('2026-11-27T10:00:00Z')
  const morning = skyAt(when, SAMPLE_PLACE, prepared)
  const jupiter = morning.bodies.find(b => b.item.name === 'Jupiter')
  const boxOf = label => [label.x - 3, label.y - 13, label.x + label.w + 3, label.y + 4]
  const crosses = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]

  for (const fov of [1.09, 0.6, 0.3]) {
    const width = 1280
    const height = 800
    const result = buildDrawList({ cam: camera(lookAt(jupiter.v, fov), width, height), sky: morning, prepared, layers: { ...NO_LAYERS, ground: true, planets: true, labels: true }, selected: null, width, height })
    const disc = result.bodies.find(b => b.item.name === 'Jupiter')
    const r = Math.max(11, disc.radiusPx * 1.4)
    const planet = [disc.x - r, disc.y - r, disc.x + r, disc.y + r]
    const moons = result.labels.filter(label => label.style === 'moon')
    const others = result.labels.filter(label => label.style !== 'moon').map(boxOf)

    expect(moons.length).toBeGreaterThan(0)

    moons.forEach((label, i) => {
      const box = boxOf(label)

      expect(crosses(box, planet)).toBe(false)
      expect(others.some(other => crosses(box, other))).toBe(false)
      expect(moons.slice(i + 1).some(other => crosses(box, boxOf(other)))).toBe(false)
    })
  }
})



// THE CHOSEN OBJECT

test('a faint deep object you picked is drawn even past the magnitude limit', () => {
  const m57 = sky.deep.find(entry => entry.item.id === 'M57')
  const view = lookAt(m57.v, 50)
  const without = list({ view, layers: { deep: true } })
  const chosen = list({ view, layers: { deep: true, labels: true }, selected: m57.item })

  expect(without.deep.map(entry => entry.item.id)).not.toContain('M57')
  expect(chosen.deep.map(entry => entry.item.id)).toContain('M57')
  expect(chosen.labels.every(label => Number.isFinite(label.rank))).toBe(true)
})

test('the reserved bands are parameters', () => {
  const label = { x: 100, y: 50, w: 60, text: 'Near the top', rank: 0, style: 'star' }

  expect(thinLabels([label], 800, 600)).toEqual([])
  expect(thinLabels([label], 800, 600, [], { top: 10, bottom: 10 }).map(one => one.text)).toEqual(['Near the top'])
})



// GROWING AS YOU ZOOM

test('stars and deep sky grow as you zoom in, up to a limit', () => {
  expect(starBoost(10)).toBeGreaterThan(starBoost(90))
  expect(starBoost(0.1)).toBe(2.4)
  expect(starBoost(200)).toBe(0.8)

  const m31 = sky.deep.find(entry => entry.item.id === 'M31')
  const wide = list({ view: lookAt(m31.v, 70), layers: { deep: true } }).deep.find(entry => entry.item.id === 'M31')
  const close = list({ view: lookAt(m31.v, 20), layers: { deep: true } }).deep.find(entry => entry.item.id === 'M31')

  expect(close.half).toBeGreaterThan(wide.half)
  expect(close.half).toBeLessThanOrEqual(22)
})

test('the selection marker fits around what you picked', () => {
  const jupiter = body('Jupiter')
  const near = list({ view: lookAt(jupiter.v, 30), layers: { planets: true }, selected: jupiter.item })
  const close = list({ view: lookAt(jupiter.v, 0.2), layers: { planets: true }, selected: jupiter.item })

  expect(near.ring.size).toBeGreaterThanOrEqual(14)
  expect(close.ring.size).toBeGreaterThan(close.bodies.find(entry => entry.item.id === 'Jupiter').radiusPx)
})



// LABELS OFF

test('turning Labels off hides every label, constellation names too', () => {
  const view = { az: 180, alt: 40, fov: 100 }
  const on = list({ view, layers: { names: true, planets: true, labels: true, lines: true } })
  const off = list({ view, layers: { names: true, planets: true, labels: false, lines: true } })

  expect(on.labels.some(label => label.style === 'shape')).toBe(true)
  expect(off.labels).toEqual([])
})
