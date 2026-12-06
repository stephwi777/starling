import { circleRadius } from '../print/projections.js'
import { altAzOf, project } from './view.js'
import { groundAt } from './horizon.js'
import { starItem } from './skyAt.js'



// SETTINGS

const RAD = Math.PI / 180
const DEEP_WIDE_FOV = 130
const DEEP_FULL_FOV = 75
const DEEP_WIDE_MAG = 4.5
const MOONS_FOV = 2
const JUPITER_ROOM = 1.4
const JUPITER_SMALLEST = 11
const COMPANION_SIZE = 0.55
const FAINTEST = 0.2
const FADE_MAGS = 1.2
const COMPANION_GLOW = 0.7

const COMPASS = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]]

const defaultMeasure = text => text.length * 7.2



// HELPERS

export function starTint(bv) {
  if (bv < -0.05) return 'icy'
  if (bv < 0.25) return 'blue'
  if (bv < 0.45) return 'white'
  if (bv < 0.75) return 'cream'
  if (bv < 1.1) return 'warm'
  if (bv < 1.45) return 'orange'

  return 'red'
}

function fovOf(cam, width) {
  return 4 * Math.atan(width / (4 * cam.scale)) / RAD
}

function pointAt(az, alt) {
  return [Math.cos(alt * RAD) * Math.cos(az * RAD), Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD)]
}

function underGround(v) {
  const { alt, az } = altAzOf(v)

  return groundAt(az, alt)
}

function onScreen(p, width, height, margin) {
  return p && p[0] >= -margin && p[0] <= width + margin && p[1] >= -margin && p[1] <= height + margin
}

function trace(cam, vectors, behind) {
  const strokes = []
  let points = []

  for (const v of vectors) {
    const p = project(cam, v)

    if (!p || p[2] < behind) {
      if (points.length) strokes.push({ points })
      points = []
      continue
    }

    points.push([p[0], p[1]])
  }

  if (points.length) strokes.push({ points })

  return strokes
}

function eastOf(v, degrees) {
  const length = Math.hypot(v[0], v[1])

  if (length < 1e-6) return null

  const east = [-v[1] / length, v[0] / length, 0]
  const angle = degrees * RAD

  return v.map((c, i) => c * Math.cos(angle) + east[i] * Math.sin(angle))
}

function starAlpha(mag, limit) {
  return FAINTEST + (1 - FAINTEST) * Math.max(0, Math.min(1, (limit - mag) / FADE_MAGS))
}

export function starBoost(fov) {
  return Math.max(0.8, Math.min(2.4, (90 / fov) ** 0.35))
}

function deepHalf(fov) {
  return Math.max(9, Math.min(22, 9 * Math.sqrt(75 / fov)))
}

function iconHalf(radiusPx) {
  return Math.max(8, radiusPx * 1.3)
}

function markerSize(item, out) {
  if (item.kind === 'body') {
    const body = out.bodies.find(entry => entry.item.id === item.id)

    return body ? Math.max(14, Math.max(body.least, iconHalf(body.radiusPx)) + 6) : 14
  }

  if (item.kind === 'deep') {
    const deep = out.deep.find(entry => entry.item.id === item.id)

    return deep ? Math.max(14, deep.half + 4, Math.min(deep.rx, 400) + 4) : 14
  }

  if (item.kind === 'shape') return 18

  return 12
}

function nameLimit(fov) {
  if (fov > 150) return 0.6
  if (fov > 95) return 1.4
  if (fov > 55) return 2.2

  return 3.2
}

function deepLimit(fov) {
  if (fov > 50) return 6
  if (fov > 25) return 8

  return 11.5
}

function deepShown(mag, fov) {
  if (fov >= DEEP_FULL_FOV) return Number.isFinite(mag) && mag < DEEP_WIDE_MAG

  return !(mag > deepLimit(fov))
}

function vectorOf(item, sky, prepared) {
  if (item.kind === 'body') return sky.bodies.find(b => b.item === item || b.item.id === item.id)?.v
  if (item.kind === 'shape') return sky.shapes.find(s => s.item === item || s.item.id === item.id)?.label
  if (item.kind === 'deep') return sky.deep.find(d => d.item === item || d.item.id === item.id)?.v

  const index = prepared.stars.hip.indexOf(item.object.hip)

  if (index < 0) return undefined

  return [sky.stars[index * 3], sky.stars[index * 3 + 1], sky.stars[index * 3 + 2]]
}



// LABEL THINNING

export function thinLabels(candidates, width, height, blocked = [], reserve = { top: 70, bottom: 84 }) {
  const boxes = [...blocked]
  const placed = []

  const fits = (x, y, w) => {
    const box = [x - 3, y - 13, x + w + 3, y + 4]

    if (box[0] < 4 || box[2] > width - 4 || box[1] < reserve.top || box[3] > height - reserve.bottom) return null
    if (boxes.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) return null

    return box
  }

  for (const label of [...candidates].sort((a, b) => a.rank - b.rank)) {
    if (!label.tries) {
      const box = fits(label.x, label.y, label.w)

      if (box) {
        boxes.push(box)
        placed.push(label)
      }

      continue
    }

    const { tries, ...rest } = label
    const spot = tries.find(one => fits(one.x, one.y, label.w))

    if (spot) {
      boxes.push(fits(spot.x, spot.y, label.w))
      placed.push({ ...rest, x: spot.x, y: spot.y })
    }
  }

  return placed
}



// DRAW LIST

export function buildDrawList({ cam, sky, prepared, layers, selected, width, height, measure = defaultMeasure, reserve }) {
  if (!width || !height) return { lines: [], borders: [], grid: [], stars: [], bodies: [], deep: [], compass: [], moons: [], ring: null, labels: [], hits: [] }

  const fov = fovOf(cam, width)
  const hits = []
  const candidates = []
  const blocked = []
  const out = { lines: [], borders: [], grid: [], stars: [], bodies: [], deep: [], compass: [], moons: [], ring: null }

  const addLabel = (x, y, text, rank, style, center) => {
    const w = measure(text, style)

    candidates.push({ x: center ? x - w / 2 : x, y, w, text, rank, style })
  }

  if (layers.lines) {
    for (const shape of sky.shapes) {
      for (const line of shape.lines) out.lines.push(...trace(cam, line, -0.5))
    }
  }

  if (layers.borders) {
    for (const ring of sky.borders) out.borders.push(...trace(cam, ring, -0.5))
  }

  if (layers.grid) {
    for (const alt of [15, 30, 45, 60, 75]) out.grid.push(...trace(cam, Array.from({ length: 181 }, (_, i) => pointAt(i * 2, alt)), -0.6))
    for (let az = 0; az < 360; az += 30) out.grid.push(...trace(cam, Array.from({ length: 46 }, (_, i) => pointAt(az, i * 2)), -0.6))
  }


  // STARS

  const { stars } = prepared
  const limit = sky.limit + (fov < 20 ? 2 : fov < 40 ? 0.8 : 0)
  const boost = starBoost(fov)

  for (let i = 0; i < stars.mag.length; i++) {
    const mag = stars.mag[i]

    if (mag > limit) continue

    const v = [sky.stars[i * 3], sky.stars[i * 3 + 1], sky.stars[i * 3 + 2]]
    const p = project(cam, v)

    if (!onScreen(p, width, height, 10)) continue
    if (layers.ground && underGround(v)) continue

    const r = Math.max(0.7, 3.3 - 0.45 * mag) * boost
    const named = stars.named.get(stars.hip[i])
    const dot = { r, tint: starTint(stars.bv[i]), halo: mag < 1.2, alpha: starAlpha(mag, limit) * (sky.glow ?? 1) }
    const split = named && stars.companions?.has(named.hip) ? circleRadius(fov, width, named.apart / 3600) : 0
    const companion = split * 2 > 3 ? eastOf(v, named.apart / 3600) : null

    out.stars.push({ x: p[0], y: p[1], ...dot })

    if (companion) {
      const q = project(cam, companion)

      if (q) out.stars.push({ x: q[0], y: q[1], r: Math.max(0.7, r * COMPANION_SIZE), tint: dot.tint, halo: false, alpha: dot.alpha * COMPANION_GLOW })
    }

    if (named) {
      hits.push({ x: p[0], y: p[1], r: Math.max(14, r + 10), item: starItem(prepared, i) })
      if (layers.labels && mag < nameLimit(fov)) addLabel(p[0] + r + 5, p[1] + 4, named.id, 2 + mag, 'star')
    } else if (fov < 50) {
      hits.push({ x: p[0], y: p[1], r: Math.max(10, r + 6), item: starItem(prepared, i) })
    }
  }


  // DEEP SKY

  const chosenDeep = selected?.kind === 'deep' ? selected.id : null

  if (layers.deep && (fov < DEEP_WIDE_FOV || chosenDeep)) {
    for (const { item, v } of sky.deep) {
      const { object } = item
      const chosen = item.id === chosenDeep

      if (!chosen && (fov >= DEEP_WIDE_FOV || !deepShown(object.mag, fov))) continue

      const p = project(cam, v)

      if (!onScreen(p, width, height, 0)) continue
      if (layers.ground && underGround(v)) continue

      const rx = object.size ? circleRadius(fov, width, object.size[0] / 60) : 0
      const ry = object.size ? circleRadius(fov, width, object.size[1] / 60) : 0

      out.deep.push({ x: p[0], y: p[1], item, rx, ry, half: deepHalf(fov) })
      hits.push({ x: p[0], y: p[1], r: 16, item })

      if (layers.labels) addLabel(p[0] + 11, p[1] + 4, object.name && fov < 45 ? `${object.id} ${object.name}` : object.id, 4 + (Number.isFinite(object.mag) ? object.mag : 12) / 10, 'deep')
    }
  }


  // BODIES

  const jupiter = sky.bodies.find(entry => entry.item.name === 'Jupiter')
  const jupiterAt = jupiter && project(cam, jupiter.v)
  const moonsShown = fov < MOONS_FOV && onScreen(jupiterAt, width, height, 0) && !(layers.ground && underGround(jupiter.v))
  const jupiterRoom = jupiter ? Math.max(JUPITER_SMALLEST, circleRadius(fov, width, jupiter.sizeDeg) * JUPITER_ROOM) : 0

  for (const entry of sky.bodies) {
    const { item } = entry
    const kind = item.object.kind
    const p = project(cam, entry.v)

    if (!p) continue

    const { alt } = altAzOf(entry.v)

    if (kind === 'sun' && alt < -1) continue
    if (layers.ground && underGround(entry.v)) continue
    if (kind === 'planet' && !layers.planets) continue
    if (item.name === 'Neptune' && fov > 60) continue
    if (item.name === 'Uranus' && fov > 90) continue

    out.bodies.push({ x: p[0], y: p[1], item, radiusPx: circleRadius(fov, width, entry.sizeDeg), least: 8 * Math.max(1, Math.min(2, (90 / fov) ** 0.3)) })
    hits.push({ x: p[0], y: p[1], r: (kind === 'moon' ? 18 : 16) + 6, item })

    const beside = entry === jupiter && moonsShown ? jupiterRoom + 4 : kind === 'moon' ? 20 : 11

    if (layers.labels) addLabel(p[0] + beside, p[1] + 5, item.name, 0, 'planet')
  }


  // JUPITER'S MOONS

  if (moonsShown) {
    blocked.push([jupiterAt[0] - jupiterRoom, jupiterAt[1] - jupiterRoom, jupiterAt[0] + jupiterRoom, jupiterAt[1] + jupiterRoom])

    for (const moon of sky.jupiterMoons) {
      const p = project(cam, moon.v)

      if (!p) continue

      out.moons.push({ x: p[0], y: p[1], name: moon.name })

      if (layers.labels) {
        const w = measure(moon.name, 'moon')
        const left = p[0] - w / 2

        candidates.push({ x: left, y: p[1] - 7, w, text: moon.name, rank: 0.5, style: 'moon', tries: [{ x: left, y: p[1] - 7 }, { x: left, y: p[1] + 15 }, { x: p[0] + 6, y: p[1] + 4 }, { x: p[0] - w - 6, y: p[1] + 4 }] })
      }
    }
  }


  // CONSTELLATION NAMES

  if (layers.names) {
    for (const shape of sky.shapes) {
      const p = project(cam, shape.label)

      if (!p || p[2] < -0.3) continue
      if (!onScreen(p, width, height, 0)) continue
      if (layers.ground && underGround(shape.label)) continue

      const { rank } = shape.item.object

      if (fov > 150 && rank > 1) continue

      hits.push({ x: p[0], y: p[1], r: 26, item: shape.item })
      if (layers.labels) addLabel(p[0], p[1], shape.item.name, 1.5 + rank, 'shape', true)
    }
  }


  // COMPASS AND RING

  for (const [letter, az] of COMPASS) {
    const p = project(cam, pointAt(az, -2.6))

    if (!p || p[2] < -0.4) continue

    out.compass.push({ x: p[0], y: p[1], letter, main: letter.length === 1 })
  }

  if (selected) {
    const v = vectorOf(selected, sky, prepared)
    const p = v && project(cam, v)

    if (p) out.ring = { x: p[0], y: p[1], size: markerSize(selected, out) }
  }

  return { ...out, labels: thinLabels(candidates, width, height, blocked, reserve), hits }
}
