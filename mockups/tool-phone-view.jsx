import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import RAW_STARS from '../data/raw/stars.6.json'
import { CONSTELLATIONS } from '../src/sky/catalog/constellations.js'
import { STARS } from '../src/sky/catalog/stars.js'
import { DEEP_SKY } from '../src/sky/catalog/deepSky.js'
import { MOON, PLANETS } from '../src/sky/catalog/planets.js'
import { HINTS } from '../src/sky/catalog/hints.js'
import SkyIcon from '../src/components/sky-icons/SkyIcon.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const STATE = params.get('state') ?? 'point'
const MODE = params.get('mode') ?? 'hobbyist'

if (params.get('light') === 'red') document.documentElement.dataset.light = 'red'

const PLACE = { latitude: 38.63, longitude: -90.2, name: 'St. Louis' }
const OBSERVER = new Astronomy.Observer(PLACE.latitude, PLACE.longitude, 0)
const ZONE = 'America/Chicago'
const NIGHT_TIME = Date.UTC(2026, 10, 27, 7, 0)
const DAY_TIME = Date.UTC(2026, 10, 26, 20, 0)
const TIME = STATE === 'day' ? DAY_TIME : NIGHT_TIME
const WIDE = innerWidth >= 760
const FOV = WIDE ? 90 : 38
const RING = 34
const HERO_REACH = 72
const SHOWS_START = STATE === 'start' || STATE === 'start-noplace'
const DRAG_MODE = STATE === 'refused' || STATE === 'desktop' || WIDE
const FOLLOW_B = STATE === 'follow'
const MIX = STATE === 'mix' || STATE === 'mix-off'



// MATH

const RAD = Math.PI / 180

function hexToRgb(hex) {
  const clean = hex.trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16))
}

function mixHex(a, b, amount) {
  const pa = hexToRgb(a)
  const pb = hexToRgb(b)

  return pa.map((value, i) => Math.round(value + (pb[i] - value) * amount))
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

  return [0, 1, 2].map(i => x * k * cam.right[i] + y * k * cam.up[i] + z * cam.forward[i])
}

function between(a, b) {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

  return Math.acos(Math.max(-1, Math.min(1, dot))) / RAD
}

function compassWord(az) {
  return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(az / 45) % 8]
}

function capital(text) {
  return text[0].toUpperCase() + text.slice(1)
}

function whereWords(v) {
  const { alt, az } = altAz(v)
  if (alt < 0) return 'Below the horizon now'
  if (alt > 80) return 'Straight overhead'

  return `${capital(compassWord(az))}, ${fists(alt)}`
}

function onScreen(p, width, height) {
  return p && p[2] > 0 && p[0] > 0 && p[0] < width && p[1] > 0 && p[1] < height
}

function fists(alt) {
  const count = Math.max(0, Math.round(alt / 10))
  if (alt < 4) return 'right on the horizon'
  if (alt > 80) return 'straight overhead'
  if (count <= 1) return 'about 1 fist up'

  return `about ${count} fists up`
}

function clock(time) {
  return new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: ZONE }).replace(' ', '').toLowerCase()
}



// GROUND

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



// SKY AT A TIME

const STAR_NAMES = new Map(STARS.map(star => [star.hip, star]))

const ALL_STARS = RAW_STARS.features.map(feature => ({
  ra: ((feature.geometry.coordinates[0] + 360) % 360) / 15,
  dec: feature.geometry.coordinates[1],
  mag: feature.properties.mag,
  bv: parseFloat(feature.properties.bv) || 0.6,
  named: STAR_NAMES.get(feature.id),
}))

const SUN = { name: 'Sun', kind: 'sun', body: 'Sun', hint: 'Never look at it directly, even for a moment.' }
const BODIES = [MOON, ...PLANETS.filter(planet => planet.name !== 'Pluto'), SUN]

function skyAt(time) {
  const lst = localSidereal(time)
  const date = new Date(time)
  const stars = ALL_STARS.map(star => ({ ...star, v: horizonVector(star.ra, star.dec, lst) }))
  const shapes = CONSTELLATIONS.map(con => ({
    con,
    v: horizonVector(con.ra, con.dec, lst),
    lines: con.lines.map(line => line.map(([ra, dec]) => horizonVector(ra, dec, lst))),
  }))
  const deep = DEEP_SKY.filter(object => object.mag < 6.5).map(object => ({ object, v: horizonVector(object.ra, object.dec, lst) }))
  const bodies = BODIES.map(body => {
    const eq = Astronomy.Equator(body.body, date, OBSERVER, true, true)
    const mag = body.kind === 'sun' ? -26.7 : Astronomy.Illumination(body.body, date).mag

    return { body, ra: eq.ra, dec: eq.dec, mag, v: horizonVector(eq.ra, eq.dec, lst) }
  })
  const sun = altAz(bodies.find(b => b.body.kind === 'sun').v)
  const moon = bodies.find(b => b.body.kind === 'moon')
  const moonLight = altAz(moon.v).alt > 0 ? Astronomy.Illumination('Moon', date).phase_fraction : 0
  const limit = sun.alt > -6 ? 3 : sun.alt > -12 ? 3.5 : moonLight > 0.6 ? 4.8 : 5.5

  return { time, stars, shapes, deep, bodies, sun, limit, day: sun.alt > -1, moonPhase: Astronomy.MoonPhase(date) }
}

const SKY = skyAt(TIME)



// THINGS IN THE SKY

function bodyItem(name) {
  return SKY.bodies.find(b => b.body.name === name)
}

function itemFacts(item) {
  if (item.type === 'body') {
    const body = item.body.body
    const kind = body.kind === 'moon' ? 'Our Moon' : body.kind === 'sun' ? 'Our star' : 'Planet'
    return { key: body.name, name: body.kind === 'sun' ? 'The Sun' : body.name, kind, hint: body.hint, mag: item.body.mag, gear: body.gear ?? 1, v: item.body.v, ra: item.body.ra, dec: item.body.dec, icon: body.kind === 'sun' ? null : body, body: body.body, warn: body.kind === 'sun' }
  }

  if (item.type === 'star') {
    const star = item.star.named
    return { key: star.id, name: star.id, kind: `${star.tint ? capital(star.tint) + ' star' : 'Star'} in ${star.con}`, hint: HINTS[star.id] ?? `A bright star in ${star.con}.`, mag: star.mag, gear: 1, v: item.star.v, ra: star.ra, dec: star.dec, icon: { kind: 'star', tint: star.tint, mag: star.mag } }
  }

  if (item.type === 'deep') {
    const o = item.deep.object
    return { key: o.id, name: o.name ?? o.id, kind: `${o.id} in ${o.con}`, hint: HINTS[o.id] ?? 'A faint, fuzzy patch.', mag: o.mag, gear: o.gear, v: item.deep.v, ra: o.ra, dec: o.dec, icon: o }
  }

  const con = item.shape.con
  return { key: con.id, name: con.id, kind: con.english === con.id ? 'Constellation' : `Constellation: the ${con.english.toLowerCase()}`, hint: HINTS[con.id] ?? 'One of the 88 constellations.', gear: 1, v: item.shape.v, ra: con.ra, dec: con.dec, icon: { ...con, kind: 'shape' } }
}

function heroRank(item) {
  if (item.type === 'body') {
    const kind = item.body.body.kind
    if (kind === 'sun') return -10
    if (kind === 'moon') return 0
    return 1 + item.body.mag / 10
  }
  if (item.type === 'star') return 3 + item.star.mag / 10

  return 5
}

function findHero(cam, width, height) {
  const candidates = []
  const near = (v, reach) => {
    const p = project(cam, v)
    if (!p || p[2] < 0) return false
    const { alt, az } = altAz(v)
    if (alt < 0 && groundAt(az, alt) !== null) return false
    return Math.hypot(p[0] - cam.cx, p[1] - cam.cy) < reach
  }

  for (const body of SKY.bodies) {
    if (body.body.name === 'Neptune' || body.body.name === 'Uranus') continue
    if (body.body.kind === 'sun' && near(body.v, width)) candidates.push({ type: 'body', body })
    else if (near(body.v, HERO_REACH)) candidates.push({ type: 'body', body })
  }

  for (const star of SKY.stars) {
    if (star.named && star.mag < 1.5 && near(star.v, HERO_REACH)) candidates.push({ type: 'star', star })
  }

  if (!candidates.length) {
    let best = null

    for (const shape of SKY.shapes) {
      const p = project(cam, shape.v)
      if (!p || p[2] < 0) continue
      const d = Math.hypot(p[0] - cam.cx, p[1] - cam.cy)
      if (d < Math.min(width, height) * 0.42 && (!best || d < best.d)) best = { d, shape }
    }

    if (best) candidates.push({ type: 'shape', shape: best.shape })
  }

  candidates.sort((a, b) => heroRank(a) - heroRank(b))

  return candidates[0] ?? null
}



// COLORS

function readColors() {
  const style = getComputedStyle(document.documentElement)
  const token = name => style.getPropertyValue(name).trim()

  return {
    token,
    night: [token('--clear-top'), token('--clear-middle'), token('--clear-low')],
    day: [token('--day-top'), token('--day-middle'), token('--day-low')],
    farHills: token('--far-hills'),
    snow: token('--snow-shade'),
    snowDay: token('--snow-day'),
    ink: token('--ink'),
    teal: hexToRgb(token('--teal')),
    mist: token('--mist'),
    frost: token('--frost'),
    beak: token('--beak'),
    lilac: token('--lilac'),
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

function starColor(colors, bv) {
  if (bv < -0.05) return colors.stars.icy
  if (bv < 0.25) return colors.stars.blue
  if (bv < 0.45) return colors.stars.white
  if (bv < 0.75) return colors.stars.cream
  if (bv < 1.1) return colors.stars.warm
  if (bv < 1.45) return colors.stars.orange

  return colors.stars.red
}



// DRAWING

function paintBackground(cam, colors, width, height, step) {
  const w = Math.ceil(width / step)
  const h = Math.ceil(height / step)
  const skyImage = new ImageData(w, h)
  const groundImage = new ImageData(w, h)
  const [top, middle, low] = SKY.day ? colors.day : colors.night
  const bands = [hexToRgb(top), mixHex(top, middle, 0.5), hexToRgb(middle), mixHex(middle, low, 0.5), hexToRgb(low)]
  const ground = { near: hexToRgb(SKY.day ? colors.snowDay : colors.snow), far: hexToRgb(colors.farHills), pine: hexToRgb(colors.ink) }

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const v = unproject(cam, i * step + step / 2, j * step + step / 2)
      const alt = Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD
      const az = (Math.atan2(v[1], v[0]) / RAD + 360) % 360
      const index = (j * w + i) * 4
      const band = alt > 52 ? 0 : alt > 30 ? 1 : alt > 14 ? 2 : alt > 5 ? 3 : 4
      const color = bands[band]

      skyImage.data[index] = color[0]
      skyImage.data[index + 1] = color[1]
      skyImage.data[index + 2] = color[2]
      skyImage.data[index + 3] = 255

      const part = groundAt(az, alt) ?? (alt < 0 ? 'near' : null)

      if (part) {
        const fill = ground[part]
        groundImage.data[index] = fill[0]
        groundImage.data[index + 1] = fill[1]
        groundImage.data[index + 2] = fill[2]
        groundImage.data[index + 3] = 255
      }
    }
  }

  return { skyImage, groundImage, w, h }
}

function drawSky(canvas, view, colors, quick, extras) {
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
  const background = paintBackground(cam, colors, width, height, step)
  const layer = document.createElement('canvas')
  layer.width = background.w
  layer.height = background.h
  const layerCtx = layer.getContext('2d')
  const hits = []
  const labels = []
  const hero = extras.ring ? findHero(cam, width, height) : null
  const heroKey = hero ? itemFacts(hero).key : null
  const faint = SKY.day ? 0.28 : 1

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  layerCtx.putImageData(background.skyImage, 0, 0)
  ctx.drawImage(layer, 0, 0, background.w * step, background.h * step)

  ctx.lineWidth = 1.3
  ctx.lineCap = 'round'
  ctx.strokeStyle = rgb(colors.teal, SKY.day ? 0.3 : 0.55)

  for (const shape of SKY.shapes) {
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

  const sizeBoost = Math.max(0.9, Math.min(1.6, 60 / view.fov))

  for (const star of SKY.stars) {
    if (star.mag > SKY.limit) continue
    const p = project(cam, star.v)
    if (!p || p[0] < -10 || p[0] > width + 10 || p[1] < -10 || p[1] > height + 10) continue
    const { alt, az } = altAz(star.v)
    if (alt < 0 || groundAt(az, alt)) continue
    const r = Math.max(0.8, (3.3 - star.mag * 0.45)) * sizeBoost
    const color = starColor(colors, star.bv)

    if (star.mag < 1.2 && !SKY.day) {
      const halo = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.5)
      halo.addColorStop(0, color + '55')
      halo.addColorStop(1, color + '00')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(p[0], p[1], r * 4.5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalAlpha = (star.mag > SKY.limit - 0.8 ? 0.6 : 1) * faint
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(p[0], p[1], r, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    if (star.named) {
      hits.push({ x: p[0], y: p[1], r: Math.max(16, r + 10), item: { type: 'star', star } })
      if (star.mag < 1.6 && star.named.id !== heroKey && !SKY.day) labels.push({ x: p[0] + r + 6, y: p[1] + 4, text: star.named.id, rank: 2 + star.mag, font: '700 13px Nunito', color: colors.mist })
    }
  }

  if (!SKY.day) {
    for (const deep of SKY.deep) {
      if (deep.object.mag > 5) continue
      const p = project(cam, deep.v)
      if (!p || p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) continue
      const { alt } = altAz(deep.v)
      if (alt < 2) continue
      ctx.fillStyle = colors.lilac
      for (let k = 0; k < 7; k++) {
        ctx.beginPath()
        ctx.arc(p[0] + Math.cos(k * Math.PI / 3.5) * 5.5, p[1] + Math.sin(k * Math.PI / 3.5) * 5.5, 1, 0, Math.PI * 2)
        ctx.fill()
      }
      hits.push({ x: p[0], y: p[1], r: 16, item: { type: 'deep', deep } })
    }
  }

  for (const body of SKY.bodies) {
    const p = project(cam, body.v)
    if (!p) continue
    const { alt, az } = altAz(body.v)
    if (alt < 0 || groundAt(az, alt)) continue
    if (body.body.name === 'Neptune' || body.body.name === 'Uranus') continue
    drawBody(ctx, body, p, view, colors)
    if (onScreen(p, width, height)) hits.push({ x: p[0], y: p[1], r: 24, item: { type: 'body', body } })
    if (body.body.name !== heroKey && body.body.kind !== 'sun') labels.push({ x: p[0] + (body.body.kind === 'moon' ? 22 : 12), y: p[1] + 5, text: body.body.name, rank: 0, font: '800 15px Nunito', color: colors.frost })
  }

  if (!SKY.day) {
    for (const shape of SKY.shapes) {
      const p = project(cam, shape.v)
      if (!p || p[2] < 0) continue
      const { alt } = altAz(shape.v)
      if (alt < 3 || shape.con.id === heroKey) continue
      if (onScreen(p, width, height)) hits.push({ x: p[0], y: p[1], r: 26, item: { type: 'shape', shape } })
      labels.push({ x: p[0], y: p[1], text: shape.con.id, rank: 1.5 + shape.con.rank, font: '600 14px Nunito', color: rgb(colors.teal, 0.95), center: true })
    }
  }

  if (extras.target) {
    const p = project(cam, extras.target.v)
    if (p && p[2] > 0 && between(extras.target.v, cam.forward) > 4) {
      ctx.strokeStyle = colors.beak
      ctx.lineWidth = 2.5
      ctx.setLineDash([5, 6])
      ctx.beginPath()
      ctx.arc(p[0], p[1], 20, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }

  layerCtx.clearRect(0, 0, layer.width, layer.height)
  layerCtx.putImageData(background.groundImage, 0, 0)
  ctx.drawImage(layer, 0, 0, background.w * step, background.h * step)

  drawCompass(ctx, cam, colors)

  if (extras.ring) drawRing(ctx, cam, colors, extras.found)

  const reserved = [
    ...(extras.ring && !extras.target ? [[cam.cx - 170, cam.cy + RING + 6, cam.cx + 170, cam.cy + RING + 110]] : []),
    ...(extras.target ? [[cam.cx - 175, 70, cam.cx + 175, 200]] : []),
  ]
  placeLabels(ctx, labels, width, height, reserved)

  return { hits, hero, cam }
}

function drawBody(ctx, body, p, view, colors) {
  const kind = body.body.kind

  if (kind === 'moon') {
    const r = Math.max(10, Math.min(40, 10 * 60 / view.fov))
    const halo = ctx.createRadialGradient(p[0], p[1], r, p[0], p[1], r * 3.2)
    halo.addColorStop(0, colors.token('--moon') + '40')
    halo.addColorStop(1, colors.token('--moon') + '00')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(p[0], p[1], r * 3.2, 0, Math.PI * 2)
    ctx.fill()
    drawMoonPhase(ctx, p[0], p[1], r, SKY.moonPhase, colors)
    return
  }

  if (kind === 'sun') {
    ctx.fillStyle = colors.beak + '33'
    ctx.beginPath()
    ctx.arc(p[0], p[1], 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = colors.beak
    ctx.beginPath()
    ctx.arc(p[0], p[1], 14, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  const r = Math.max(3.6, Math.min(7, 4.8 - body.mag * 0.7))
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
  const k = Math.cos(phase * RAD)
  const waxing = phase < 180

  ctx.fillStyle = colors.token('--moon-dark')
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = colors.token('--moon')
  ctx.beginPath()
  ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing)
  ctx.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k < 0) === waxing ? !waxing : waxing)
  ctx.fill()
}

function drawRing(ctx, cam, colors, found) {
  if (found) {
    ctx.fillStyle = rgb(colors.teal, 0.16)
    ctx.beginPath()
    ctx.arc(cam.cx, cam.cy, RING + 10, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = found ? rgb(colors.teal, 1) : rgb(hexToRgb(colors.frost), 0.6)
  ctx.lineWidth = found ? 3.5 : 2.5
  ctx.beginPath()
  ctx.arc(cam.cx, cam.cy, RING, 0, Math.PI * 2)
  ctx.stroke()
}

function drawCompass(ctx, cam, colors) {
  const points = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]]

  ctx.textAlign = 'center'

  for (const [letter, az] of points) {
    const alt = -2.6
    const v = [Math.cos(alt * RAD) * Math.cos(az * RAD), Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD)]
    const p = project(cam, v)
    if (!p || p[2] < 0) continue
    const main = letter.length === 1

    if (main) {
      ctx.fillStyle = colors.ink
      ctx.beginPath()
      ctx.arc(p[0], p[1] - 7, 17, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.font = main ? '900 22px Nunito' : '800 14px Nunito'
    ctx.fillStyle = main ? colors.beak : colors.ink
    ctx.fillText(letter, p[0], p[1] + 1)
  }

  ctx.textAlign = 'left'
}

function placeLabels(ctx, labels, width, height, reserved) {
  const boxes = [...reserved]

  labels.sort((a, b) => a.rank - b.rank)

  for (const label of labels) {
    ctx.font = label.font
    const w = ctx.measureText(label.text).width
    const x = label.center ? label.x - w / 2 : label.x
    const box = [x - 3, label.y - 14, x + w + 3, label.y + 5]
    if (box[0] < 4 || box[2] > width - 4 || box[1] < 76 || box[3] > height - 90) continue
    if (boxes.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue
    boxes.push(box)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(13, 15, 40, 0.75)'
    ctx.strokeText(label.text, x, label.y)
    ctx.fillStyle = label.color
    ctx.fillText(label.text, x, label.y)
  }
}



// FINDING

function guideWords(view, target) {
  const { alt, az } = altAz(target.v)
  const turn = ((az - view.az + 540) % 360) - 180
  const tilt = alt - view.alt
  const amount = degrees => degrees < 8 ? 'a little' : `about ${Math.round(degrees / 10)} fist${Math.round(degrees / 10) > 1 ? 's' : ''}`
  const parts = []

  if (Math.abs(turn) > 150) parts.push('Turn around')
  else if (Math.abs(turn) > 3) parts.push(`Turn ${turn > 0 ? 'right' : 'left'} ${amount(Math.abs(turn))}`)
  if (Math.abs(tilt) > 3) parts.push(`${parts.length ? 'tilt' : 'Tilt'} ${tilt > 0 ? 'up' : 'down'} ${amount(Math.abs(tilt))}`)

  return parts.join(' and ') + '.'
}

function arrowSpot(cam, view, target, width, height) {
  const p = project(cam, target.v)
  if (p && p[2] > 0 && p[0] > 30 && p[0] < width - 30 && p[1] > 90 && p[1] < height - 110) return null
  const { alt, az } = altAz(target.v)
  const turn = ((az - view.az + 540) % 360) - 180
  const tilt = alt - view.alt
  const angle = Math.atan2(-tilt, turn * Math.cos(view.alt * RAD))
  const rx = width / 2 - 44
  const ry = height / 2 - 130

  return { x: width / 2 + Math.cos(angle) * rx, y: height / 2 + Math.sin(angle) * ry, angle: angle / RAD }
}



// ICONS

function Icon({ name }) {
  const paths = {
    back: <path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
    search: <><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M15.5 15.5 L20.5 20.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></>,
    list: <><circle cx="5" cy="7" r="2" fill="var(--beak)" /><circle cx="5" cy="12" r="2" fill="var(--teal)" /><circle cx="5" cy="17" r="2" fill="var(--lilac)" /><path d="M10 7 H20 M10 12 H20 M10 17 H17" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></>,
    check: <><circle cx="12" cy="12" r="10" fill="var(--teal)" /><path d="M7 12.5 L10.5 16 L17 8.5" fill="none" stroke="var(--ink)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></>,
    shaky: <><circle cx="12" cy="12" r="10" fill="var(--bronze)" /><path d="M5.5 13 Q8 8 10 12 T14.5 12 T18.5 11" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" /></>,
    hand: <><circle cx="12" cy="12" r="10" fill="var(--lilac)" /><path d="M8 13 V9 M11 13 V7.5 M14 13 V8.5 M8 13 Q8 18 12.5 18 Q16.5 18 16.5 13.5 V11" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" /></>,
    layers: <><path d="M12 4 L21 9 L12 14 L3 9 Z" fill="var(--teal)" /><path d="M5.5 13 L3 14.5 L12 19.5 L21 14.5 L18.5 13" fill="none" stroke="var(--lilac)" strokeWidth="2.4" strokeLinejoin="round" /></>,
    phone: <><rect x="7" y="3" width="10" height="18" rx="3" fill="var(--teal)" /><circle cx="12" cy="10" r="2.4" fill="var(--ink)" /></>,
    sun: <><circle cx="12" cy="12" r="6" fill="var(--beak)" />{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M12 2.5 V5" stroke="var(--beak)" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />)}</>,
    pin: <><path d="M12 21 C7 15 5 12 5 9 A7 7 0 0 1 19 9 C19 12 17 15 12 21 Z" fill="var(--lilac)" /><circle cx="12" cy="9" r="2.6" fill="var(--ink)" /></>,
  }

  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
}

function HoldUpArt() {
  return (
    <svg className="hold-art" viewBox="0 0 220 150" aria-hidden="true">
      <circle cx="40" cy="34" r="3" fill="var(--frost)" />
      <circle cx="178" cy="22" r="2.4" fill="var(--frost)" />
      <circle cx="196" cy="70" r="1.8" fill="var(--mist)" />
      <circle cx="22" cy="84" r="1.8" fill="var(--mist)" />
      <circle cx="150" cy="16" r="7" fill="var(--jupiter)" />
      <path d="M150 34 Q150 48 132 56" fill="none" stroke="var(--beak)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
      <g transform="rotate(-14 110 96)">
        <rect x="80" y="46" width="62" height="104" rx="16" fill="var(--ink)" />
        <rect x="86" y="54" width="50" height="86" rx="11" fill="var(--zenith)" />
        <path d="M94 74 L106 84 L124 78" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="94" cy="74" r="2.4" fill="var(--frost)" />
        <circle cx="106" cy="84" r="2.8" fill="var(--frost)" />
        <circle cx="124" cy="78" r="2.2" fill="var(--frost)" />
        <circle cx="112" cy="110" r="11" fill="none" stroke="var(--frost)" strokeWidth="2.4" opacity="0.7" />
        <circle cx="112" cy="110" r="4.5" fill="var(--jupiter)" />
      </g>
    </svg>
  )
}

function FakeQr() {
  const cells = []
  let seed = 7

  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const corner = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
      seed = (seed * 9301 + 49297) % 233280
      if (!corner && seed / 233280 > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  }

  const finder = (x, y) => (
    <g key={`${x}${y}`}>
      <rect x={x} y={y} width="7" height="7" rx="1.6" />
      <rect x={x + 1} y={y + 1} width="5" height="5" rx="1.1" fill="var(--frost)" />
      <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.8" />
    </g>
  )

  return (
    <svg className="qr" viewBox="-2 -2 25 25" role="img" aria-label="QR code for this page (placeholder in the mockup)">
      <rect x="-2" y="-2" width="25" height="25" rx="3" fill="var(--frost)" />
      <g fill="var(--ink)">{cells}{finder(0, 0)}{finder(14, 0)}{finder(0, 14)}</g>
    </svg>
  )
}



// PANELS

function Panel({ open, title, subtitle, icon, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.show()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="panel" aria-labelledby={`${title}-title`} onClose={onClose}>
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

function IconWell({ facts }) {
  return <span className="well">{facts.icon ? <SkyIcon object={facts.icon} moonAngle={90} /> : <Icon name="sun" />}</span>
}

const GEAR_WORDS = { 1: 'Just your eyes', 2: 'Binoculars', 3: 'A small telescope' }

function brightnessWords(mag) {
  if (mag === undefined) return 'Easy to see'
  if (mag < 0) return 'Very easy to see'
  if (mag < 2) return 'Easy to see'
  if (mag < 4) return 'Easy from a dark place'

  return 'Needs a dark sky'
}

function riseWords(facts) {
  if (!facts.body) return null
  const start = new Date(TIME - 12 * 3600e3)
  const rise = Astronomy.SearchRiseSet(facts.body, OBSERVER, 1, start, 1.5)
  const set = Astronomy.SearchRiseSet(facts.body, OBSERVER, -1, rise ? rise.date : start, 1.5)

  return [rise && `Rose ${clock(rise.date)}`, set && `Sets ${clock(set.date)}`].filter(Boolean)
}

function ObjectCard({ facts, onClose, onFind }) {
  const { alt, az } = altAz(facts.v)
  const times = riseWords(facts)

  return (
    <Panel open title={facts.name} subtitle={facts.kind} onClose={onClose} icon={<IconWell facts={facts} />}>
      <p className="about">{facts.hint}</p>
      <dl className="facts">
        <dt>Where</dt>
        <dd>{whereWords(facts.v)}</dd>
        {times && <><dt>Tonight</dt><dd>{times.map(line => <div key={line}>{line}</div>)}</dd></>}
        <dt>Brightness</dt>
        <dd>{brightnessWords(facts.mag)}</dd>
        <dt>See it with</dt>
        <dd>{GEAR_WORDS[facts.gear] ?? GEAR_WORDS[1]}</dd>
        {MODE === 'advanced' && (
          <>
            {facts.mag !== undefined && <><dt>Magnitude</dt><dd>{facts.mag.toFixed(2)}</dd></>}
            <dt>Az / Alt</dt>
            <dd>{az.toFixed(1)}° / {alt.toFixed(1)}°</dd>
          </>
        )}
      </dl>
      <div className="actions">
        <button className="soft yellow" type="button" onClick={onFind}>Find it</button>
        <button className="soft" type="button">♡ Save</button>
      </div>
    </Panel>
  )
}

function CompassSheet({ open, onClose, onLineUp }) {
  return (
    <Panel open={open} title="Compass help" subtitle="Phone compasses get confused sometimes" onClose={onClose}>
      <ul className="tips">
        <li><span className="tip-dot" />Step away from cars, railings and metal.</li>
        <li><span className="tip-dot" />Wave your phone in a slow figure 8 a few times.</li>
      </ul>
      <div className="line-up">
        <h2>Line it up</h2>
        <p>Can you see something bright in the real sky? Tap it on the screen, then point your phone right at the real one.</p>
        <button className="soft yellow" type="button" onClick={onLineUp}>Line it up</button>
      </div>
      <div className="switches">
        <label className="switch">Stop following my phone<input type="checkbox" /></label>
        <label className="switch">Red light<input type="checkbox" defaultChecked={document.documentElement.dataset.light === 'red'} /></label>
      </div>
    </Panel>
  )
}

const GROUPS = [
  ['Planets and the Moon', item => item.type === 'body'],
  ['Constellations', item => item.type === 'shape'],
  ['Named stars', item => item.type === 'star'],
  ['Sky treasures', item => item.type === 'deep'],
]

function InViewList({ open, onClose, onPick, hits, view }) {
  const seen = new Set()
  const items = hits.map(hit => hit.item).filter(item => {
    const key = itemFacts(item).key
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return (
    <Panel open={open} title="In view now" subtitle={`Pointing ${compassWord(view.az)}, ${fists(view.alt)}`} onClose={onClose}>
      {GROUPS.map(([title, test]) => {
        const rows = items.filter(test).map(itemFacts).sort((a, b) => (a.mag ?? 3) - (b.mag ?? 3))
        if (!rows.length) return null

        return (
          <section key={title}>
            <h2 className="list-title">{title}</h2>
            <ul className="list">
              {rows.map(facts => {
                return (
                  <li key={facts.key}>
                    <button type="button" onClick={() => onPick(facts)}>
                      <IconWell facts={facts} />
                      <span>{facts.name}<small>{whereWords(facts.v)}</small></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </Panel>
  )
}

function FindPanel({ open, onClose, onPick }) {
  const [query, setQuery] = useState('')
  const up = [
    ...SKY.bodies.filter(b => b.body.kind !== 'sun' && altAz(b.v).alt > 3 && b.mag < 5).map(body => itemFacts({ type: 'body', body })),
    ...SKY.stars.filter(s => s.named && s.mag < 1 && altAz(s.v).alt > 5).map(star => itemFacts({ type: 'star', star })),
    ...SKY.shapes.filter(s => s.con.rank === 1 && altAz(s.v).alt > 10).map(shape => itemFacts({ type: 'shape', shape })),
  ]
  const shown = query ? up.filter(facts => facts.name.toLowerCase().includes(query.toLowerCase())) : up

  return (
    <Panel open={open} title="Find" subtitle="What’s up right now" onClose={onClose}>
      <input className="search-input" type="search" placeholder="Try Saturn or Orion" aria-label="Find something in the sky" value={query} onChange={event => setQuery(event.target.value)} />
      <ul className="list">
        {shown.slice(0, 12).map(facts => {
          return (
            <li key={facts.key}>
              <button type="button" onClick={() => onPick(facts)}>
                <IconWell facts={facts} />
                <span>{facts.name}<small>{whereWords(facts.v)}</small></span>
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}



// START

function StartScreen({ onStart, onDrag }) {
  const noPlace = STATE === 'start-noplace'

  return (
    <div className="start">
      <div className="start-card">
        <HoldUpArt />
        <h1>Hold up your phone and see what you’re looking at!</h1>
        <p>Starling uses your phone’s motion to know where it’s pointing. It all stays on your phone.</p>
        {noPlace ? (
          <button className="place-pill" type="button"><Icon name="pin" /> Set your location first</button>
        ) : (
          <p className="place-line"><Icon name="pin" /> Near {PLACE.name} · <button type="button" className="text-link">Change</button></p>
        )}
        <button className="press-yellow" type="button" onClick={onStart} disabled={noPlace}>Start</button>
        <button className="text-link drag-link" type="button" onClick={onDrag}>Look around by dragging instead</button>
      </div>
    </div>
  )
}



// VIEWS

function aimAt(v, fov = FOV) {
  const { alt, az } = altAz(v)

  return { az, alt, fov }
}

function startView() {
  if (STATE === 'orion') return aimAt(SKY.shapes.find(s => s.con.id === 'Orion').v)
  if (STATE === 'find') return { az: 205, alt: 30, fov: FOV }
  if (STATE === 'found') return aimAt(bodyItem('Saturn').v)
  if (STATE === 'day') return aimAt(bodyItem('Sun').v)
  if (STATE === 'desktop' || WIDE) return { az: 140, alt: 34, fov: FOV }
  if (SHOWS_START) return { az: 100, alt: 34, fov: FOV }

  return aimAt(bodyItem('Jupiter').v)
}



// PHONE VIEW

function PhoneView() {
  const canvas = useRef(null)
  const drawn = useRef({ hits: [], hero: null, cam: null })
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const [view, setView] = useState(startView)
  const [started, setStarted] = useState(!SHOWS_START)
  const [dragMode, setDragMode] = useState(DRAG_MODE)
  const [panel, setPanel] = useState(STATE === 'shaky' ? 'compass' : STATE === 'list' ? 'list' : STATE === 'card' ? 'card' : null)
  const [selected, setSelected] = useState(null)
  const [target, setTarget] = useState(STATE === 'find' || STATE === 'found' ? itemFacts({ type: 'body', body: bodyItem('Saturn') }) : null)
  const [lined, setLined] = useState(STATE === 'lined')
  const [following, setFollowing] = useState(STATE !== 'mix-off')
  const [hero, setHero] = useState(null)
  const [arrow, setArrow] = useState(null)
  const [size, setSize] = useState([innerWidth, innerHeight])
  const colors = useMemo(readColors, [])
  const found = target ? between(target.v, camera(view, size[0], size[1]).forward) < 4 : false
  const showRing = started && !SHOWS_START && (!MIX || following)

  useEffect(() => {
    const resize = () => setSize([innerWidth, innerHeight])
    addEventListener('resize', resize)
    return () => removeEventListener('resize', resize)
  }, [])

  useEffect(() => {
    const paint = quick => {
      drawn.current = drawSky(canvas.current, view, colors, quick, { ring: showRing, target, found })
      const heroItem = drawn.current.hero
      setHero(heroItem ? itemFacts(heroItem) : null)
      setArrow(target && !found ? arrowSpot(drawn.current.cam, view, target, size[0], size[1]) : null)
    }
    const frame = requestAnimationFrame(() => paint(true))
    const settle = setTimeout(() => paint(false), 140)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [view, colors, size, showRing, target, found])

  useEffect(() => {
    if (STATE === 'card') setSelected(itemFacts({ type: 'body', body: bodyItem('Jupiter') }))
  }, [])

  const pick = facts => {
    setSelected(facts)
    setPanel('card')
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
      setView({ ...g.view, az: (g.view.az - dx * perPixel + 360) % 360, alt: Math.max(-80, Math.min(88, g.view.alt + dy * perPixel)) })
    } else if (points.length === 2 && g.start.length === 2) {
      g.moved = true
      const before = Math.hypot(g.start[0][0] - g.start[1][0], g.start[0][1] - g.start[1][1])
      const after = Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1])
      setView({ ...g.view, fov: Math.max(8, Math.min(120, g.view.fov * before / after)) })
    }
  }

  const up = event => {
    const g = gesture.current
    pointers.current.delete(event.pointerId)

    if (g && !g.moved && pointers.current.size === 0) {
      const x = event.clientX
      const y = event.clientY
      const hit = drawn.current.hits.filter(h => Math.hypot(h.x - x, h.y - y) < h.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
      if (hit) pick(itemFacts(hit.item))
    }

    gesture.current = pointers.current.size ? { view, start: [...pointers.current.values()], moved: true } : null
  }

  const wheel = event => {
    setView(current => ({ ...current, fov: Math.max(8, Math.min(120, current.fov * Math.exp(event.deltaY * 0.0012))) }))
  }

  const key = event => {
    const step = view.fov / 12
    const moves = {
      ArrowLeft: { az: (view.az - step + 360) % 360 },
      ArrowRight: { az: (view.az + step) % 360 },
      ArrowUp: { alt: Math.min(88, view.alt + step) },
      ArrowDown: { alt: Math.max(-80, view.alt - step) },
      '+': { fov: Math.max(8, view.fov / 1.25) },
      '=': { fov: Math.max(8, view.fov / 1.25) },
      '-': { fov: Math.min(120, view.fov * 1.25) },
    }
    if (moves[event.key]) {
      event.preventDefault()
      setView({ ...view, ...moves[event.key] })
    }
    if (event.key === 'Enter' && hero) pick(hero)
  }

  const findIt = facts => {
    setTarget(facts)
    setPanel(null)
  }

  const followPill = MIX && (
    <button className={`pill ${following ? 'follow' : ''}`} type="button" aria-label="Follow my phone" aria-pressed={following} onClick={() => setFollowing(!following)}>
      <Icon name="phone" /> {following ? 'Following' : 'Follow'}
    </button>
  )

  const badge = dragMode
    ? { icon: 'hand', text: 'Drag mode', label: 'Drag mode. Tap to use your phone’s motion' }
    : STATE === 'shaky'
      ? { icon: 'shaky', text: 'Compass shaky', label: 'Compass shaky. Tap for help' }
      : { icon: 'check', text: 'Compass', label: 'Compass is steady. Tap for help' }

  if (!started) {
    return (
      <>
        <canvas ref={canvas} className="sky dim" aria-hidden="true" />
        <div className="float top-left">
          <a className="pill" href="tools-page.html"><Icon name="back" /> Starling</a>
        </div>
        <StartScreen onStart={() => setStarted(true)} onDrag={() => { setDragMode(true); setStarted(true) }} />
      </>
    )
  }

  return (
    <>
      <canvas
        ref={canvas}
        className="sky"
        tabIndex={0}
        role="img"
        aria-label={`Sky view pointing ${compassWord(view.az)}, ${fists(view.alt)}. Open In view now to read what’s there.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={wheel}
        onKeyDown={key}
      />

      <p className="visually-hidden" aria-live="polite">{hero ? `${hero.name}. ${hero.hint}` : ''}</p>

      {hero && !target && (
        <button className={`hero ${hero.warn ? 'warn' : ''}`} type="button" onClick={() => pick(hero)} style={{ top: `calc(50% + ${RING + 14}px)` }}>
          <IconWell facts={hero} />
          <span>
            <strong>{hero.name}</strong>
            <span>{hero.hint}</span>
          </span>
          <span className="chevron" aria-hidden="true">›</span>
        </button>
      )}

      {target && (
        <div className={`guide ${found ? 'found' : ''}`} role="status">
          <IconWell facts={target} />
          <span>
            <strong>{found ? `There it is! ${target.name}` : `Finding ${target.name}`}</strong>
            <span>{found ? target.hint : guideWords(view, target)}</span>
          </span>
          <button className="close small" type="button" aria-label="Stop finding" onClick={() => setTarget(null)}>✕</button>
        </div>
      )}

      {arrow && (
        <svg className="arrow" viewBox="-20 -20 40 40" aria-hidden="true" style={{ left: arrow.x - 26, top: arrow.y - 26, transform: `rotate(${arrow.angle}deg)` }}>
          <circle r="19" fill="var(--beak)" />
          <path d="M-7 0 H7 M2 -6 L8 0 L2 6" fill="none" stroke="var(--ink)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}

      {SKY.day && <p className="note">It’s daytime. Here’s where everything is behind the sunlight.</p>}
      {lined && <p className="note">Lined up ✓ <button className="text-link" type="button" onClick={() => setLined(false)}>Undo</button></p>}
      {STATE === 'refused' && <p className="note wrap">No problem! You can drag to look around. To use your phone’s motion later, <button className="text-link" type="button">see how</button>.</p>}

      {(STATE === 'desktop' || WIDE) && !FOLLOW_B && (
        <div className="desk-note">
          <FakeQr />
          <div>
            <strong>This one’s made for your phone.</strong>
            <p>Open this page there to point it at the sky. Here, drag to look around.</p>
          </div>
        </div>
      )}

      <div className="float top-left">
        <a className="pill" href="tools-page.html"><Icon name="back" /> Starling</a>
      </div>

      {FOLLOW_B || (MIX && !following) ? (
        <>
          <div className="float top-right">
            {followPill}
            <button className="round" type="button" aria-label="Find something" onClick={() => setPanel('find')}><Icon name="search" /></button>
          </div>
          <div className="float bottom-left">
            <button className="round" type="button" aria-label="Layers"><Icon name="layers" /></button>
            <button className="round" type="button" aria-label="What’s up list" onClick={() => setPanel('list')}><Icon name="list" /></button>
          </div>
          {FOLLOW_B && (
            <div className="float top-middle">
              <button className="pill follow" type="button" aria-pressed="true"><Icon name="phone" /> Following</button>
            </div>
          )}
          <div className="float bottom-right">
            <button className="pill time" type="button"><strong>{clock(TIME)}</strong></button>
          </div>
        </>
      ) : (
        <>
          <div className="float top-right">
            {followPill}
            <button className="round" type="button" aria-label="In view now list" onClick={() => setPanel('list')}><Icon name="list" /></button>
          </div>
          <div className="float bottom-left">
            <button className="pill" type="button" onClick={() => setPanel('find')}><Icon name="search" /> Find</button>
          </div>
          <div className="float bottom-right">
            <button className={`pill badge ${STATE === 'shaky' ? 'shaky' : ''}`} type="button" aria-label={badge.label} onClick={() => setPanel('compass')}>
              <Icon name={badge.icon} /> {badge.text}
            </button>
          </div>
        </>
      )}

      <CompassSheet open={panel === 'compass'} onClose={() => setPanel(null)} onLineUp={() => { setLined(true); setPanel(null) }} />
      <InViewList open={panel === 'list'} hits={drawn.current.hits} view={view} onClose={() => setPanel(null)} onPick={facts => findIt(facts)} />
      <FindPanel open={panel === 'find'} onClose={() => setPanel(null)} onPick={facts => findIt(facts)} />
      {panel === 'card' && selected && <ObjectCard facts={selected} onClose={() => { setPanel(null); setSelected(null) }} onFind={() => findIt(selected)} />}
    </>
  )
}

createRoot(document.getElementById('root')).render(<PhoneView />)
