import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'
import Card from '../src/components/ui/Card.jsx'
import IconWell from '../src/components/ui/IconWell.jsx'
import PressButton from '../src/components/ui/PressButton.jsx'
import { SKY_STARS, SKY_SHAPES, SKY_DEEP } from '../src/sky/catalog/sky.js'
import STAR_FIELD from '../data/raw/stars.6.json'
import STAR_NAMES from '../data/raw/starnames.json'
import MILKY_WAY from '../data/raw/mw.json'



// SETTINGS

const params = new URLSearchParams(location.search)
const variant = params.get('v')
const firstState = params.get('state') ?? 'start'
const firstSample = params.get('sample') ?? 'orion'
const hold = params.has('hold')
const noTime = params.get('time') === 'none'
const advanced = params.get('mode') === 'advanced'
const pills = params.get('labels') === 'pill'
const redLight = params.get('light') === 'red'
const longList = params.get('list') === 'rows'

const WIDTH = 1600
const HEIGHT = 1200
const TAU = Math.PI * 2
const RAD = Math.PI / 180



// SAMPLES

const SAMPLES = {
  orion: {
    title: 'Orion over the trees',
    caption: 'Phone, Night mode',
    ra: 5.45, dec: 4, fov: 66, roll: -5, limit: 4.9, nameMag: 2.3, deepMag: 4.5,
    date: new Date('2026-11-21T06:30:00Z'),
    sky: ['#0a0c18', '#171a2c', '#3a2f3b'], glow: 0.55, ground: 'trees', seed: 3,
  },
  leo: {
    title: 'Leo with Mars and Jupiter',
    caption: 'Phone, before dawn',
    ra: 9.75, dec: 15, fov: 60, roll: 4, limit: 4.6, nameMag: 2.4, deepMag: 3.5,
    date: new Date('2026-11-21T11:00:00Z'),
    sky: ['#0b0d1b', '#1b1d33', '#463645'], glow: 0.35, ground: 'roof', seed: 7,
  },
  pleiades: {
    title: 'The Pleiades up close',
    caption: 'Camera, 300mm lens',
    ra: 3.79, dec: 24.12, fov: 3.4, roll: -12, limit: 8.5, nameMag: 0, deepMag: 2, cluster: true,
    date: new Date('2026-11-21T05:00:00Z'),
    sky: ['#06070f', '#0a0c18', '#10132a'], glow: 0.2, ground: null, seed: 11,
  },
}

const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']



// SKY MATH

function projector(sample) {
  const ra0 = sample.ra * 15 * RAD
  const dec0 = sample.dec * RAD
  const scale = (WIDTH / 2) / Math.tan((sample.fov / 2) * RAD)
  const roll = sample.roll * RAD

  return (raHours, decDegrees) => {
    const ra = raHours * 15 * RAD
    const dec = decDegrees * RAD
    const cosc = Math.sin(dec0) * Math.sin(dec) + Math.cos(dec0) * Math.cos(dec) * Math.cos(ra - ra0)
    if (cosc < 0.25) return null
    const x = -(Math.cos(dec) * Math.sin(ra - ra0) / cosc) * scale
    const y = -((Math.cos(dec0) * Math.sin(dec) - Math.sin(dec0) * Math.cos(dec) * Math.cos(ra - ra0)) / cosc) * scale

    return [
      WIDTH / 2 + x * Math.cos(roll) - y * Math.sin(roll),
      HEIGHT / 2 + x * Math.sin(roll) + y * Math.cos(roll),
    ]
  }
}

function inside(point, margin = 0) {
  return point && point[0] >= margin && point[0] <= WIDTH - margin && point[1] >= margin && point[1] <= HEIGHT - margin
}

function lonToHours(lon) {
  return ((lon + 360) % 360) / 15
}

function random(seed) {
  let value = seed * 9301 + 49297

  return () => {
    value = (value * 9301 + 49297) % 233280

    return value / 233280
  }
}

function starColor(bv) {
  if (bv < 0) return [201, 214, 255]
  if (bv < 0.5) return [240, 244, 255]
  if (bv < 1) return [255, 243, 217]
  if (bv < 1.5) return [255, 217, 168]

  return [255, 185, 138]
}

function planetsIn(sample, place, always = false) {
  if (noTime && !always) return []

  return PLANETS.map(name => {
    const sky = Astronomy.Equator(name, sample.date, new Astronomy.Observer(38.6, -90.2, 150), true, true)

    return { name, ra: sky.ra, dec: sky.dec, mag: Astronomy.Illumination(name, sample.date).mag, point: place(sky.ra, sky.dec) }
  }).filter(planet => inside(planet.point, 30))
}



// PHOTO

const photoCache = {}

function photoOf(key) {
  if (photoCache[key]) return photoCache[key]

  const sample = SAMPLES[key]
  const place = projector(sample)
  const rand = random(sample.seed)
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  sky.addColorStop(0, sample.sky[0])
  sky.addColorStop(0.6, sample.sky[1])
  sky.addColorStop(1, sample.sky[2])
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  ctx.save()
  ctx.filter = 'blur(14px)'
  for (const feature of MILKY_WAY.features) {
    ctx.fillStyle = `rgba(210, 215, 245, ${0.05 * sample.glow})`
    for (const polygon of feature.geometry.coordinates) {
      ctx.beginPath()
      for (const ring of polygon) {
        let started = false
        for (const [lon, lat] of ring) {
          const point = place(lonToHours(lon), lat)
          if (!point) continue
          if (started) ctx.lineTo(point[0], point[1])
          else ctx.moveTo(point[0], point[1])
          started = true
        }
      }
      ctx.fill()
    }
  }
  ctx.restore()

  if (sample.cluster) {
    const center = place(3.79, 24.12)
    for (let index = 0; index < 14; index += 1) {
      const x = center[0] + (rand() - 0.5) * 700
      const y = center[1] + (rand() - 0.5) * 500
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 180 + rand() * 260)
      glow.addColorStop(0, 'rgba(120, 150, 255, 0.07)')
      glow.addColorStop(1, 'rgba(120, 150, 255, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
    }
  }

  const nebula = place(5.59, -5.45)
  if (inside(nebula) && sample.fov > 20) {
    const glow = ctx.createRadialGradient(nebula[0], nebula[1], 0, nebula[0], nebula[1], 16)
    glow.addColorStop(0, 'rgba(255, 190, 220, 0.7)')
    glow.addColorStop(1, 'rgba(255, 190, 220, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(nebula[0] - 20, nebula[1] - 20, 40, 40)
  }

  const faint = sample.fov < 10 ? 900 : 1400
  for (let index = 0; index < faint; index += 1) {
    const x = rand() * WIDTH
    const y = rand() * HEIGHT
    ctx.fillStyle = `rgba(230, 235, 255, ${0.15 + rand() * 0.35})`
    ctx.fillRect(x, y, 1.6, 1.6)
  }

  const size = sample.fov < 10 ? 2.2 : 1.6
  for (const feature of STAR_FIELD.features) {
    const mag = feature.properties.mag
    if (mag > sample.limit) continue
    const point = place(lonToHours(feature.geometry.coordinates[0]), feature.geometry.coordinates[1])
    if (!inside(point, -20)) continue
    drawStar(ctx, point, mag, starColor(Number(feature.properties.bv)), sample.limit, size)
  }

  for (const planet of planetsIn(sample, place, true)) {
    drawStar(ctx, planet.point, planet.mag, planet.name === 'Mars' ? [255, 190, 150] : [255, 246, 225], sample.limit, size)
  }

  if (sample.ground) drawGround(ctx, sample, rand)

  const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.35, WIDTH / 2, HEIGHT / 2, WIDTH * 0.72)
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)')
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.45)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const image = ctx.getImageData(0, 0, WIDTH, HEIGHT)
  for (let index = 0; index < image.data.length; index += 4) {
    const noise = (rand() - 0.5) * 16
    image.data[index] += noise
    image.data[index + 1] += noise
    image.data[index + 2] += noise * 1.2
  }
  ctx.putImageData(image, 0, 0)

  photoCache[key] = canvas.toDataURL('image/jpeg', 0.88)

  return photoCache[key]
}

function drawStar(ctx, point, mag, color, limit, size) {
  const strength = Math.max(0, limit - mag)
  const core = (0.9 + strength * 0.75) * size
  const halo = core * (mag < 1.5 ? 6 : 3.2)
  const [r, g, b] = color
  const glow = ctx.createRadialGradient(point[0], point[1], 0, point[0], point[1], halo)
  glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`)
  glow.addColorStop(core / halo, `rgba(${r}, ${g}, ${b}, 0.7)`)
  glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(point[0], point[1], halo, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(point[0], point[1], core * 0.45, 0, TAU)
  ctx.fill()
}

function drawGround(ctx, sample, rand) {
  ctx.save()
  ctx.translate(WIDTH / 2, HEIGHT / 2)
  ctx.rotate(sample.roll * RAD * 0.6)
  ctx.translate(-WIDTH / 2, -HEIGHT / 2)
  ctx.fillStyle = '#050509'

  if (sample.ground === 'trees') {
    ctx.beginPath()
    ctx.moveTo(-200, HEIGHT + 200)
    let x = -200
    while (x < WIDTH + 200) {
      const height = 70 + rand() * 120
      const width = 50 + rand() * 70
      const base = HEIGHT - 40 - rand() * 30
      if (rand() < 0.45) {
        ctx.lineTo(x, base)
        ctx.lineTo(x + width / 2, base - height * 1.6)
        ctx.lineTo(x + width, base)
      } else {
        ctx.quadraticCurveTo(x + width / 2, base - height * 1.3, x + width, base)
      }
      x += width * 0.8
    }
    ctx.lineTo(WIDTH + 200, HEIGHT + 200)
    ctx.closePath()
    ctx.fill()
  }

  if (sample.ground === 'roof') {
    ctx.beginPath()
    ctx.moveTo(-200, HEIGHT + 200)
    ctx.lineTo(-200, HEIGHT - 70)
    ctx.lineTo(380, HEIGHT - 210)
    ctx.lineTo(980, HEIGHT - 70)
    ctx.lineTo(1150, HEIGHT - 110)
    ctx.lineTo(1150, HEIGHT - 190)
    ctx.lineTo(1200, HEIGHT - 190)
    ctx.lineTo(1200, HEIGHT - 120)
    ctx.lineTo(WIDTH + 200, HEIGHT - 150)
    ctx.lineTo(WIDTH + 200, HEIGHT + 200)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()
}



// SOLVE

const resultCache = {}

function resultOf(key) {
  if (resultCache[key]) return resultCache[key]

  const sample = SAMPLES[key]
  const place = projector(sample)
  const shapes = []
  const labels = []
  const stars = []
  const deep = []

  for (const shape of SKY_SHAPES) {
    if (shape.group !== 'constellation') continue
    const paths = []
    let seen = 0
    for (const line of shape.lines) {
      const points = line.map(([ra, dec]) => place(ra, dec))
      if (points.some(point => inside(point))) seen += 1
      let path = ''
      points.forEach((point, index) => {
        if (!point) return
        path += `${path && points[index - 1] ? 'L' : 'M'}${point[0].toFixed(1)} ${point[1].toFixed(1)}`
      })
      if (path) paths.push(trim(points))
    }
    if (!seen) continue
    let spot = place(shape.ra, shape.dec)
    if (!inside(spot, 60)) {
      const all = shape.lines.flat().map(([ra, dec]) => place(ra, dec)).filter(point => inside(point, 60))
      spot = all.length ? [all.reduce((sum, point) => sum + point[0], 0) / all.length, all.reduce((sum, point) => sum + point[1], 0) / all.length - 30] : null
    }
    shapes.push({ id: shape.id, kind: 'con', name: shape.id, hint: shape.hint, paths, point: spot })
    if (spot) labels.push({ id: shape.id, kind: 'con', text: shape.id, point: spot, rank: 1 + shape.rank / 10 })
  }

  if (sample.fov > 10) {
    for (const star of SKY_STARS) {
      if (star.mag > sample.nameMag) continue
      const point = place(star.ra, star.dec)
      if (!inside(point, 30)) continue
      stars.push({ id: star.id, kind: 'star', name: star.id, hint: star.hint, point, mag: star.mag, tint: star.tint })
      labels.push({ id: star.id, kind: 'star', text: star.id, point, rank: 2 + star.mag / 10 })
    }
  } else {
    for (const feature of STAR_FIELD.features) {
      const name = STAR_NAMES[feature.id]?.name
      if (!name) continue
      const point = place(lonToHours(feature.geometry.coordinates[0]), feature.geometry.coordinates[1])
      if (!inside(point, 40)) continue
      const mag = feature.properties.mag
      stars.push({ id: name, kind: 'star', name, hint: SISTERS[name] ?? 'A named star in the cluster.', point, mag, tint: 'white' })
      labels.push({ id: name, kind: 'star', text: name, point, rank: 2 + mag / 10 })
    }
    stars.sort((a, b) => a.mag - b.mag)
  }

  for (const object of SKY_DEEP) {
    if (object.mag > sample.deepMag) continue
    const point = place(object.ra, object.dec)
    if (!inside(point, 30)) continue
    deep.push({ id: object.id, kind: 'deep', name: object.name === object.id ? object.id : `The ${object.name}`, hint: object.hint, point, con: object.con })
    labels.push({ id: object.id, kind: 'deep', text: object.name ?? object.id, point, rank: sample.cluster ? 0.5 : 3 })
  }

  const planets = planetsIn(sample, place).map(planet => ({ id: planet.name, kind: 'planet', name: planet.name, hint: PLANET_LINES[planet.name], point: planet.point, mag: planet.mag })).sort((a, b) => a.mag - b.mag)
  for (const planet of planets) labels.push({ id: planet.id, kind: 'planet', text: planet.name, point: planet.point, rank: planet.mag / 10 - 1 })

  if (!shapes.length && deep.length) {
    const host = SKY_SHAPES.find(shape => shape.id === deep[0].con)
    shapes.push({ id: host.id, kind: 'con', name: `In ${host.id}`, hint: `${host.hint} Your photo is a tiny patch of it.`, paths: [], point: null })
  }

  const middle = shape => shape.point ? Math.hypot(shape.point[0] - WIDTH / 2, shape.point[1] - HEIGHT / 2) : WIDTH
  shapes.sort((a, b) => middle(a) - middle(b))

  resultCache[key] = { shapes, stars: stars.slice(0, 8), deep, planets, labels }

  return resultCache[key]
}

function trim(points) {
  let path = ''
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1]
    const b = points[index]
    if (!a || !b) continue
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const gap = Math.min(14, length / 3)
    const ux = (b[0] - a[0]) / length
    const uy = (b[1] - a[1]) / length
    path += `M${(a[0] + ux * gap).toFixed(1)} ${(a[1] + uy * gap).toFixed(1)}L${(b[0] - ux * gap).toFixed(1)} ${(b[1] - uy * gap).toFixed(1)}`
  }

  return path
}

const SISTERS = {
  Alcyone: 'The brightest of the Seven Sisters.',
  Atlas: 'The sisters’ father, at the end of the dipper’s handle.',
  Electra: 'One of the Seven Sisters.',
  Maia: 'One of the Seven Sisters, wrapped in blue haze.',
  Merope: 'One of the Seven Sisters, with a bright patch of blue dust.',
  Taygeta: 'One of the Seven Sisters.',
  Pleione: 'The sisters’ mother, right beside Atlas.',
  Celaeno: 'One of the faintest of the Seven Sisters.',
  Asterope: 'A faint pair of stars at the cluster’s top.',
}

const PLANET_LINES = {
  Mercury: 'The smallest planet, always near the Sun.',
  Venus: 'The brightest planet, wrapped in clouds.',
  Mars: 'The red planet. Notice its rusty color in your photo!',
  Jupiter: 'The biggest planet. Binoculars show its moons.',
  Saturn: 'The ringed planet. A small telescope shows the rings.',
}



// LABEL FIT

function fitLabels(labels, width) {
  const ratio = width / WIDTH
  const placed = []
  const kept = new Map()

  for (const label of [...labels].sort((a, b) => a.rank - b.rank)) {
    const size = label.kind === 'con' ? 14 : label.kind === 'planet' ? 15 : 13
    const textWidth = label.text.length * size * 0.58 + (pills ? 18 : 4)
    const height = size * 1.4 + (pills ? 4 : 0)
    const x = label.point[0] * ratio
    const y = label.point[1] * ratio
    const spots = label.kind === 'con'
      ? [[x - textWidth / 2, y]]
      : [[x + 12, y], [x - 12 - textWidth, y], [x - textWidth / 2, y - height], [x - textWidth / 2, y + height]]

    for (const [left, middle] of spots) {
      const box = { left, right: left + textWidth, top: middle - height / 2, bottom: middle + height / 2 }
      if (box.left < 4 || box.right > width - 4 || box.top < 4 || box.bottom > HEIGHT * ratio - 4) continue
      if (box.right > width - 140 && box.top < 64) continue
      if (placed.some(other => box.left < other.right + 4 && box.right > other.left - 4 && box.top < other.bottom + 2 && box.bottom > other.top - 2)) continue
      placed.push(box)
      kept.set(label.id, { left: left / width * 100, top: middle / (HEIGHT * ratio) * 100, size })
      break
    }
  }

  return kept
}



// ICONS

function PhotoGlyph() {
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <rect x="4" y="8" width="36" height="28" rx="8" fill="var(--zenith)" />
      <path d="M4 30 Q14 22 22 28 T40 26 V30 Q40 36 34 36 H10 Q4 36 4 30 Z" fill="var(--snow-shade)" />
      <path d="M28 12 L29.6 16.4 L34 18 L29.6 19.6 L28 24 L26.4 19.6 L22 18 L26.4 16.4 Z" fill="var(--beak)" />
      <circle cx="13" cy="15" r="1.8" fill="var(--frost)" />
      <circle cx="17" cy="21" r="1.3" fill="var(--frost)" />
    </svg>
  )
}

function ManyStarsGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="8" cy="9" r="2.4" fill="var(--frost)" />
      <circle cx="20" cy="7" r="1.6" fill="var(--star-cream)" />
      <circle cx="15" cy="16" r="2" fill="var(--star-blue)" />
      <circle cx="24" cy="20" r="2.4" fill="var(--frost)" />
      <circle cx="7" cy="22" r="1.5" fill="var(--star-cream)" />
    </svg>
  )
}

function SteadyGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="9" cy="15" r="3.2" fill="var(--frost)" />
      <path d="M17 12 L26 9 M17 18 L26 15" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  )
}

function TreeGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="9" cy="8" r="1.6" fill="var(--frost)" />
      <circle cx="21" cy="6" r="1.3" fill="var(--frost)" />
      <path d="M15 9 L21 19 H18 L22 25 H8 L12 19 H9 Z" fill="var(--teal)" />
      <rect x="4" y="25" width="22" height="3" rx="1.5" fill="var(--snow-shade)" />
    </svg>
  )
}

function LockGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={{ flex: 'none', marginTop: 3 }}>
      <rect x="4" y="10" width="16" height="11" rx="4" fill="var(--teal)" />
      <path d="M8 10 V8 a4 4 0 0 1 8 0 V10" fill="none" stroke="var(--teal)" strokeWidth="2.4" />
    </svg>
  )
}

function KindGlyph({ kind, tint }) {
  if (kind === 'con') {
    return (
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <path d="M5 19 L11 7 L19 11 L16 20" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="5" cy="19" r="2.4" fill="var(--frost)" />
        <circle cx="11" cy="7" r="2.8" fill="var(--frost)" />
        <circle cx="19" cy="11" r="2.2" fill="var(--frost)" />
        <circle cx="16" cy="20" r="2" fill="var(--frost)" />
      </svg>
    )
  }

  if (kind === 'planet') {
    return (
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="7" fill={tint === 'Mars' ? 'var(--mars)' : 'var(--jupiter)'} />
        {tint === 'Jupiter' && <path d="M6.5 11 H19.5 M6.5 15 H19.5" stroke="var(--jupiter-belt)" strokeWidth="1.6" />}
      </svg>
    )
  }

  if (kind === 'deep') {
    return (
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="9" fill="var(--lilac)" opacity="0.35" />
        <circle cx="13" cy="13" r="5" fill="var(--lilac)" opacity="0.7" />
        <circle cx="11" cy="11" r="1.4" fill="var(--frost)" />
        <circle cx="15.5" cy="14" r="1.2" fill="var(--frost)" />
      </svg>
    )
  }

  const color = { orange: 'var(--star-orange)', red: 'var(--star-red)', yellow: 'var(--star-cream)', blue: 'var(--star-icy)' }[tint] ?? 'var(--frost)'

  return (
    <svg viewBox="0 0 26 26" aria-hidden="true">
      <path d="M13 3 L15.2 10.8 L23 13 L15.2 15.2 L13 23 L10.8 15.2 L3 13 L10.8 10.8 Z" fill={color} />
    </svg>
  )
}



// START

function Start({ onChoose, onSample }) {
  const [over, setOver] = useState(false)

  useEffect(() => {
    function paste(event) {
      const file = [...event.clipboardData.files].find(item => item.type.startsWith('image/'))
      if (file) onChoose(file)
    }
    window.addEventListener('paste', paste)

    return () => window.removeEventListener('paste', paste)
  }, [onChoose])

  return (
    <div className="ph-start">
      <section
        className={`ph-drop${over ? ' over' : ''}`}
        aria-labelledby="ph-share"
        onDragOver={event => { event.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={event => { event.preventDefault(); setOver(false); if (event.dataTransfer.files[0]) onChoose(event.dataTransfer.files[0]) }}
      >
        <IconWell><PhotoGlyph /></IconWell>
        <h2 id="ph-share" tabIndex="-1">Share a night photo</h2>
        <label>
          <input className="ph-file" type="file" accept="image/*" onChange={event => event.target.files[0] && onChoose(event.target.files[0])} />
          <span className="press">Choose a photo</span>
        </label>
        <p className="ph-or">or drop it here, or paste it</p>
        <p className="ph-note">Your photo is sent to astrometry.net, a free science service, to find its stars. We’ll ask before anything is sent.</p>
      </section>

      <Card className="ph-tips" labelledBy="ph-tips">
        <h2 id="ph-tips">What works best</h2>
        <ul>
          <li><IconWell><ManyStarsGlyph /></IconWell><span className="row-text"><strong>Lots of stars</strong><small>Night mode on phones helps a lot.</small></span></li>
          <li><IconWell><SteadyGlyph /></IconWell><span className="row-text"><strong>A steady shot</strong><small>So stars are dots, not streaks.</small></span></li>
          <li><IconWell><TreeGlyph /></IconWell><span className="row-text"><strong>Mostly sky</strong><small>Trees and roofs at the edges are fine!</small></span></li>
        </ul>
      </Card>

      <Card className="ph-samples" labelledBy="ph-samples">
        <h2 id="ph-samples">No photo handy? Try one of ours</h2>
        <ul>
          {Object.entries(SAMPLES).map(([key, sample]) => (
            <li key={key}>
              <button type="button" className="ph-sample" onClick={() => onSample(key)}>
                <img src={photoOf(key)} alt="" />
                <span><strong>{sample.title}</strong><small>{sample.caption}</small></span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}



// ASK

function Ask({ photo, onSend, onCancel }) {
  return (
    <Card className="ph-ask" labelledBy="ph-ask">
      <img src={photo} alt="The photo you chose" />
      <div>
        <h2 id="ph-ask" tabIndex="-1">Before we look</h2>
        <p>To find the stars, Starling sends a smaller copy of this photo to <strong>astrometry.net</strong>, a free science service run by the Canadian Astronomy Data Centre.</p>
        <p>They keep it on their servers, and we can’t delete it for you. It works best with photos of just sky.</p>
        <p className="ph-private"><LockGlyph />We take out where the photo was taken first. Your full-size photo stays on your device.</p>
        <div className="ph-actions">
          <PressButton onClick={onSend}>Find the stars</PressButton>
          <button type="button" className="ph-quiet soft-button" onClick={onCancel}>Not now</button>
        </div>
      </div>
    </Card>
  )
}



// WAIT

const STEPS = ['Sent', 'Waiting in line', 'Matching star patterns']

const TWINKLES = [[22, 30, 0], [64, 18, 0.6], [48, 52, 1.2], [80, 62, 0.3], [30, 70, 1.6], [70, 40, 2]]

function Wait({ photo, onDone, onStop }) {
  const [seconds, setSeconds] = useState(hold ? 72 : 0)
  const step = hold ? 1 : seconds < 2 ? 0 : seconds < 5 ? 1 : 2

  useEffect(() => {
    if (hold) return
    const timer = setInterval(() => setSeconds(value => value + 1), 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!hold && seconds >= 9) onDone()
  }, [seconds, onDone])

  return (
    <Card className="ph-wait" labelledBy="ph-wait">
      <div className="ph-wait-photo">
        <img src={photo} alt="" />
        {TWINKLES.map(([x, y, delay]) => (
          <svg key={`${x}-${y}`} className="ph-twinkle" viewBox="0 0 22 22" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }} aria-hidden="true">
            <path d="M11 1 L12.8 9.2 L21 11 L12.8 12.8 L11 21 L9.2 12.8 L1 11 L9.2 9.2 Z" fill="currentColor" />
          </svg>
        ))}
      </div>
      <div>
        <h2 id="ph-wait" tabIndex="-1">Looking for star patterns…</h2>
        <ol className="ph-steps">
          {STEPS.map((name, index) => (
            <li key={name} className={index < step ? 'done' : index === step ? 'now' : ''}>
              <span className="ph-dot" aria-hidden="true">{index < step ? '✓' : index === step ? '●' : '○'}</span>
              {name}
              <span className="visually-hidden">{index < step ? ' (done)' : index === step ? ' (now)' : ''}</span>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="visually-hidden">{STEPS[step]}</p>
        <p>This usually takes 1 to 3 minutes.</p>
        <p className="ph-clock">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
        <div className="ph-actions">
          <button type="button" className="ph-quiet soft-button" onClick={onStop}>Stop looking</button>
        </div>
      </div>
    </Card>
  )
}



// RESULT

function Result({ sampleKey, onAgain }) {
  const sample = SAMPLES[sampleKey]
  const result = resultOf(sampleKey)
  const photo = photoOf(sampleKey)
  const stage = useRef(null)
  const [width, setWidth] = useState(700)
  const [lines, setLines] = useState(true)
  const [picked, setPicked] = useState(null)
  const [more, setMore] = useState(false)

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(stage.current)

    return () => observer.disconnect()
  }, [])

  const kept = useMemo(() => fitLabels(result.labels, width), [result, width])
  const pickedItem = [...result.stars, ...result.planets, ...result.deep].find(item => item.id === picked)
  const featured = [...result.planets, ...result.shapes, ...result.stars, ...result.deep].find(item => item.id === picked) ?? result.planets[0] ?? result.shapes[0] ?? result.deep[0]
  const named = result.shapes.filter(shape => shape.paths.length).map(shape => shape.name)
  const groups = [
    ['Planets', result.planets],
    ['Constellations', more || !longList ? result.shapes : result.shapes.slice(0, 5)],
    ['Named stars', result.stars],
    ['Sky treasures', result.deep],
  ].filter(([, items]) => items.length)
  const all = [...result.shapes, ...result.planets, ...result.stars, ...result.deep]

  function pick(id) {
    setPicked(current => current === id ? null : id)
  }

  return (
    <div className="ph-result">
      <div>
        <Card className="ph-shot" labelledBy="ph-found">
          <div ref={stage} className={`ph-stage${lines ? '' : ' bare'}${picked ? ' picked' : ''}${pills ? ' pills' : ''}`}>
            <img src={photo} alt={named.length ? `Your photo, with lines drawn for ${listWords(named)}.` : `Your photo of ${result.deep[0]?.name ?? 'the sky'}.`} />
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
              {result.shapes.map(shape => shape.paths.map((path, index) => (
                <path key={`${shape.id}-${index}`} d={path} vectorEffect="non-scaling-stroke" className={picked === shape.id ? 'on' : ''} />
              )))}
            </svg>
            {result.labels.filter(label => kept.has(label.id)).map(label => (
              <button
                key={label.id}
                type="button"
                tabIndex="-1"
                aria-hidden="true"
                className={`ph-label ${label.kind}${picked === label.id ? ' on' : ''}`}
                style={{ left: `${kept.get(label.id).left}%`, top: `${kept.get(label.id).top}%` }}
                onClick={() => pick(label.id)}
              >
                {label.text}
              </button>
            ))}
            {pickedItem?.point && <span className="ph-ring" style={{ left: `${pickedItem.point[0] / WIDTH * 100}%`, top: `${pickedItem.point[1] / HEIGHT * 100}%` }} />}
            <button type="button" className="ph-switch" aria-pressed={lines} onClick={() => setLines(value => !value)}>
              Lines <span className="ph-track" aria-hidden="true" />
            </button>
          </div>
          <div className="ph-under">
            <h2 id="ph-found" tabIndex="-1">Found your stars!</h2>
            <p className="ph-note">{summary(sample, result)}</p>
            <div className="ph-actions">
              <PressButton onClick={() => savePicture(sampleKey, kept, width)}>Save picture</PressButton>
              <button type="button" className="ph-quiet soft-button" onClick={onAgain}>Try another photo</button>
            </div>
          </div>
        </Card>
      </div>

      <Card className="ph-list" labelledBy="ph-in">
        <h2 id="ph-in">In your photo</h2>
        {longList ? (
          <>
            <p className="ph-note">Tap one to find it in your photo.</p>
            {groups.map(([title, items]) => (
              <div key={title}>
                <h3>{title}</h3>
                <ul>
                  {items.map(item => (
                    <li key={item.id}>
                      <button type="button" className="ph-row" aria-pressed={picked === item.id} onClick={() => pick(item.id)}>
                        <IconWell><KindGlyph kind={item.kind} tint={item.kind === 'planet' ? item.name : item.tint} /></IconWell>
                        <span className="row-text"><strong>{item.name}</strong><small>{item.hint}</small></span>
                      </button>
                    </li>
                  ))}
                </ul>
                {title === 'Constellations' && result.shapes.length > 5 && (
                  <button type="button" className="ph-more soft-button" aria-expanded={more} onClick={() => setMore(value => !value)}>
                    {more ? 'Show fewer' : `Show ${result.shapes.length - 5} more around the edges`}
                  </button>
                )}
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="ph-feature" aria-live="polite">
              <IconWell><KindGlyph kind={featured.kind} tint={featured.kind === 'planet' ? featured.name : featured.tint} /></IconWell>
              <span className="row-text"><strong>{featured.name}</strong><small>{featured.hint}</small></span>
            </div>
            <p className="ph-note">Tap a name to learn about it and find it in your photo.</p>
            {groups.map(([title, items]) => (
              <div key={title} className="ph-chips">
                <h3>{title}</h3>
                <ul>
                  {items.map(item => (
                    <li key={item.id}>
                      <button type="button" className={`ph-chip ${item.kind}`} aria-pressed={picked === item.id} onClick={() => pick(item.id)}>{item.name}</button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}
        {noTime && (
          <div className="ph-when">
            <label htmlFor="ph-date"><strong>When did you take it?</strong> Add the date to see planets and the Moon.</label>
            <input id="ph-date" type="datetime-local" />
          </div>
        )}
        {advanced && (
          <dl className="ph-numbers">
            <dt>Center</dt><dd>RA {hours(sample.ra)}, Dec {sample.dec >= 0 ? '+' : '−'}{Math.abs(sample.dec).toFixed(1)}°</dd>
            <dt>Field</dt><dd>{fieldWords(sample.fov)} × {fieldWords(sample.fov * 0.75)}</dd>
            <dt>Rotation</dt><dd>{Math.abs(sample.roll)}° {sample.roll < 0 ? 'east of north' : 'west of north'}</dd>
            <dt>Scale</dt><dd>{(sample.fov * 3600 / WIDTH).toFixed(sample.fov < 10 ? 1 : 0)}″ per pixel</dd>
          </dl>
        )}
        <p className="ph-credit">Star positions found by astrometry.net. {all.length} things named.</p>
      </Card>
    </div>
  )
}

function listWords(names) {
  if (names.length < 3) return names.join(' and ')

  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

function summary(sample, result) {
  const width = sample.fov >= 10 ? `about ${Math.round(sample.fov / 5) * 5}° wide` : `just ${sample.fov.toFixed(1)}° wide, about seven full Moons across`
  const around = result.shapes.find(shape => shape.paths.length)?.name ?? result.deep[0]?.name

  return `Your photo shows a patch of sky ${width}, around ${around}.`
}

function hours(value) {
  const h = Math.floor(value)

  return `${h}h ${Math.round((value - h) * 60)}m`
}

function fieldWords(value) {
  return value >= 10 ? `${value.toFixed(0)}°` : `${(value * 60).toFixed(0)}′`
}



// SAVE

function savePicture(key, kept, width) {
  const result = resultOf(key)
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  const image = new Image()

  image.onload = () => {
    ctx.drawImage(image, 0, 0)
    ctx.strokeStyle = '#55bcab'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    for (const shape of result.shapes) {
      for (const path of shape.paths) ctx.stroke(new Path2D(path))
    }
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#0d0f28'
    ctx.shadowBlur = 10
    ctx.textAlign = 'left'
    for (const label of result.labels.filter(item => kept.has(item.id))) {
      const spot = kept.get(label.id)
      ctx.fillStyle = { con: '#55bcab', star: '#b4b6dc', planet: '#eef0fb', deep: '#8f86d6' }[label.kind]
      ctx.font = `${label.kind === 'planet' ? 900 : 700} ${Math.round(spot.size * WIDTH / width)}px Nunito`
      ctx.fillText(label.text, spot.left / 100 * WIDTH, spot.top / 100 * HEIGHT)
    }
    ctx.shadowBlur = 0
    ctx.textAlign = 'right'
    ctx.font = '600 34px Fraunces'
    ctx.fillStyle = 'rgba(246, 234, 208, 0.85)'
    ctx.fillText('✦ Starling', WIDTH - 36, HEIGHT - 40)
    const link = document.createElement('a')
    link.download = `starling-${key}.jpg`
    link.href = canvas.toDataURL('image/jpeg', 0.92)
    link.click()
  }

  image.src = photoOf(key)
}



// FAIL

function Fail({ photo, onAgain }) {
  return (
    <Card className="ph-fail" labelledBy="ph-fail">
      <img src={photo} alt="" />
      <div>
        <h2 id="ph-fail" tabIndex="-1">We couldn’t match the stars in this one</h2>
        <p>It happens a lot with night photos! It usually means:</p>
        <ul>
          <li><IconWell><ManyStarsGlyph /></IconWell><span className="row-text"><strong>Too few stars showed up</strong><small>Try Night mode, or a longer exposure.</small></span></li>
          <li><IconWell><SteadyGlyph /></IconWell><span className="row-text"><strong>The stars are streaks</strong><small>Lean the phone on something steady.</small></span></li>
          <li><IconWell><TreeGlyph /></IconWell><span className="row-text"><strong>Clouds, haze, or lots of ground</strong><small>Point a little higher next time.</small></span></li>
        </ul>
        <div className="ph-actions">
          <PressButton onClick={onAgain}>Try another photo</PressButton>
        </div>
      </div>
    </Card>
  )
}



// TOOL

const TITLES = {
  start: 'Photo star finder | Starling',
  ask: 'Photo star finder | Starling',
  wait: 'Looking for stars… | Starling',
  result: 'Found your stars! | Starling',
  fail: 'Photo star finder | Starling',
}

function PhotoTool() {
  const [state, setState] = useState(firstState)
  const [sampleKey, setSampleKey] = useState(firstSample)
  const [ownPhoto, setOwnPhoto] = useState(null)
  const first = useRef(true)
  const photo = ownPhoto ?? photoOf(sampleKey)

  useEffect(() => {
    document.title = TITLES[state]
    if (first.current) {
      first.current = false

      return
    }
    document.querySelector('.ph-page h2[tabindex="-1"]')?.focus()
    window.scrollTo({ top: 0 })
  }, [state])

  function choose(file) {
    setOwnPhoto(URL.createObjectURL(file))
    setState('ask')
  }

  function again() {
    setOwnPhoto(null)
    setState('start')
  }

  return (
    <main className="ph-page">
      <a className="ph-back" href="#tools"><span className="chevron left" aria-hidden="true" />Sky tools</a>
      <h1>Photo star finder</h1>
      <p className="ph-line">Share a night photo and we’ll name what’s in it!</p>

      {state === 'start' && <Start onChoose={choose} onSample={key => { setSampleKey(key); setState('result') }} />}
      {state === 'ask' && <Ask photo={photo} onSend={() => setState('wait')} onCancel={again} />}
      {state === 'wait' && <Wait photo={photo} onDone={() => { if (ownPhoto) setSampleKey('orion'); setOwnPhoto(null); setState('result') }} onStop={again} />}
      {state === 'result' && <Result sampleKey={sampleKey} onAgain={again} />}
      {state === 'fail' && <Fail photo={photo} onAgain={again} />}
    </main>
  )
}

function Page() {
  useEffect(() => {
    if (!redLight) return
    const timer = setTimeout(() => document.documentElement.setAttribute('data-light', 'red'), 50)

    return () => clearTimeout(timer)
  }, [])

  return (
    <MemoryRouter initialEntries={['/tools/photo']}>
      <PlaceProvider>
        <SettingsProvider>
          <Header />
          <PhotoTool />
          <Footer />
        </SettingsProvider>
      </PlaceProvider>
    </MemoryRouter>
  )
}



// SHEET

const FRAMES = [
  {
    title: '1. Start',
    note: 'One big yellow button (a real file picker), drop or paste on computers, the upload said plainly up front, tips, and sample photos that open instantly with no upload (idea from remove.bg).',
    query: 'state=start',
  },
  {
    title: '2. Before we look',
    note: 'Nothing is sent until “Find the stars” is pressed. The note says where the photo goes, that it is kept, and that the location is removed first.',
    query: 'state=ask',
  },
  {
    title: '3. Waiting',
    note: 'The photo dims with a few soft twinkles. Three real steps and a quiet clock show it hasn’t stalled. Opened on its own, it finishes after about 9 seconds.',
    query: 'state=wait&hold',
  },
  {
    title: '4. Result: Orion over the trees',
    note: 'Round 2 list: one card at the top tells about whatever you tapped (it starts on the planet or the main constellation), and everything in the photo is a short tappable name, grouped. Tapping a name lights it up in the photo and fills the card. Save picture really downloads the drawn photo in this mockup.',
    query: 'state=result&sample=orion',
  },
  {
    title: '4b. The longer list, from round 1',
    note: 'For comparison: every name with its own line, constellations capped at five. Round 2 (frame 4) replaced it with one “featured” card and tappable names, so the list stays about as tall as the photo.',
    query: 'state=result&sample=orion&list=rows',
  },
  {
    title: '5. Labels in rounded pills',
    note: 'The same result with each name in a soft dark pill instead of a glow. Easier to read over bright sky, but busier. Compare with 4.',
    query: 'state=result&sample=orion&labels=pill',
  },
  {
    title: '6. Leo with Mars and Jupiter',
    note: 'The real sky on Nov 21, 2026 before dawn: Mars and Jupiter sit together beside Leo. Planets are placed from the photo’s time.',
    query: 'state=result&sample=leo',
  },
  {
    title: '7. The Pleiades up close',
    note: 'A zoomed photo: too small for constellation lines, so the list says which constellation it sits in and names the sisters.',
    query: 'state=result&sample=pleiades',
  },
  {
    title: '8. A photo with no time saved',
    note: 'Many apps strip the time. Planets can’t be placed, so a quiet box asks for the date.',
    query: 'state=result&sample=leo&time=none',
  },
  {
    title: '9. When it can’t find the stars',
    note: 'Never blames the photo. Plain reasons, tips, and one yellow button to try again.',
    query: 'state=fail',
  },
  {
    title: '10. Advanced mode',
    note: 'Starling’s Advanced setting adds the center, field size, rotation and scale.',
    query: 'state=result&sample=orion&mode=advanced',
  },
  {
    title: '11. Red light',
    note: 'Lines and names follow red light on screen. The saved picture keeps normal colors.',
    query: 'state=result&sample=orion&light=red',
  },
]

function Sheet() {
  return (
    <main className="sheet">
      <h1>Photo star finder</h1>
      <p>Mockup round 1 for <code>/tools/photo</code>, from the approved plan (docs/superpowers/specs/2026-11-26-photo-tool-design.md). The sample “photos” are drawn here from real star positions, and the lines are placed the same way the real tool would place them from astrometry.net’s answer. Each frame is a computer and a phone. Open any full page to click through: choosing your own photo works too (its result shows the Orion sample, since nothing is really sent).</p>
      {FRAMES.map(frame => (
        <section key={frame.title}>
          <h2>{frame.title}</h2>
          <small>{frame.note} <a href={`?v=page&${frame.query.replace('&hold', '')}`}>Open the full page</a></small>
          <div className="frames">
            <div>
              <div className="frame wide"><iframe src={`?v=page&${frame.query}`} title={`${frame.title}, computer`} loading="lazy" /></div>
              <p className="frame-label">Computer</p>
            </div>
            <div>
              <div className="frame phone"><iframe src={`?v=page&${frame.query}`} title={`${frame.title}, phone`} loading="lazy" /></div>
              <p className="frame-label">Phone</p>
            </div>
          </div>
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')).render(variant ? <Page /> : <Sheet />)
