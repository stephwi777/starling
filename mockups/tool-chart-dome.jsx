import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import RAW_STARS from '../data/raw/stars.6.json'
import MILKY_WAY from '../data/raw/mw.json'
import { CONSTELLATIONS } from '../src/sky/catalog/constellations.js'
import { STARS } from '../src/sky/catalog/stars.js'
import { DEEP_SKY } from '../src/sky/catalog/deepSky.js'
import { MOON, PLANETS } from '../src/sky/catalog/planets.js'
import { HINTS } from '../src/sky/catalog/hints.js'
import SkyIcon from '../src/components/sky-icons/SkyIcon.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const STATE = params.get('state') ?? 'night'
const GROUND = params.get('ground') ?? 'snow'
const MODE = params.get('mode') ?? 'hobbyist'

if (params.get('light') === 'red') document.documentElement.dataset.light = 'red'

const PLACE = { latitude: 38.63, longitude: -90.2, name: 'St. Louis' }
const OBSERVER = new Astronomy.Observer(PLACE.latitude, PLACE.longitude, 0)
const ZONE = 'America/Chicago'
const NIGHT_TIME = Date.UTC(2026, 10, 27, 3, 40)
const DUSK_TIME = Date.UTC(2026, 10, 26, 23, 20)
const NARROW = innerWidth < 760

const START_VIEWS = {
  night: { az: 180, alt: NARROW ? 52 : 32, fov: NARROW ? 84 : 118 },
  dusk: { az: 240, alt: NARROW ? 48 : 26, fov: NARROW ? 84 : 118 },
  whole: { az: 180, alt: 90, fov: NARROW ? 184 : 200 },
  card: { az: 214, alt: NARROW ? 22 : 47, fov: NARROW ? 70 : 90 },
  east: { az: 88, alt: NARROW ? 48 : 28, fov: NARROW ? 84 : 118 },
}

const GEAR_SETUPS = [
  { id: 'b735', name: 'Binoculars 7×35', field: 8, power: 7 },
  { id: 'b1050', name: 'Binoculars 10×50', field: 6.5, power: 10 },
  { id: 'b1570', name: 'Binoculars 15×70', field: 4.4, power: 15 },
  { id: 't25', name: 'Telescope 1200mm + 25mm eyepiece', field: 52 / 48, power: 48 },
  { id: 't10', name: 'Telescope 1200mm + 10mm eyepiece', field: 52 / 120, power: 120 },
]



// MATH

const RAD = Math.PI / 180

function mixHex(a, b, amount) {
  const pa = hexToRgb(a)
  const pb = hexToRgb(b)

  return pa.map((value, i) => Math.round(value + (pb[i] - value) * amount))
}

function hexToRgb(hex) {
  const clean = hex.trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16))
}

function rgb(color, alpha = 1) {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`
}

function horizonVector(raHours, dec, lst) {
  const hourAngle = (lst - raHours) * 15 * RAD
  const lat = PLACE.latitude * RAD
  const d = dec * RAD
  const x = Math.cos(d) * Math.cos(hourAngle)
  const y = Math.cos(d) * Math.sin(hourAngle)
  const z = Math.sin(d)

  return [Math.cos(lat) * z - Math.sin(lat) * x, -y, Math.sin(lat) * z + Math.cos(lat) * x]
}

function altAz(vector) {
  return {
    alt: Math.asin(Math.max(-1, Math.min(1, vector[2]))) / RAD,
    az: (Math.atan2(vector[1], vector[0]) / RAD + 360) % 360,
  }
}

function localSidereal(time) {
  return (Astronomy.SiderealTime(new Date(time)) + PLACE.longitude / 15 + 48) % 24
}

function camera(view, width, height) {
  const az = view.az * RAD
  const alt = view.alt * RAD
  const forward = [Math.cos(alt) * Math.cos(az), Math.cos(alt) * Math.sin(az), Math.sin(alt)]
  const right = [-Math.sin(az), Math.cos(az), 0]
  const up = [-Math.sin(alt) * Math.cos(az), -Math.sin(alt) * Math.sin(az), Math.cos(alt)]
  const scale = (width / 2) / (2 * Math.tan((view.fov / 4) * RAD))

  return { forward, right, up, scale, cx: width / 2, cy: height / 2 }
}

function project(cam, v) {
  const x = v[0] * cam.right[0] + v[1] * cam.right[1] + v[2] * cam.right[2]
  const y = v[0] * cam.up[0] + v[1] * cam.up[1] + v[2] * cam.up[2]
  const z = v[0] * cam.forward[0] + v[1] * cam.forward[1] + v[2] * cam.forward[2]

  if (z < -0.75) return null

  const s = 2 / (1 + z)

  return [cam.cx + cam.scale * s * x, cam.cy - cam.scale * s * y, z]
}

function unproject(cam, px, py) {
  const x = (px - cam.cx) / cam.scale
  const y = (cam.cy - py) / cam.scale
  const r2 = x * x + y * y
  const k = 4 / (4 + r2)
  const z = (4 - r2) / (4 + r2)
  const lx = x * k
  const ly = y * k

  return [0, 1, 2].map(i => lx * cam.right[i] + ly * cam.up[i] + z * cam.forward[i])
}

function compassWord(az) {
  const words = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']

  return words[Math.round(az / 45) % 8]
}

function shortCompass(az) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(az / 45) % 8]
}

function clock(time) {
  return new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: ZONE }).replace(' ', '').toLowerCase()
}



// HORIZON

function hillHeights() {
  const far = new Float32Array(720)
  const near = new Float32Array(720)

  for (let i = 0; i < 720; i++) {
    const a = (i / 2) * RAD
    far[i] = Math.max(0.5, 2.4 + 1.5 * Math.sin(a * 3 + 0.4) + 0.9 * Math.sin(a * 7 + 1.1) + 0.45 * Math.sin(a * 13 + 2.2))
    near[i] = Math.max(0.2, 0.9 + 0.6 * Math.sin(a * 2 + 0.5) + 0.35 * Math.sin(a * 5 + 1.3))
  }

  return { far, near }
}

const HILLS = hillHeights()

const PINES = [
  { az: 12, h: 6, w: 2.1 }, { az: 16.5, h: 4.2, w: 1.5 }, { az: 96, h: 5, w: 1.8 },
  { az: 150, h: 6.6, w: 2.3 }, { az: 155, h: 4.4, w: 1.6 }, { az: 208, h: 4, w: 1.4 },
  { az: 262, h: 6.2, w: 2.2 }, { az: 267, h: 4.6, w: 1.6 }, { az: 271, h: 3.6, w: 1.3 }, { az: 318, h: 5.4, w: 1.9 },
]

function heightAt(table, az) {
  const x = ((az % 360) + 360) % 360 * 2
  const i = Math.floor(x) % 720
  const f = x - Math.floor(x)

  return table[i] * (1 - f) + table[(i + 1) % 720] * f
}

function groundAt(az, alt) {
  if (alt > 9) return null
  if (alt < heightAt(HILLS.near, az)) return 'near'

  for (const pine of PINES) {
    let d = Math.abs(az - pine.az)
    if (d > 180) d = 360 - d
    const base = HILLS.near[Math.floor(pine.az * 2) % 720] - 0.3
    const rel = (alt - base) / pine.h

    if (rel >= 0 && rel <= 1) {
      const top = 1 - rel
      const tier = rel < 0.12 ? -1 : ((rel - 0.12) / 0.88 * 3) % 1
      const width = tier < 0 ? pine.w * 0.14 : pine.w * (0.35 + 0.65 * top) * (1 - tier * 0.55)
      if (d < width) return 'pine'
    }
  }

  if (alt < heightAt(HILLS.far, az)) return 'far'

  return null
}



// MILKY WAY

function milkyWayTexture() {
  const width = 720
  const height = 360
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'rgba(255, 0, 0, 0.2)'

  for (const feature of MILKY_WAY.features) {
    for (const polygon of feature.geometry.coordinates) {
      for (const shift of [-720, 0, 720]) {
        ctx.beginPath()

        for (const ring of polygon) {
          ring.forEach(([lon, lat], i) => {
            const x = ((lon + 360) % 360) * 2
            const px = shift + (i === 0 ? x : unwrap(ring, i, x))
            const py = (90 - lat) * 2
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          })
          ctx.closePath()
        }

        ctx.fill('evenodd')
      }
    }
  }

  return { data: ctx.getImageData(0, 0, width, height).data, width, height }
}

let unwrapState = { x: 0 }

function unwrap(ring, i, x) {
  if (i === 1) unwrapState.x = ((ring[0][0] + 360) % 360) * 2
  let next = x

  while (next - unwrapState.x > 360) next -= 720
  while (unwrapState.x - next > 360) next += 720
  unwrapState.x = next

  return next
}

const MW_TEXTURE = milkyWayTexture()

function milkyWayLevel(raDeg, dec) {
  const x = Math.floor(((raDeg % 360) + 360) % 360 * 2) % MW_TEXTURE.width
  const y = Math.min(MW_TEXTURE.height - 1, Math.max(0, Math.floor((90 - dec) * 2)))

  return Math.round(MW_TEXTURE.data[(y * MW_TEXTURE.width + x) * 4 + 3] / 51)
}



// SKY AT A TIME

const STAR_NAMES = new Map(STARS.map(star => [star.hip, star]))

const BRIGHT_STARS = RAW_STARS.features.map(feature => ({
  ra: ((feature.geometry.coordinates[0] + 360) % 360) / 15,
  dec: feature.geometry.coordinates[1],
  mag: feature.properties.mag,
  bv: parseFloat(feature.properties.bv) || 0.6,
  named: STAR_NAMES.get(feature.id),
}))

const BODIES = [MOON, ...PLANETS.filter(planet => planet.name !== 'Pluto'), { name: 'Sun', kind: 'sun', body: 'Sun', hint: 'Never look at the Sun.' }]

function skyAt(time) {
  const lst = localSidereal(time)
  const date = new Date(time)
  const stars = BRIGHT_STARS.map(star => ({ ...star, v: horizonVector(star.ra, star.dec, lst) }))
  const lines = CONSTELLATIONS.map(con => ({
    con,
    label: horizonVector(con.ra, con.dec, lst),
    lines: con.lines.map(line => line.map(([ra, dec]) => horizonVector(ra, dec, lst))),
  }))
  const deep = DEEP_SKY.map(object => ({ object, v: horizonVector(object.ra, object.dec, lst) }))
  const bodies = BODIES.map(body => {
    const eq = Astronomy.Equator(body.body, date, OBSERVER, true, true)
    const mag = body.kind === 'sun' ? -26.7 : Astronomy.Illumination(body.body, date).mag

    return { body, ra: eq.ra, dec: eq.dec, dist: eq.dist, mag, v: horizonVector(eq.ra, eq.dec, lst) }
  })
  const sun = altAz(bodies.find(b => b.body.kind === 'sun').v)
  const moon = bodies.find(b => b.body.kind === 'moon')
  const moonAlt = altAz(moon.v).alt
  const moonLight = moonAlt > 0 ? Astronomy.Illumination('Moon', date).phase_fraction : 0
  const limit = sun.alt > -6 ? 1.5 : sun.alt > -12 ? 3 : moonLight > 0.6 ? 4.6 : moonLight > 0.3 ? 5.3 : 6.2

  return { time, lst, stars, lines, deep, bodies, sun, limit, moonPhase: Astronomy.MoonPhase(date) }
}



// COLORS

function readColors() {
  const style = getComputedStyle(document.documentElement)
  const token = name => style.getPropertyValue(name).trim()

  return {
    token,
    night: [token('--clear-top'), token('--clear-middle'), token('--clear-low')],
    dusk: [token('--dusk-top'), token('--dusk-middle'), token('--dusk-low')],
    lilac: token('--lilac'),
    farHills: token('--far-hills'),
    snow: GROUND === 'snow' ? token('--snow-shade') : token('--horizon'),
    ink: token('--ink'),
    teal: hexToRgb(token('--teal')),
    mist: token('--mist'),
    frost: token('--frost'),
    beak: token('--beak'),
    bronze: hexToRgb(token('--bronze')),
    stars: {
      icy: token('--star-icy'),
      blue: token('--star-blue'),
      white: token('--frost'),
      cream: token('--star-cream'),
      warm: token('--star-warm'),
      orange: token('--star-orange'),
      red: token('--star-red'),
    },
  }
}

function bandColors(colors, sky) {
  const [top, middle, low] = sky.sun.alt > -12 ? colors.dusk : colors.night

  return [
    hexToRgb(top),
    mixHex(top, middle, 0.5),
    hexToRgb(middle),
    mixHex(middle, low, 0.5),
    hexToRgb(low),
  ]
}

function starColor(colors, bv) {
  if (bv < -0.05) return colors.stars.icy
  if (bv < 0.25) return colors.stars.blue
  if (bv < 0.45) return colors.stars.white
  if (bv < 0.75) return colors.stars.cream
  if (bv < 1.1) return colors.stars.warm
  if (bv < 1.45) return colors.stars.orange

  return colors.stars.red
}



// BACKGROUND

function paintBackground(cam, sky, colors, layers, width, height, step) {
  const w = Math.ceil(width / step)
  const h = Math.ceil(height / step)
  const skyImage = new ImageData(w, h)
  const groundImage = new ImageData(w, h)
  const bands = bandColors(colors, sky)
  const lilac = hexToRgb(colors.lilac)
  const ground = { near: hexToRgb(colors.snow), far: hexToRgb(colors.farHills), pine: hexToRgb(colors.ink) }
  const dusk = sky.sun.alt > -12
  const glow = dusk ? 14 * Math.min(1, (sky.sun.alt + 12) / 8 + 0.3) : 0
  const lat = PLACE.latitude * RAD
  const sinLat = Math.sin(lat)
  const cosLat = Math.cos(lat)
  const showMilkyWay = layers.milkyWay && sky.sun.alt < -14

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const v = unproject(cam, i * step + step / 2, j * step + step / 2)
      const alt = Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD
      const az = (Math.atan2(v[1], v[0]) / RAD + 360) % 360
      const index = (j * w + i) * 4
      let lifted = alt

      if (glow) {
        const away = Math.cos((az - sky.sun.az) * RAD)
        lifted = alt - glow * (away + 1) / 2
      }

      const band = lifted > 52 ? 0 : lifted > 30 ? 1 : lifted > 14 ? 2 : lifted > 5 ? 3 : 4
      let color = bands[band]

      if (showMilkyWay && alt > 0) {
        const sinDec = sinLat * v[2] + cosLat * v[0]
        const dec = Math.asin(sinDec) / RAD
        const hourAngle = Math.atan2(-v[1], cosLat * v[2] - sinLat * v[0]) / RAD
        const level = milkyWayLevel(sky.lst * 15 - hourAngle, dec)

        if (level) color = color.map((value, k) => Math.round(value + (lilac[k] - value) * Math.min(level, 4) * 0.05))
      }

      skyImage.data[index] = color[0]
      skyImage.data[index + 1] = color[1]
      skyImage.data[index + 2] = color[2]
      skyImage.data[index + 3] = 255

      const part = groundAt(az, alt)

      if (part) {
        const fill = ground[part]
        groundImage.data[index] = fill[0]
        groundImage.data[index + 1] = fill[1]
        groundImage.data[index + 2] = fill[2]
        groundImage.data[index + 3] = layers.ground ? 255 : 90
      }
    }
  }

  return { skyImage, groundImage, w, h }
}



// DRAWING

function drawSky(canvas, view, sky, layers, selected, colors, quick) {
  const dpr = devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight

  if (canvas.width !== Math.round(width * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }

  const ctx = canvas.getContext('2d')
  const cam = camera(view, width, height)
  const step = quick ? 3 : 1
  const background = paintBackground(cam, sky, colors, layers, width, height, step)
  const layer = document.createElement('canvas')
  layer.width = background.w
  layer.height = background.h
  const layerCtx = layer.getContext('2d')
  const hits = []
  const labels = []

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = true
  layerCtx.putImageData(background.skyImage, 0, 0)
  ctx.drawImage(layer, 0, 0, background.w * step, background.h * step)

  if (layers.grid) drawGrid(ctx, cam, colors)

  if (layers.lines) {
    ctx.lineWidth = 1.3
    ctx.lineCap = 'round'
    ctx.strokeStyle = rgb(colors.teal, 0.55)

    for (const shape of sky.lines) {
      for (const line of shape.lines) {
        ctx.beginPath()
        let pen = false

        for (const v of line) {
          const p = project(cam, v)
          if (!p || p[2] < -0.5) {
            pen = false
            continue
          }
          if (pen) ctx.lineTo(p[0], p[1])
          else ctx.moveTo(p[0], p[1])
          pen = true
        }

        ctx.stroke()
      }
    }
  }

  const sizeBoost = Math.max(0.8, Math.min(1.6, 90 / view.fov))

  for (const star of sky.stars) {
    if (star.mag > sky.limit + (view.fov < 20 ? 2 : view.fov < 40 ? 0.8 : 0)) continue
    const p = project(cam, star.v)
    if (!p || p[0] < -10 || p[0] > width + 10 || p[1] < -10 || p[1] > height + 10) continue
    const { alt, az } = altAz(star.v)
    if (layers.ground && groundAt(az, alt)) continue
    const r = Math.max(0.7, (3.3 - star.mag * 0.45)) * sizeBoost
    const color = starColor(colors, star.bv)

    if (star.mag < 1.2) {
      const halo = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.5)
      halo.addColorStop(0, color + '55')
      halo.addColorStop(1, color + '00')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(p[0], p[1], r * 4.5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalAlpha = star.mag > sky.limit - 0.8 ? 0.6 : 1
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(p[0], p[1], r, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    if (star.named) {
      hits.push({ x: p[0], y: p[1], r: Math.max(14, r + 10), item: { kind: 'star', star, data: star.named } })
      const nameLimit = view.fov > 150 ? 0.6 : view.fov > 95 ? 1.4 : view.fov > 55 ? 2.2 : 3.2
      if (layers.labels && star.mag < nameLimit) labels.push({ x: p[0] + r + 5, y: p[1] + 4, text: star.named.id, rank: 2 + star.mag, font: '700 12.5px Nunito', color: colors.mist })
    } else if (view.fov < 50) {
      hits.push({ x: p[0], y: p[1], r: Math.max(10, r + 6), item: { kind: 'faint', star } })
    }
  }

  if (layers.deep && view.fov < 75) drawDeep(ctx, cam, sky, colors, layers, view, hits, labels, width, height)

  for (const body of sky.bodies) {
    const p = project(cam, body.v)
    if (!p) continue
    const { alt, az } = altAz(body.v)
    const hidden = layers.ground && groundAt(az, alt)
    if (hidden && body.body.kind !== 'sun') continue
    if (body.body.kind === 'sun' && alt < -1) continue
    if (body.body.name === 'Neptune' && view.fov > 60) continue
    if (body.body.name === 'Uranus' && view.fov > 90) continue
    drawBody(ctx, body, p, view, colors, sky)
    const r = body.body.kind === 'moon' ? 18 : 16
    hits.push({ x: p[0], y: p[1], r: r + 6, item: { kind: 'body', body } })
    if (layers.labels) labels.push({ x: p[0] + (body.body.kind === 'moon' ? 20 : 11), y: p[1] + 5, text: body.body.name, rank: 0, font: '800 15px Nunito', color: colors.frost })
  }

  if (layers.names) {
    for (const shape of sky.lines) {
      const p = project(cam, shape.label)
      if (!p || p[2] < -0.3) continue
      const { alt, az } = altAz(shape.label)
      if (layers.ground && groundAt(az, alt)) continue
      if (view.fov > 150 && shape.con.rank > 1) continue
      hits.push({ x: p[0], y: p[1], r: 26, item: { kind: 'shape', con: shape.con } })
      labels.push({ x: p[0], y: p[1], text: shape.con.id, rank: 1.5 + shape.con.rank, font: '600 13.5px Nunito', color: rgb(colors.teal, 0.95), center: true })
    }
  }

  if (selected) drawRing(ctx, cam, selected, colors)

  layerCtx.clearRect(0, 0, layer.width, layer.height)
  layerCtx.putImageData(background.groundImage, 0, 0)
  ctx.drawImage(layer, 0, 0, background.w * step, background.h * step)

  if (!layers.ground) drawHorizonLine(ctx, cam, colors)

  if (layers.gear) {
    const spot = selected && project(cam, selected.v)
    drawGearCircle(ctx, cam, layers.gear, colors, width, height, spot ? spot[0] : cam.cx, spot ? spot[1] : cam.cy)
  }

  drawCompass(ctx, cam, colors)
  placeLabels(ctx, labels, width, height)

  return hits
}

function drawBody(ctx, body, p, view, colors, sky) {
  const kind = body.body.kind

  if (kind === 'moon') {
    const r = Math.max(9, Math.min(40, 9 * 60 / view.fov))
    const halo = ctx.createRadialGradient(p[0], p[1], r, p[0], p[1], r * 3.2)
    halo.addColorStop(0, colors.token('--moon') + '40')
    halo.addColorStop(1, colors.token('--moon') + '00')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(p[0], p[1], r * 3.2, 0, Math.PI * 2)
    ctx.fill()
    drawMoonPhase(ctx, p[0], p[1], r, sky.moonPhase, colors)
    return
  }

  if (kind === 'sun') {
    ctx.fillStyle = colors.beak
    ctx.beginPath()
    ctx.arc(p[0], p[1], 11, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  const zoomed = view.fov < 6
  const r = zoomed ? 60 : Math.max(3.2, Math.min(7, 4.6 - body.mag * 0.7))
  const color = colors.token(body.body.color) || colors.frost

  ctx.fillStyle = color + '44'
  ctx.beginPath()
  ctx.arc(p[0], p[1], r * 2.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(p[0], p[1], r, 0, Math.PI * 2)
  ctx.fill()

  if (body.body.name === 'Saturn') {
    ctx.strokeStyle = colors.token('--bronze')
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.ellipse(p[0], p[1], r * 2.1, r * 0.7, -0.25, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawMoonPhase(ctx, x, y, r, phase, colors) {
  const lit = colors.token('--moon')
  const dark = colors.token('--moon-dark')
  const angle = phase * RAD
  const k = Math.cos(angle)
  const waxing = phase < 180

  ctx.fillStyle = dark
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = lit
  ctx.beginPath()
  ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing)
  ctx.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k < 0) === waxing ? !waxing : waxing)
  ctx.fill()
}

function drawDeep(ctx, cam, sky, colors, layers, view, hits, labels, width, height) {
  const lilac = colors.token('--lilac')
  const limit = view.fov > 50 ? 6 : view.fov > 25 ? 8 : 11.5

  for (const { object, v } of sky.deep) {
    if (object.mag > limit) continue
    const p = project(cam, v)
    if (!p || p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) continue
    const { alt, az } = altAz(v)
    if (layers.ground && groundAt(az, alt)) continue

    ctx.strokeStyle = lilac
    ctx.fillStyle = lilac
    ctx.lineWidth = 1.5
    const trueRx = object.size ? 2 * cam.scale * Math.tan((object.size[0] / 60 / 4) * RAD) : 0
    const trueRy = object.size ? 2 * cam.scale * Math.tan((object.size[1] / 60 / 4) * RAD) : 0

    if (trueRx > 10) {
      ctx.globalAlpha = 0.22
      ctx.beginPath()
      ctx.ellipse(p[0], p[1], trueRx, trueRy, object.kind === 'galaxy' ? -0.6 : 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 0.8
      ctx.setLineDash([4, 5])
      ctx.stroke()
      ctx.setLineDash([])
      ctx.globalAlpha = 1
    } else if (object.kind === 'galaxy') {
      ctx.beginPath()
      ctx.ellipse(p[0], p[1], 8, 3.6, -0.5, 0, Math.PI * 2)
      ctx.stroke()
    } else if (object.kind === 'cluster') {
      for (let k = 0; k < 8; k++) {
        ctx.beginPath()
        ctx.arc(p[0] + Math.cos(k * Math.PI / 4) * 6.5, p[1] + Math.sin(k * Math.PI / 4) * 6.5, 1.1, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (object.kind === 'globular') {
      ctx.beginPath()
      ctx.arc(p[0], p[1], 6, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.roundRect(p[0] - 6, p[1] - 6, 12, 12, 4)
      ctx.stroke()
    }

    hits.push({ x: p[0], y: p[1], r: 16, item: { kind: 'deep', object } })
    if (layers.labels) labels.push({ x: p[0] + 11, y: p[1] + 4, text: object.name && view.fov < 45 ? `${object.id} ${object.name}` : object.id, rank: 4 + object.mag / 10, font: '700 12px Nunito', color: lilac })
  }
}

function drawGearCircle(ctx, cam, gear, colors, width, height, x, y) {
  const radius = 2 * cam.scale * Math.tan((gear.field / 4) * RAD)

  ctx.fillStyle = rgb(hexToRgb(colors.token('--zenith')), 0.6)
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.arc(x, y, radius, 0, Math.PI * 2, true)
  ctx.fill('evenodd')
  ctx.strokeStyle = colors.token('--snow')
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.stroke()
}

function drawRing(ctx, cam, selected, colors) {
  const p = project(cam, selected.v)
  if (!p) return

  ctx.strokeStyle = colors.beak
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(p[0], p[1], 20, 0, Math.PI * 2)
  ctx.stroke()
}

function drawGrid(ctx, cam, colors) {
  ctx.strokeStyle = rgb(colors.bronze, 0.4)
  ctx.lineWidth = 1

  const path = points => {
    ctx.beginPath()
    let pen = false
    for (const [az, alt] of points) {
      const v = [Math.cos(alt * RAD) * Math.cos(az * RAD), Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD)]
      const p = project(cam, v)
      if (!p || p[2] < -0.6) {
        pen = false
        continue
      }
      if (pen) ctx.lineTo(p[0], p[1])
      else ctx.moveTo(p[0], p[1])
      pen = true
    }
    ctx.stroke()
  }

  for (const alt of [15, 30, 45, 60, 75]) path(Array.from({ length: 181 }, (_, i) => [i * 2, alt]))
  for (let az = 0; az < 360; az += 30) path(Array.from({ length: 46 }, (_, i) => [az, i * 2]))
}

function drawHorizonLine(ctx, cam, colors) {
  ctx.strokeStyle = colors.token('--snow')
  ctx.lineWidth = 2
  ctx.beginPath()
  let pen = false

  for (let az = 0; az <= 360; az += 1) {
    const p = project(cam, [Math.cos(az * RAD), Math.sin(az * RAD), 0])
    if (!p || p[2] < -0.6) {
      pen = false
      continue
    }
    if (pen) ctx.lineTo(p[0], p[1])
    else ctx.moveTo(p[0], p[1])
    pen = true
  }

  ctx.stroke()
}

function drawCompass(ctx, cam, colors) {
  const points = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]]

  ctx.textAlign = 'center'

  for (const [letter, az] of points) {
    const alt = -2.6
    const v = [Math.cos(alt * RAD) * Math.cos(az * RAD), Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD)]
    const p = project(cam, v)
    if (!p || p[2] < -0.4) continue
    const main = letter.length === 1
    ctx.font = main ? '900 22px Nunito' : '800 14px Nunito'
    ctx.fillStyle = main ? colors.beak : (GROUND === 'snow' ? colors.ink : colors.mist)
    if (main && GROUND === 'snow') {
      ctx.fillStyle = colors.ink
      ctx.beginPath()
      ctx.arc(p[0], p[1] - 7, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = colors.beak
    }
    ctx.fillText(letter, p[0], p[1] + 1)
  }

  ctx.textAlign = 'left'
}

function placeLabels(ctx, labels, width, height) {
  const boxes = []

  labels.sort((a, b) => a.rank - b.rank)

  for (const label of labels) {
    ctx.font = label.font
    const w = ctx.measureText(label.text).width
    const x = label.center ? label.x - w / 2 : label.x
    const box = [x - 3, label.y - 13, x + w + 3, label.y + 4]
    if (box[0] < 4 || box[2] > width - 4 || box[1] < 70 || box[3] > height - 84) continue
    if (boxes.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue
    boxes.push(box)
    ctx.fillStyle = label.color
    ctx.fillText(label.text, x, label.y)
  }
}



// OBJECT FACTS

function describe(item, sky, time) {
  if (item.kind === 'body') {
    const body = item.body.body
    return { name: body.name, kind: body.kind === 'moon' ? 'Our Moon' : body.kind === 'sun' ? 'Our star' : 'Planet', hint: body.hint, mag: item.body.mag, gear: body.gear ?? 1, v: item.body.v, ra: item.body.ra, dec: item.body.dec, dist: item.body.dist, icon: body, rise: riseSet(body.body, time) }
  }

  if (item.kind === 'star') {
    const star = item.data
    return { name: star.id, kind: `${star.tint ? star.tint[0].toUpperCase() + star.tint.slice(1) + ' star' : 'Star'} in ${star.con}`, hint: HINTS[star.id] ?? `A bright star in ${star.con}.`, mag: star.mag, gear: 1, v: item.star.v, ra: star.ra, dec: star.dec, icon: { kind: 'star', tint: star.tint, mag: star.mag }, rise: fixedRiseSet(star.ra, star.dec, time) }
  }

  if (item.kind === 'faint') {
    return { name: `Star of magnitude ${item.star.mag.toFixed(1)}`, kind: 'A faint star', hint: 'One of about 5,000 stars you can see from a dark place.', mag: item.star.mag, gear: item.star.mag > 4.5 ? 2 : 1, v: item.star.v, ra: item.star.ra, dec: item.star.dec, icon: { kind: 'star', tint: 'white', mag: item.star.mag }, rise: fixedRiseSet(item.star.ra, item.star.dec, time) }
  }

  if (item.kind === 'deep') {
    const o = item.object
    const v = sky.deep.find(d => d.object === o).v
    return { name: o.name ? `${o.name}` : o.id, kind: `${o.id} in ${o.con}`, hint: HINTS[o.id] ?? 'A faint, fuzzy patch.', mag: o.mag, gear: o.gear, v, ra: o.ra, dec: o.dec, icon: o, rise: fixedRiseSet(o.ra, o.dec, time) }
  }

  const con = item.con
  const v = sky.lines.find(l => l.con === con).label
  return { name: con.id, kind: con.english === con.id ? 'Constellation' : `Constellation: the ${con.english.toLowerCase()}`, hint: HINTS[con.id] ?? 'One of the 88 constellations.', gear: 1, v, ra: con.ra, dec: con.dec, icon: { ...con, kind: 'shape' }, rise: fixedRiseSet(con.ra, con.dec, time) }
}

function riseSet(bodyName, time) {
  const start = new Date(time - 12 * 3600e3)
  const rise = Astronomy.SearchRiseSet(bodyName, OBSERVER, 1, start, 1.5)
  const set = Astronomy.SearchRiseSet(bodyName, OBSERVER, -1, rise ? rise.date : start, 1.5)
  const high = rise ? Astronomy.SearchHourAngle(bodyName, OBSERVER, 0, rise.date) : null

  return { rise: rise?.date, high: high?.time.date, set: set?.date }
}

function fixedRiseSet(ra, dec, time) {
  Astronomy.DefineStar(Astronomy.Body.Star1, ra, dec, 1000)
  const maxAlt = 90 - Math.abs(PLACE.latitude - dec)
  const minAlt = -90 + Math.abs(PLACE.latitude + dec)
  if (minAlt > 0) return { always: true, high: Astronomy.SearchHourAngle(Astronomy.Body.Star1, OBSERVER, 0, new Date(time - 12 * 3600e3))?.time.date }
  if (maxAlt < 0) return { never: true }

  return riseSet(Astronomy.Body.Star1, time)
}

function fists(alt) {
  const count = Math.max(0, Math.round(alt / 10))
  if (alt < 4) return 'right on the horizon'
  if (alt > 80) return 'straight overhead'
  if (count <= 1) return 'about 1 fist up'

  return `about ${count} fists up`
}

function brightnessWords(mag) {
  if (mag === undefined) return 'Easy to see'
  if (mag < 0) return 'Very easy to see'
  if (mag < 2) return 'Easy to see'
  if (mag < 4) return 'Easy from a dark place'
  if (mag < 6) return 'Needs a dark sky'

  return 'Binoculars or a telescope'
}

const GEAR_WORDS = { 1: 'Just your eyes', 2: 'Binoculars', 3: 'A small telescope' }



// ICONS

function Icon({ name }) {
  const paths = {
    back: <path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
    search: <><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M15.5 15.5 L20.5 20.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></>,
    layers: <><path d="M12 4 L21 9 L12 14 L3 9 Z" fill="var(--teal)" /><path d="M5.5 13 L3 14.5 L12 19.5 L21 14.5 L18.5 13" fill="none" stroke="var(--lilac)" strokeWidth="2.4" strokeLinejoin="round" /></>,
    list: <><circle cx="5" cy="7" r="2" fill="var(--beak)" /><circle cx="5" cy="12" r="2" fill="var(--teal)" /><circle cx="5" cy="17" r="2" fill="var(--lilac)" /><path d="M10 7 H20 M10 12 H20 M10 17 H17" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></>,
  }

  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
}

function LayerIcon({ name }) {
  const icons = {
    lines: <><path d="M5 18 L11 7 L19 11 L15 19" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="5" cy="18" r="2.4" fill="var(--frost)" /><circle cx="11" cy="7" r="2.8" fill="var(--frost)" /><circle cx="19" cy="11" r="2.2" fill="var(--frost)" /><circle cx="15" cy="19" r="2" fill="var(--frost)" /></>,
    names: <><rect x="3" y="7" width="18" height="10" rx="5" fill="var(--teal)" /><path d="M7 12 H17" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" /></>,
    deep: <><ellipse cx="12" cy="12" rx="9" ry="4" fill="none" stroke="var(--lilac)" strokeWidth="2.2" transform="rotate(-25 12 12)" /><circle cx="12" cy="12" r="2.6" fill="var(--snow)" /></>,
    milkyWay: <path d="M2 17 Q8 9 13 11 Q18 13 22 6 L22 11 Q17 18 12 16 Q7 14 2 21 Z" fill="var(--lilac)" />,
    grid: <><circle cx="12" cy="12" r="9" fill="none" stroke="var(--bronze)" strokeWidth="2" /><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="var(--bronze)" strokeWidth="2" /><path d="M3 12 H21" stroke="var(--bronze)" strokeWidth="2" /></>,
    ground: <><path d="M2 16 Q7 11 12 14 Q17 10 22 14 V21 H2 Z" fill="var(--snow)" /><path d="M8 5 L11 11 H5 Z M8 8 L12 15 H4 Z" fill="var(--ink)" /></>,
    labels: <><circle cx="6" cy="15" r="2.6" fill="var(--frost)" /><path d="M11 11 H21 M11 15 H18" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" /></>,
    red: <><rect x="2" y="7" width="20" height="10" rx="5" fill="var(--zenith)" /><circle cx="16" cy="12" r="3.4" fill="var(--moon)" /></>,
    gear: <><circle cx="12" cy="12" r="8.5" fill="none" stroke="var(--snow)" strokeWidth="2.4" /><circle cx="10" cy="11" r="1.6" fill="var(--frost)" /><circle cx="14.5" cy="14" r="1.1" fill="var(--frost)" /><circle cx="13" cy="8.5" r="0.9" fill="var(--frost)" /></>,
    planets: <><circle cx="12" cy="12" r="5" fill="var(--meteor-gold)" /><ellipse cx="12" cy="12" rx="10" ry="3" fill="none" stroke="var(--bronze)" strokeWidth="1.8" transform="rotate(-15 12 12)" /></>,
  }

  return <svg viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>
}

function CompassDial({ az }) {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      <circle r="17" fill="var(--raised)" />
      <g transform={`rotate(${-az})`}>
        <path d="M0 -14 L5 0 L-5 0 Z" fill="var(--beak)" />
        <path d="M0 14 L5 0 L-5 0 Z" fill="var(--mist)" />
      </g>
    </svg>
  )
}



// PANELS

function Panel({ open, title, subtitle, icon, onClose, className = '', children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.show()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className={`panel ${className}`} aria-labelledby={`${title}-title`} onClose={onClose}>
      <div className="grabber" />
      <div className="panel-head">
        {icon}
        <div>
          <h1 id={`${title}-title`}>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button className="close" type="button" aria-label={`Close ${title}`} onClick={onClose}>✕</button>
      </div>
      {children}
    </dialog>
  )
}

function fitWords(facts, gear) {
  const size = facts.icon?.size ? Math.max(...facts.icon.size) / 60 : 0
  if (!size) return 'Fits easily'
  if (size < gear.field * 0.6) return 'Yes, with room around it'
  if (size < gear.field) return 'Just fits, edge to edge'

  return 'Too big: you’ll see part of it at a time'
}

function ObjectCard({ facts, gear, onClose, onCenter }) {
  if (!facts) return null
  const { alt, az } = altAz(facts.v)
  const rise = facts.rise
  const tonight = rise?.always ? `Up all night. Highest ${clock(rise.high)}` : rise?.never ? 'Never rises here' : [rise?.rise && `Rises ${clock(rise.rise)}`, rise?.high && `Highest ${clock(rise.high)}`, rise?.set && `Sets ${clock(rise.set)}`].filter(Boolean)

  return (
    <Panel open title={facts.name} subtitle={facts.kind} onClose={onClose} icon={<span className="well"><SkyIcon object={facts.icon} moonAngle={90} /></span>}>
      <p className="about">{facts.hint}</p>
      <dl className="facts">
        <dt>Where</dt>
        <dd>{alt > 0 ? `${compassWord(az)[0].toUpperCase() + compassWord(az).slice(1)}, ${fists(alt)}` : `Below the horizon now`}</dd>
        <dt>Tonight</dt>
        <dd>{Array.isArray(tonight) ? tonight.map(line => <div key={line}>{line}</div>) : tonight}</dd>
        <dt>Brightness</dt>
        <dd>{brightnessWords(facts.mag)}</dd>
        <dt>See it with</dt>
        <dd>{GEAR_WORDS[facts.gear] ?? GEAR_WORDS[1]}</dd>
        {gear && <><dt>In your {gear.name.split(' ')[0].toLowerCase()}</dt><dd>{fitWords(facts, gear)}</dd></>}
        {MODE === 'advanced' && (
          <>
            {facts.mag !== undefined && <><dt>Magnitude</dt><dd>{facts.mag.toFixed(2)}</dd></>}
            {facts.dist && <><dt>Distance</dt><dd>{facts.dist.toFixed(2)} AU</dd></>}
            <dt>RA / Dec</dt>
            <dd>{raText(facts.ra)} / {facts.dec.toFixed(1)}°</dd>
            <dt>Az / Alt</dt>
            <dd>{az.toFixed(1)}° / {alt.toFixed(1)}°</dd>
          </>
        )}
      </dl>
      <div className="actions">
        <button className="soft yellow" type="button" onClick={onCenter}>Center it</button>
        <button className="soft" type="button">♡ Save</button>
      </div>
    </Panel>
  )
}

function raText(ra) {
  const h = Math.floor(ra)
  const m = Math.round((ra - h) * 60)

  return `${h}h ${String(m).padStart(2, '0')}m`
}

const LAYER_TILES = [
  ['lines', 'Lines'],
  ['names', 'Names'],
  ['planets', 'Planets'],
  ['deep', 'Deep sky'],
  ['milkyWay', 'Milky Way'],
  ['grid', 'Grid'],
  ['ground', 'Ground'],
  ['labels', 'Labels'],
  ['gear', 'My gear'],
  ['red', 'Red light'],
]

function LayersPanel({ open, layers, setLayers, onClose, onGear }) {
  return (
    <Panel open={open} title="Layers" subtitle="Choose what the dome shows" onClose={onClose}>
      <div className="tiles">
        {LAYER_TILES.map(([key, label]) => (
          <button key={key} className="tile" type="button" aria-pressed={key === 'red' ? document.documentElement.dataset.light === 'red' : key === 'gear' ? Boolean(layers.gear) : layers[key] !== false} onClick={() => key === 'red' ? toggleRed() : key === 'gear' ? onGear() : setLayers({ ...layers, [key]: !layers[key] })}>
            <span className="well"><LayerIcon name={key} /></span>
            {label}
          </button>
        ))}
      </div>
    </Panel>
  )
}

function toggleRed() {
  const next = new URLSearchParams(location.search)
  if (next.get('light') === 'red') next.delete('light')
  else next.set('light', 'red')
  location.search = next.toString()
}

function NightRuler({ open, time, setTime, night, onClose }) {
  const drag = useRef(null)
  const pxPerHour = 90
  const offset = (time - night.start) / 3600e3 * pxPerHour
  const hours = Math.ceil((night.end - night.start) / 3600e3)
  const marks = [
    { time: night.sunset, label: 'Sunset', color: 'var(--bronze)' },
    { time: night.dark, label: 'Dark', color: 'var(--lilac)' },
    { time: night.moonrise, label: 'Moonrise', color: 'var(--moon)' },
    { time: night.dawn, label: 'Dawn', color: 'var(--lilac)' },
    { time: night.sunrise, label: 'Sunrise', color: 'var(--beak)' },
  ].filter(mark => mark.time)
  const first = Math.ceil(night.start / 3600e3) * 3600e3

  const down = event => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, time }
  }

  const move = event => {
    if (!drag.current) return
    const next = drag.current.time - (event.clientX - drag.current.x) / pxPerHour * 3600e3
    setTime(Math.max(night.start, Math.min(night.end, next)))
  }

  const key = event => {
    if (event.key === 'ArrowRight') setTime(Math.min(night.end, time + 15 * 60e3))
    if (event.key === 'ArrowLeft') setTime(Math.max(night.start, time - 15 * 60e3))
  }

  return (
    <Panel open={open} title="Tonight" subtitle="Drag to move through the night" onClose={onClose} className="ruler-panel">
      <div className="ruler-now">
        <strong>{clock(time)}</strong>
        <span>{time > night.sunrise - 1 ? 'Thursday morning' : 'Wednesday night'}</span>
      </div>
      <div className="ruler" role="slider" tabIndex={0} aria-label="Time on the dome" aria-valuetext={clock(time)} aria-valuemin={night.start} aria-valuemax={night.end} aria-valuenow={time} onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} onKeyDown={key}>
        <svg width={hours * pxPerHour + 600} height="92" style={{ transform: `translateX(${-offset}px)` }}>
          {Array.from({ length: hours * 4 + 4 }, (_, i) => {
            const t = first - 3600e3 + i * 15 * 60e3
            const x = (t - night.start) / 3600e3 * pxPerHour
            const whole = i % 4 === 0
            return (
              <g key={i}>
                <rect x={x - 1} y={whole ? 50 : 60} width="2" height={whole ? 22 : 12} rx="1" fill={whole ? 'var(--mist)' : 'var(--raised)'} />
                {whole && <text x={x} y="88" textAnchor="middle" fill="var(--mist)" fontSize="12" fontWeight="800" fontFamily="Nunito">{clock(t).replace(':00', '')}</text>}
              </g>
            )
          })}
          {marks.map((mark, i) => {
            const x = (mark.time - night.start) / 3600e3 * pxPerHour
            const y = i % 2 ? 36 : 16
            return (
              <g key={mark.label}>
                <circle cx={x} cy={y} r="6" fill={mark.color} />
                <text x={x + 11} y={y + 5} fill="var(--frost)" fontSize="13" fontWeight="800" fontFamily="Nunito">{mark.label} {clock(mark.time)}</text>
              </g>
            )
          })}
        </svg>
        <div className="needle" />
      </div>
      <div className="ruler-buttons">
        <button className="soft" type="button">Pick a date</button>
        <button className="soft" type="button" aria-label="Play the night">▶ Play</button>
        <button className="soft yellow" type="button" onClick={() => setTime(Math.max(night.start, Math.min(night.end, NIGHT_TIME)))}>Now</button>
      </div>
    </Panel>
  )
}

function GearPanel({ open, gear, setGear, onClose }) {
  return (
    <Panel open={open} title="My gear" subtitle="A circle shows what your gear sees" onClose={onClose}>
      <ul className="list" role="radiogroup" aria-label="Your gear">
        <li>
          <button type="button" role="radio" aria-checked={!gear} onClick={() => setGear(null)}>
            <span className="well"><LayerIcon name="labels" /></span>
            <span>No circle<small>Just zoom in and out</small></span>
          </button>
        </li>
        {GEAR_SETUPS.map(setup => (
          <li key={setup.id}>
            <button type="button" role="radio" aria-checked={gear?.id === setup.id} onClick={() => setGear(setup)}>
              <span className="well"><LayerIcon name="gear" /></span>
              <span>{setup.name}<small>{setup.power}× · shows about {setup.field.toFixed(1)}° of sky, {Math.max(1, Math.round(setup.field / 0.5))} Moon-widths</small></span>
              {gear?.id === setup.id && <span style={{ marginLeft: 'auto', color: 'var(--beak)' }}>✓</span>}
            </button>
          </li>
        ))}
      </ul>
      <button className="soft" type="button" style={{ marginTop: 14 }}>+ Add my telescope</button>
    </Panel>
  )
}

function SearchPanel({ open, onClose, onPick, sky }) {
  const [query, setQuery] = useState('')
  const all = useMemo(() => [
    ...sky.bodies.filter(b => b.body.kind !== 'sun').map(b => ({ key: b.body.name, name: b.body.name, line: b.body.kind === 'moon' ? 'Our Moon' : 'Planet', icon: b.body, item: { kind: 'body', body: b } })),
    ...sky.lines.map(l => ({ key: l.con.id, name: l.con.id, line: `Constellation: the ${l.con.english.toLowerCase()}`, icon: { ...l.con, kind: 'shape' }, item: { kind: 'shape', con: l.con } })),
    ...sky.deep.filter(d => d.object.name).map(d => ({ key: d.object.id, name: d.object.name, line: `${d.object.id} in ${d.object.con}`, icon: d.object, item: { kind: 'deep', object: d.object } })),
  ], [sky])
  const found = query ? all.filter(entry => (entry.name + entry.key).toLowerCase().includes(query.toLowerCase())).slice(0, 8) : []
  const recents = all.filter(entry => ['Saturn', 'Orion', 'M45'].includes(entry.key))

  return (
    <Panel open={open} title="Find" subtitle="Planets, stars, shapes and more" onClose={onClose}>
      <input className="search-input" type="search" placeholder="Try Saturn, Orion or M31" aria-label="Search the sky" value={query} onChange={event => setQuery(event.target.value)} />
      {query ? (
        <EntryList entries={found} onPick={onPick} />
      ) : (
        <>
          <p className="list-title">Recent</p>
          <EntryList entries={recents} onPick={onPick} />
          <p className="list-title">Browse</p>
          <ul className="list">
            {['Planets and the Moon', 'Bright stars', 'Constellations', 'Deep sky'].map(name => (
              <li key={name}><button type="button">{name}<span style={{ marginLeft: 'auto' }}>›</span></button></li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

function EntryList({ entries, onPick }) {
  return (
    <ul className="list">
      {entries.map(entry => (
        <li key={entry.key}>
          <button type="button" onClick={() => onPick(entry.item)}>
            <span className="well"><SkyIcon object={entry.icon} moonAngle={90} /></span>
            <span>{entry.name}<small>{entry.line}</small></span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function UpList({ open, onClose, onPick, sky }) {
  const visible = [
    ...sky.bodies.filter(b => b.body.kind !== 'sun').map(b => ({ key: b.body.name, name: b.body.name, mag: b.mag, v: b.v, icon: b.body, item: { kind: 'body', body: b } })),
    ...STARS.filter(s => s.mag < 1.6).map(s => {
      const star = sky.stars.find(x => x.named === s)
      return star && { key: s.id, name: s.id, mag: s.mag, v: star.v, icon: { kind: 'star', tint: s.tint, mag: s.mag }, item: { kind: 'star', star, data: s } }
    }).filter(Boolean),
  ].filter(entry => altAz(entry.v).alt > 3).sort((a, b) => a.mag - b.mag)

  return (
    <Panel open={open} title="What’s up" subtitle={`At ${clock(sky.time)}, brightest first`} onClose={onClose}>
      <ul className="list">
        {visible.map(entry => {
          const { alt, az } = altAz(entry.v)
          return (
            <li key={entry.key}>
              <button type="button" onClick={() => onPick(entry.item)}>
                <span className="well"><SkyIcon object={entry.icon} moonAngle={90} /></span>
                <span>{entry.name}<small>{compassWord(az)[0].toUpperCase() + compassWord(az).slice(1)}, {fists(alt)}</small></span>
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}



// NIGHT TIMES

function nightTimes() {
  const noon = new Date(Date.UTC(2026, 10, 26, 18))
  const sunset = Astronomy.SearchRiseSet('Sun', OBSERVER, -1, noon, 1).date.getTime()
  const sunrise = Astronomy.SearchRiseSet('Sun', OBSERVER, 1, new Date(sunset), 1).date.getTime()
  const dark = Astronomy.SearchAltitude('Sun', OBSERVER, -1, new Date(sunset), 1, -18).date.getTime()
  const dawn = Astronomy.SearchAltitude('Sun', OBSERVER, 1, new Date(dark), 1, -18).date.getTime()
  const moonrise = Astronomy.SearchRiseSet('Moon', OBSERVER, 1, new Date(sunset - 3 * 3600e3), 1)?.date.getTime()

  return { start: sunset - 30 * 60e3, end: sunrise + 30 * 60e3, sunset, sunrise, dark, dawn, moonrise }
}



// DOME

function Dome() {
  const canvas = useRef(null)
  const hits = useRef([])
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const [time, setTime] = useState(STATE === 'dusk' ? DUSK_TIME : NIGHT_TIME)
  const [view, setView] = useState(START_VIEWS[params.get('view') ?? STATE] ?? START_VIEWS.night)
  const [layers, setLayers] = useState({ lines: true, names: true, planets: true, deep: true, milkyWay: true, grid: STATE === 'grid', ground: STATE !== 'see-through', labels: true, gear: STATE.startsWith('gear') ? GEAR_SETUPS[1] : null })
  const [panel, setPanel] = useState(['layers', 'ruler', 'search', 'up', 'gear-pick'].includes(STATE) ? STATE : null)
  const [selected, setSelected] = useState(null)
  const [size, setSize] = useState([innerWidth, innerHeight])
  const night = useMemo(nightTimes, [])
  const sky = useMemo(() => skyAt(time), [time])
  const colors = useMemo(readColors, [])
  const selectedFacts = selected ? describe(selected, sky, time) : null

  useEffect(() => {
    if (STATE === 'gear' || STATE === 'gear-card' || STATE === 'gear-pick') {
      const m45 = sky.deep.find(d => d.object.id === 'M45')
      const { alt, az } = altAz(m45.v)
      setView({ az, alt, fov: NARROW ? 13 : 22 })
      if (STATE === 'gear-card') {
        setSelected({ kind: 'deep', object: m45.object })
        setPanel('card')
        setView({ az, alt: NARROW ? alt - 8.5 : alt, fov: NARROW ? 16 : 22 })
      }
    }

    if (STATE === 'card' || STATE === 'advanced') {
      const saturn = sky.bodies.find(b => b.body.name === 'Saturn')
      setSelected({ kind: 'body', body: saturn })
      setPanel('card')
    }
  }, [])

  useEffect(() => {
    const resize = () => setSize([innerWidth, innerHeight])
    addEventListener('resize', resize)
    return () => removeEventListener('resize', resize)
  }, [])

  useEffect(() => {
    const selectedSky = selectedFacts ? { v: selectedFacts.v } : null
    const frame = requestAnimationFrame(() => {
      hits.current = drawSky(canvas.current, view, sky, layers, selectedSky, colors, true)
    })
    const settle = setTimeout(() => {
      hits.current = drawSky(canvas.current, view, sky, layers, selectedSky, colors, false)
    }, 160)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [view, sky, layers, selected, colors, size])

  const pick = item => {
    setSelected(item)
    setPanel('card')
  }

  const center = item => {
    const facts = describe(item, sky, time)
    const { alt, az } = altAz(facts.v)
    setView(current => ({ ...current, az, alt: NARROW ? alt - current.fov * 0.35 : alt }))
  }

  const down = event => {
    canvas.current.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, [event.clientX, event.clientY])
    gesture.current = { view, start: [...pointers.current.values()].map(p => [...p]), moved: false }
  }

  const move = event => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return
    pointers.current.set(event.pointerId, [event.clientX, event.clientY])
    const points = [...pointers.current.values()]
    const g = gesture.current

    if (points.length === 1 && g.start.length === 1) {
      const dx = points[0][0] - g.start[0][0]
      const dy = points[0][1] - g.start[0][1]
      if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true
      const perPixel = g.view.fov / innerWidth
      setView({ ...g.view, az: (g.view.az - dx * perPixel + 360) % 360, alt: Math.max(-90, Math.min(90, g.view.alt + dy * perPixel)) })
    } else if (points.length === 2 && g.start.length === 2) {
      g.moved = true
      const before = Math.hypot(g.start[0][0] - g.start[1][0], g.start[0][1] - g.start[1][1])
      const after = Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1])
      setView({ ...g.view, fov: Math.max(1, Math.min(220, g.view.fov * before / after)) })
    }
  }

  const up = event => {
    const g = gesture.current
    pointers.current.delete(event.pointerId)

    if (g && !g.moved && pointers.current.size === 0) {
      const x = event.clientX
      const y = event.clientY
      const hit = hits.current.filter(h => Math.hypot(h.x - x, h.y - y) < h.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
      if (hit) pick(hit.item)
    }

    gesture.current = pointers.current.size ? { view, start: [...pointers.current.values()], moved: true } : null
  }

  const wheel = event => {
    setView(current => ({ ...current, fov: Math.max(1, Math.min(220, current.fov * Math.exp(event.deltaY * 0.0012))) }))
  }

  const key = event => {
    const step = view.fov / 12
    const moves = {
      ArrowLeft: { az: (view.az - step + 360) % 360 },
      ArrowRight: { az: (view.az + step) % 360 },
      ArrowUp: { alt: Math.min(90, view.alt + step) },
      ArrowDown: { alt: Math.max(-90, view.alt - step) },
      '+': { fov: Math.max(1, view.fov / 1.25) },
      '=': { fov: Math.max(1, view.fov / 1.25) },
      '-': { fov: Math.min(220, view.fov * 1.25) },
    }
    if (moves[event.key]) {
      event.preventDefault()
      setView({ ...view, ...moves[event.key] })
    }
  }

  const facing = shortCompass(view.az)
  const daytimeNote = STATE === 'daytime'

  return (
    <>
      <canvas
        ref={canvas}
        className="dome"
        tabIndex={0}
        role="img"
        aria-label={`Sky dome facing ${compassWord(view.az)} at ${clock(time)}. Use the What’s up list to read what’s visible.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={wheel}
        onKeyDown={key}
      />

      {layers.gear && <button className="pill gear-pill" type="button" onClick={() => setPanel('gear-pick')}>{layers.gear.name} · {layers.gear.field.toFixed(1)}°</button>}

      {daytimeNote && <p className="note">It’s daytime, so here’s tonight at {clock(night.dark)}</p>}

      <div className="float top-left">
        <a className="pill" href="tools-page.html"><Icon name="back" /> Starling</a>
      </div>

      <div className="float top-middle wide-only">
        <button className="pill search-field" type="button" onClick={() => setPanel('search')}><Icon name="search" /> Find a planet, star or shape</button>
      </div>

      <div className="float top-right phone-only">
        <button className="round" type="button" aria-label="Find something" onClick={() => setPanel('search')}><Icon name="search" /></button>
      </div>

      <div className="float bottom-left">
        <button className="round" type="button" aria-label="Layers" onClick={() => setPanel('layers')}><Icon name="layers" /></button>
        <button className="round" type="button" aria-label="What’s up list" onClick={() => setPanel('up')}><Icon name="list" /></button>
      </div>

      <div className="float bottom-middle wide-only">
        <button className="pill compass" type="button" onClick={() => setView({ ...view, az: (Math.round(view.az / 90) * 90 + 90) % 360 })}>
          <CompassDial az={view.az} /> Facing {facing}
        </button>
      </div>

      <div className="float bottom-right">
        <button className="pill compass phone-only" type="button" aria-label={`Facing ${compassWord(view.az)}. Turn to the next direction`} onClick={() => setView({ ...view, az: (Math.round(view.az / 90) * 90 + 90) % 360 })}>
          <CompassDial az={view.az} /> {facing}
        </button>
        <button className="pill time" type="button" onClick={() => setPanel('ruler')}>
          <strong>{clock(time)}</strong>
          {time !== NIGHT_TIME && <small>Tonight</small>}
        </button>
      </div>

      <LayersPanel open={panel === 'layers'} layers={layers} setLayers={setLayers} onClose={() => setPanel(null)} onGear={() => setPanel('gear-pick')} />
      <NightRuler open={panel === 'ruler'} time={time} setTime={setTime} night={night} onClose={() => setPanel(null)} />
      <SearchPanel open={panel === 'search'} sky={sky} onClose={() => setPanel(null)} onPick={item => { pick(item); center(item) }} />
      <UpList open={panel === 'up'} sky={sky} onClose={() => setPanel(null)} onPick={item => { pick(item); center(item) }} />
      <GearPanel open={panel === 'gear-pick'} gear={layers.gear} setGear={gear => setLayers({ ...layers, gear })} onClose={() => setPanel(null)} />
      {panel === 'card' && <ObjectCard gear={layers.gear} facts={selectedFacts} onClose={() => { setPanel(null); setSelected(null) }} onCenter={() => center(selected)} />}
    </>
  )
}

createRoot(document.getElementById('root')).render(<Dome />)
