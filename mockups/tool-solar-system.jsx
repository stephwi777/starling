import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MemoryRouter } from 'react-router'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/components/ui/ui.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'
import { PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import { Clipped } from '../src/components/sky-icons/parts.jsx'
import ToolTitle from '../src/components/tools/ToolTitle.jsx'



// SETTINGS

const params = new URLSearchParams(location.search)
const variant = params.get('v')

const DAY = 24 * 60 * 60 * 1000
const AU_KM = 149597870.7
const SQUEEZE = 0.4
const MIN_DATE = new Date(1900, 0, 1).getTime()
const MAX_DATE = new Date(2100, 11, 31).getTime()
const ROTATE = Astronomy.Rotation_EQJ_ECL()

const BODIES = [
  { name: 'Mercury', years: 0.2408, year: '88 Earth days', fact: 'The smallest planet. Its days are hot enough to melt lead, its nights colder than Antarctica.' },
  { name: 'Venus', years: 0.6152, year: '225 Earth days', fact: 'It spins backwards, so the Sun rises in the west there. Clouds of acid hide its surface.' },
  { name: 'Earth', years: 1, year: '365 days', fact: 'The only place we know of with oceans on the surface, and the only one with birds.' },
  { name: 'Mars', years: 1.8808, year: '687 Earth days', fact: 'Home to Olympus Mons, a volcano almost three times as tall as Mount Everest.' },
  { name: 'Jupiter', years: 11.862, year: '12 Earth years', fact: 'Its Great Red Spot is a storm wider than Earth that has raged for at least 350 years.' },
  { name: 'Saturn', years: 29.457, year: '29 Earth years', fact: 'Its rings are mostly ice, some pieces as small as sand and some as big as houses.' },
  { name: 'Uranus', years: 84.011, year: '84 Earth years', fact: 'It rolls around the Sun on its side, so each pole gets 42 years of sunlight, then 42 of night.' },
  { name: 'Neptune', years: 164.79, year: '165 Earth years', fact: 'The windiest planet. Its storms blow faster than the speed of sound on Earth.' },
  { name: 'Pluto', years: 247.94, year: '248 Earth years', fact: 'A dwarf planet with a heart-shaped plain of nitrogen ice, seen up close by New Horizons in 2015.', dwarf: true },
]

const UNITS = {
  days: { label: 'Days', ms: DAY, play: 20 },
  months: { label: 'Months', ms: 30.44 * DAY, play: 4 },
  years: { label: 'Years', ms: 365.25 * DAY, play: 2 },
}

const STATES = [
  { id: 'today', name: 'Today', note: 'Opens on today with Earth picked, tilted a little. Drag the model, scrub the ruler, press Play.' },
  { id: 'jupiter', name: 'Jupiter picked, tilted more', note: 'The facts card for a planet you tap. The picked planet gets a ring and its orbit brightens.' },
  { id: 'real', name: 'Real distances', note: 'The inner planets shrink into a knot and merge into one “Inner planets” label. Tap it to zoom in. Pluto joins.' },
  { id: 'top', name: 'Straight down, in 2031', note: 'Top-down view on a future date, closest to in-the-sky.org’s orrery.' },
]

const START = {
  today: { pick: 'Earth', tilt: 28, turn: 0 },
  jupiter: { pick: 'Jupiter', tilt: 52, turn: 30 },
  real: { pick: 'Neptune', tilt: 28, turn: 0, real: true },
  top: { pick: 'Saturn', tilt: 0, turn: 0, date: new Date(2031, 5, 21).getTime() },
}[variant] ?? { pick: 'Earth', tilt: 28, turn: 0 }



// MATH

function helio(name, time) {
  const vector = Astronomy.HelioVector(name, new Date(time))
  const { x, y, z } = Astronomy.RotateVector(ROTATE, vector)

  return { x, y, z }
}

function length({ x, y, z }) {
  return Math.hypot(x, y, z)
}

function squeeze(point, power) {
  const distance = length(point)
  if (distance === 0) return point
  const scale = distance ** power / distance

  return { x: point.x * scale, y: point.y * scale, z: point.z * scale }
}

function project(point, view, scale, center) {
  const turn = (view.turn * Math.PI) / 180
  const tilt = (view.tilt * Math.PI) / 180
  const x = point.x * Math.cos(turn) - point.y * Math.sin(turn)
  const y = point.x * Math.sin(turn) + point.y * Math.cos(turn)
  const down = -(y * Math.cos(tilt)) - point.z * Math.sin(tilt)
  const depth = -y * Math.sin(tilt) + point.z * Math.cos(tilt)

  return { x: center.x + x * scale, y: center.y - down * scale, depth }
}

function sampleOrbit(body, time) {
  const steps = 180
  const span = body.years * 365.25 * DAY
  const start = body.name === 'Pluto' ? time - span / 2 : time

  return Array.from({ length: steps }, (_, i) => helio(body.name, start + (span * i) / steps))
}



// WORDS

function longDate(time) {
  return new Date(time).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}

function sunWords(au) {
  if (au < 0.5) return 'Less than half as far out as Earth'
  if (au < 0.9) return 'About three-quarters as far out as Earth'
  if (au < 1.1) return 'About as far out as Earth'
  if (au < 3) return `About ${au.toFixed(1)} times as far out as Earth`

  return `About ${Math.round(au)} times as far out as Earth`
}

function kmWords(au) {
  const km = au * AU_KM
  if (km >= 1e9) return `${(km / 1e9).toFixed(1)} billion km`

  return `${Math.round(km / 1e6)} million km`
}



// EARTH

function Earth() {
  return (
    <Clipped shape={<circle r="7.4" />}>
      <circle r="7.4" fill="var(--earth-sea)" />
      <path d="M-6 -3 Q-3 -6 0 -4.6 Q2 -3.6 1 -1.4 Q-0.6 0.6 -3 0.2 Q-5.4 -0.4 -6 -3 Z" fill="var(--earth-land)" />
      <path d="M1.6 2 Q4.6 0.6 6.4 2.8 Q6 5.6 3 6.4 Q0.4 5.6 1.6 2 Z" fill="var(--earth-land)" />
    </Clipped>
  )
}

function BodyIcon({ name }) {
  return name === 'Earth' ? <Earth /> : <PlanetIcon name={name} />
}



// STARS

const STARS = Array.from({ length: 70 }, (_, i) => {
  const seed = Math.sin(i * 91.7) * 10000

  return { x: seed - Math.floor(seed), y: Math.abs(Math.sin(i * 12.9)) , r: i % 7 === 0 ? 1.3 : 0.8 }
})



// MOTION

function useStill() {
  const [still, setStill] = useState(false)

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const check = () => setStill(media.matches || document.documentElement.classList.contains('still'))
    const watcher = new MutationObserver(check)
    check()
    media.addEventListener('change', check)
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    return () => {
      media.removeEventListener('change', check)
      watcher.disconnect()
    }
  }, [])

  return still
}

function useSize(ref) {
  const [size, setSize] = useState({ width: 300, height: 300 })

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(ref.current)

    return () => observer.disconnect()
  }, [ref])

  return size
}



// MODEL

function Model({ time, view, setView, power, showPluto, pick, onPick, label }) {
  const box = useRef(null)
  const { width, height } = useSize(box)
  const pointers = useRef(new Map())
  const moved = useRef(0)
  const startTime = useRef(time)
  const orbits = useMemo(() => BODIES.map(body => sampleOrbit(body, startTime.current)), [])

  const bodies = BODIES.filter(body => showPluto || !body.dwarf)
  const reach = (showPluto ? 49.5 : 30.5) ** power
  const edge = Math.max(28, Math.min(40, width * 0.1))
  const fit = Math.min(width / 2 - edge, (height / 2 - 28) / Math.max(Math.cos((view.tilt * Math.PI) / 180), 0.3))
  const scale = (fit / reach) * view.zoom
  const center = { x: width / 2, y: height / 2 }
  const sun = project({ x: 0, y: 0, z: 0 }, view, scale, center)
  const sunSize = Math.max(10, Math.min(width, height) * 0.03)

  const places = bodies.map(body => {
    const real = helio(body.name, time)
    const spot = project(squeeze(real, power), view, scale, center)

    return { ...body, real, ...spot }
  })

  const kept = []
  const knot = []
  ;[...places].sort((a, b) => length(b.real) - length(a.real)).forEach(place => {
    const crowded = [sun, ...kept].some(other => Math.hypot(other.x - place.x, other.y - place.y) < (other === sun ? sunSize + 8 : 24))
    if (crowded) knot.push(place)
    else kept.push(place)
  })
  if (knot.length === 1) kept.push(knot.pop())

  const paths = bodies.map(body => {
    const points = orbits[BODIES.indexOf(body)].map(point => project(squeeze(point, power), view, scale, center))

    return { name: body.name, d: `M${points.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z` }
  })

  const iconScale = Math.max(1, Math.min(1.6, width / 560))
  const labels = placeLabels(kept, pick, sun, sunSize, iconScale, width, height)
  const behind = kept.filter(place => place.depth < 0).sort((a, b) => a.depth - b.depth)
  const front = kept.filter(place => place.depth >= 0).sort((a, b) => a.depth - b.depth)

  function down(event) {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    moved.current = 0
  }

  function move(event) {
    const last = pointers.current.get(event.pointerId)
    if (!last) return
    const dx = event.clientX - last.x
    const dy = event.clientY - last.y
    moved.current += Math.abs(dx) + Math.abs(dy)

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)[1]
      const before = Math.hypot(a.x - b.x, a.y - b.y)
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y)
      setView(v => ({ ...v, tilt: clamp(v.tilt - dy / 4, 0, 88), zoom: clamp(v.zoom * (after / before), 0.6, 60) }))
    } else if (event.pointerType === 'touch') {
      setView(v => ({ ...v, turn: v.turn + dx / 3 }))
    } else {
      setView(v => ({ ...v, turn: v.turn + dx / 3, tilt: clamp(v.tilt - dy / 3, 0, 88) }))
    }

    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function up(event) {
    pointers.current.delete(event.pointerId)
    if (moved.current > 6) return
    const target = event.target.closest('[data-pick]')
    if (!target) return
    if (target.dataset.pick === 'knot') setView(v => ({ ...v, zoom: clamp(v.zoom * 5, 0.6, 60) }))
    else onPick(target.dataset.pick)
  }

  function wheel(event) {
    if (document.activeElement !== event.currentTarget) return
    event.preventDefault()
    setView(v => ({ ...v, zoom: clamp(v.zoom * (event.deltaY < 0 ? 1.12 : 1 / 1.12), 0.6, 60) }))
  }

  function key(event) {
    const moves = {
      ArrowLeft: v => ({ ...v, turn: v.turn - 10 }),
      ArrowRight: v => ({ ...v, turn: v.turn + 10 }),
      ArrowUp: v => ({ ...v, tilt: clamp(v.tilt + 8, 0, 88) }),
      ArrowDown: v => ({ ...v, tilt: clamp(v.tilt - 8, 0, 88) }),
      '+': v => ({ ...v, zoom: clamp(v.zoom * 1.25, 0.6, 60) }),
      '=': v => ({ ...v, zoom: clamp(v.zoom * 1.25, 0.6, 60) }),
      '-': v => ({ ...v, zoom: clamp(v.zoom / 1.25, 0.6, 60) }),
    }
    if (!moves[event.key]) return
    event.preventDefault()
    setView(moves[event.key])
  }

  function Planet({ place }) {
    const picked = place.name === pick
    const spot = labels[place.name]

    return (
      <g transform={`translate(${place.x} ${place.y})`} data-pick={place.name} className="planet">
        <circle r="22" fill="transparent" />
        {picked && <circle r={15 * iconScale} className="pick-ring" />}
        <g transform={`scale(${iconScale})`}><BodyIcon name={place.name} /></g>
        {spot && <text x={spot.x} y={spot.y} textAnchor={spot.anchor} className="name">{place.name}</text>}
        {spot && place.name === 'Earth' && <text x={spot.x} y={spot.y + 16} textAnchor={spot.anchor} className="here">You are here</text>}
      </g>
    )
  }

  return (
    <div className="model" ref={box}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        tabIndex="0"
        role="img"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={wheel}
        onKeyDown={key}
      >
        <defs>
          <radialGradient id="sun-glow">
            <stop offset="0" stopColor="var(--beak)" stopOpacity="0.45" />
            <stop offset="0.45" stopColor="var(--bronze)" stopOpacity="0.14" />
            <stop offset="1" stopColor="var(--bronze)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g aria-hidden="true">
          {STARS.map((star, i) => <circle key={i} cx={star.x * width} cy={star.y * height} r={star.r} fill="var(--star-blue)" opacity="0.5" />)}

          {paths.map(path => <path key={path.name} d={path.d} className={path.name === pick ? 'orbit picked' : 'orbit'} />)}

          {behind.map(place => <Planet key={place.name} place={place} />)}

          <circle cx={sun.x} cy={sun.y} r={sunSize * 4.2} fill="url(#sun-glow)" />
          <circle cx={sun.x} cy={sun.y} r={sunSize} fill="var(--beak)" />
          <circle cx={sun.x - sunSize * 0.25} cy={sun.y - sunSize * 0.25} r={sunSize * 0.55} fill="var(--moon)" opacity="0.55" />

          {front.map(place => <Planet key={place.name} place={place} />)}

          {knot.length > 1 && (
            <g transform={`translate(${sun.x} ${sun.y - sunSize - 26})`} data-pick="knot" className="planet">
              <rect x="-62" y="-20" width="124" height="44" rx="22" fill="transparent" />
              <rect x="-58" y="-15" width="116" height="30" rx="15" className="knot" />
              <text y="5" textAnchor="middle" className="name">Inner planets</text>
            </g>
          )}
        </g>
      </svg>
    </div>
  )
}

function placeLabels(kept, pick, sun, sunSize, iconScale, width, height) {
  const gap = 16 * iconScale
  const blocks = [
    { x: sun.x - sunSize, y: sun.y - sunSize, w: sunSize * 2, h: sunSize * 2 },
    ...kept.map(place => ({ x: place.x - 12 * iconScale, y: place.y - 12 * iconScale, w: 24 * iconScale, h: 24 * iconScale })),
  ]
  const spots = {}

  const rank = place => (place.name === pick ? 0 : place.name === 'Earth' ? 1 : 2)

  ;[...kept].sort((a, b) => rank(a) - rank(b)).forEach(place => {
    const w = Math.max(place.name.length * 8, place.name === 'Earth' ? 80 : 0)
    const h = place.name === 'Earth' ? 34 : 18
    const options = [
      { box: { x: place.x + gap, y: place.y - 13, w, h }, spot: { x: gap, y: 5, anchor: 'start' } },
      { box: { x: place.x - gap - w, y: place.y - 13, w, h }, spot: { x: -gap, y: 5, anchor: 'end' } },
      { box: { x: place.x - w / 2, y: place.y + gap - 4, w, h }, spot: { x: 0, y: gap + 9, anchor: 'middle' } },
      { box: { x: place.x - w / 2, y: place.y - gap - h - 2, w, h }, spot: { x: 0, y: -gap - h + 11, anchor: 'middle' } },
    ]
    const fits = option => {
      const { box } = option
      const inside = box.x > 6 && box.y > 6 && box.x + box.w < width - 6 && box.y + box.h < height - 30
      return inside && !blocks.some(b => box.x + 3 < b.x + b.w && box.x + box.w - 3 > b.x && box.y + 2 < b.y + b.h && box.y + box.h - 2 > b.y)
    }
    const choice = options.find(fits) ?? (rank(place) < 2 ? options[0] : null)
    if (choice) blocks.push(choice.box)
    spots[place.name] = choice?.spot
  })

  return spots
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}



// VIEW CONTROLS

function Glyph({ d, flip }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={flip ? { scale: '-1 1' } : undefined}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const GLYPHS = {
  turn: 'M12 17c-4.4 0-8-2.2-8-5s3.6-5 8-5 8 2.2 8 5c0 1.5-1 2.8-2.6 3.7M17.6 12.3v4h-4',
  edge: 'M3.5 12a8.5 3 0 1 0 17 0 8.5 3 0 1 0-17 0',
  above: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
  zoomIn: 'M12 6v12M6 12h12',
  zoomOut: 'M6 12h12',
  reset: 'M5 12a7 7 0 1 0 2-5M5 4v4h4',
}

function ViewControls({ setView, real, setReal }) {
  const buttons = [
    ['Turn left', 'turn', v => ({ ...v, turn: v.turn - 20 }), true],
    ['Turn right', 'turn', v => ({ ...v, turn: v.turn + 20 })],
    ['Tilt toward side view', 'edge', v => ({ ...v, tilt: clamp(v.tilt + 15, 0, 88) })],
    ['Tilt toward top view', 'above', v => ({ ...v, tilt: clamp(v.tilt - 15, 0, 88) })],
    ['Zoom in', 'zoomIn', v => ({ ...v, zoom: clamp(v.zoom * 1.4, 0.6, 60) })],
    ['Zoom out', 'zoomOut', v => ({ ...v, zoom: clamp(v.zoom / 1.4, 0.6, 60) })],
  ]

  return (
    <div className="view-controls">
      <div className="icon-buttons">
        {buttons.map(([name, glyph, change, flip]) => (
          <button key={name} type="button" className="soft-button icon" aria-label={name} title={name} onClick={() => setView(change)}>
            <Glyph d={GLYPHS[glyph]} flip={flip} />
          </button>
        ))}
      </div>

      <div className="view-extra">
        <button type="button" className="soft-button text" onClick={() => setView(v => ({ ...v, turn: 0, tilt: 28, zoom: 1 }))}>
          <Glyph d={GLYPHS.reset} /> Reset view
        </button>

        <button type="button" role="switch" aria-checked={real} className="switch" onClick={() => setReal(!real)}>
          <span className="track"><span className="thumb" /></span>
          Real distances
        </button>
      </div>
    </div>
  )
}



// DAY RULER

function Ruler({ time, unit, onTime, onStep }) {
  const strip = useRef(null)
  const { width } = useSize(strip)
  const drag = useRef(null)
  const spacing = 14
  const ms = UNITS[unit].ms
  const half = width / 2
  const reach = (half / spacing + 2) * ms

  const ticks = []
  const cursor = new Date(time - reach)
  if (unit === 'days') cursor.setHours(0, 0, 0, 0)
  if (unit === 'months') cursor.setDate(1)
  if (unit === 'years') cursor.setMonth(0, 1)
  if (unit !== 'days') cursor.setHours(0, 0, 0, 0)

  while (cursor.getTime() < time + reach && ticks.length < 400) {
    const t = cursor.getTime()
    const x = half + ((t - time) / ms) * spacing
    const major = unit === 'days' ? cursor.getDate() === 1 : unit === 'months' ? cursor.getMonth() === 0 : cursor.getFullYear() % 10 === 0
    const text = unit === 'days'
      ? cursor.toLocaleDateString('en-US', { month: 'short' })
      : unit === 'months'
        ? String(cursor.getFullYear())
        : `${cursor.getFullYear()}s`
    ticks.push({ t, x, major, text })
    if (unit === 'days') cursor.setDate(cursor.getDate() + 1)
    if (unit === 'months') cursor.setMonth(cursor.getMonth() + 1)
    if (unit === 'years') cursor.setFullYear(cursor.getFullYear() + 1)
  }

  function down(event) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, time }
  }

  function move(event) {
    if (!drag.current) return
    const dx = event.clientX - drag.current.x
    onTime(drag.current.time - (dx / spacing) * ms, false)
  }

  function key(event) {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -10, PageUp: 10 }
    if (event.key === 'Home') onTime(MIN_DATE, true)
    else if (event.key === 'End') onTime(MAX_DATE, true)
    else if (steps[event.key]) onStep(steps[event.key])
    else return
    event.preventDefault()
  }

  return (
    <div
      ref={strip}
      className="ruler"
      tabIndex="0"
      role="slider"
      aria-label="Date"
      aria-valuemin={MIN_DATE}
      aria-valuemax={MAX_DATE}
      aria-valuenow={Math.round(time)}
      aria-valuetext={longDate(time)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => { drag.current = null }}
      onPointerCancel={() => { drag.current = null }}
      onKeyDown={key}
    >
      <svg width={width} height="64" aria-hidden="true">
        {ticks.map(tick => (
          <g key={tick.t}>
            <line x1={tick.x} x2={tick.x} y1={tick.major ? 14 : 22} y2="44" className={tick.major ? 'tick major' : 'tick'} />
            {tick.major && <text x={tick.x} y="60" textAnchor="middle">{tick.text}</text>}
          </g>
        ))}
        <rect x={half - 2} y="6" width="4" height="44" rx="2" fill="var(--beak)" />
      </svg>
    </div>
  )
}

function TimeControls({ time, setTime, unit, setUnit, playing, setPlaying, still, announce }) {
  function step(count) {
    const next = new Date(time)
    if (unit === 'days') next.setDate(next.getDate() + count)
    if (unit === 'months') next.setMonth(next.getMonth() + count)
    if (unit === 'years') next.setFullYear(next.getFullYear() + count)
    setTime(clamp(next.getTime(), MIN_DATE, MAX_DATE))
    announce(longDate(next))
  }

  return (
    <section className="time" aria-label="Date">
      <div className="time-head">
        <h2>{longDate(time)}</h2>
        <button type="button" className="soft-button text" onClick={() => { setTime(Date.now()); announce(`Today, ${longDate(Date.now())}`) }}>Today</button>
      </div>

      <Ruler time={time} unit={unit} onTime={(t, speak) => { setTime(clamp(t, MIN_DATE, MAX_DATE)); if (speak) announce(longDate(t)) }} onStep={step} />

      <div className="time-row">
        <div className="units" role="radiogroup" aria-label="Each step moves">
          {Object.entries(UNITS).map(([id, { label }]) => (
            <button key={id} type="button" role="radio" aria-checked={unit === id} className="unit" onClick={() => setUnit(id)}>{label}</button>
          ))}
        </div>

        <div className="steps">
          <button type="button" className="soft-button icon" aria-label={`Back one ${unit.slice(0, -1)}`} title={`Back one ${unit.slice(0, -1)}`} onClick={() => step(-1)}>
            <Glyph d="M15 6l-6 6 6 6" />
          </button>
          {!still && (
            <button type="button" className="press play" onClick={() => setPlaying(!playing)}>
              {playing ? 'Pause' : 'Play'}
            </button>
          )}
          <button type="button" className="soft-button icon" aria-label={`Forward one ${unit.slice(0, -1)}`} title={`Forward one ${unit.slice(0, -1)}`} onClick={() => step(1)}>
            <Glyph d="M9 6l6 6-6 6" />
          </button>
        </div>
      </div>
    </section>
  )
}



// FACTS CARD

function Facts({ name, time }) {
  const body = BODIES.find(b => b.name === name)
  const real = helio(name, time)
  const earth = helio('Earth', time)
  const fromSun = length(real)
  const fromEarth = length({ x: real.x - earth.x, y: real.y - earth.y, z: real.z - earth.z })

  return (
    <section className="facts" aria-labelledby="facts-title" aria-live="polite">
      <div className="facts-head">
        <span className="well" aria-hidden="true"><svg viewBox="-13 -13 26 26"><BodyIcon name={name} /></svg></span>
        <div>
          <h2 id="facts-title">{name}</h2>
          {body.dwarf && <p className="quiet">A dwarf planet</p>}
        </div>
      </div>

      {name === 'Earth' ? (
        <dl>
          <div>
            <dt>Home!</dt>
            <dd>We’re about {kmWords(fromSun)} from the Sun on this date.<small>{fromSun.toFixed(3)} AU</small></dd>
          </div>
          <div>
            <dt>A year here</dt>
            <dd>Lasts {body.year}, one trip around the Sun.</dd>
          </div>
        </dl>
      ) : (
        <dl>
          <div>
            <dt>From the Sun</dt>
            <dd>{sunWords(fromSun)}<small>{fromSun.toFixed(2)} AU, {kmWords(fromSun)}</small></dd>
          </div>
          <div>
            <dt>From us</dt>
            <dd>About {kmWords(fromEarth)} away<small>{fromEarth.toFixed(2)} AU</small></dd>
          </div>
          <div>
            <dt>A year here</dt>
            <dd>Lasts {body.year}</dd>
          </div>
        </dl>
      )}

      <p className="fact">{body.fact}</p>

      {name !== 'Earth' && <a className="card-link" href="#tonight">Look for it tonight</a>}
    </section>
  )
}



// PLANET LIST

function PlanetList({ time, showPluto, pick, onPick }) {
  const bodies = BODIES.filter(body => showPluto || !body.dwarf)

  return (
    <section className="list" aria-labelledby="list-title">
      <h2 id="list-title">The planets, from the Sun out</h2>
      <ul>
        {bodies.map(body => {
          const au = length(helio(body.name, time))

          return (
            <li key={body.name}>
              <button type="button" aria-pressed={pick === body.name} onClick={() => onPick(body.name)}>
                <span className="well" aria-hidden="true"><svg viewBox="-13 -13 26 26"><BodyIcon name={body.name} /></svg></span>
                <span className="row-text">
                  <strong>{body.name}{body.dwarf ? ' (dwarf planet)' : ''}</strong>
                  <small>{body.name === 'Earth' ? 'You are here' : sunWords(au)}</small>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}



// SOLAR SYSTEM

function SolarSystem() {
  const still = useStill()
  const [time, setTime] = useState(START.date ?? Date.now())
  const [view, setView] = useState({ turn: START.turn, tilt: START.tilt, zoom: 1 })
  const [real, setReal] = useState(Boolean(START.real))
  const [power, setPower] = useState(START.real ? 1 : SQUEEZE)
  const [pick, setPick] = useState(START.pick)
  const [unit, setUnit] = useState('days')
  const [playing, setPlaying] = useState(false)
  const [spoken, setSpoken] = useState('')
  const touched = useRef(false)

  function moveView(change) {
    touched.current = true
    setView(change)
  }

  useEffect(() => {
    if (still) return
    let frame
    let begin
    const tick = now => {
      if (touched.current) return
      begin ??= now
      const t = Math.min(1, (now - begin) / 2400)
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      setView(v => ({ ...v, turn: START.turn + 20 * eased }))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    const wait = setTimeout(() => { frame = requestAnimationFrame(tick) }, 900)

    return () => {
      clearTimeout(wait)
      cancelAnimationFrame(frame)
    }
  }, [still])

  useEffect(() => {
    const target = real ? 1 : SQUEEZE
    if (!real && pick === 'Pluto') setPick('Neptune')
    if (still) {
      setPower(target)
      setView(v => ({ ...v, zoom: 1 }))
      return
    }
    const from = power
    const begin = performance.now()
    let frame
    const tick = now => {
      const t = Math.min(1, (now - begin) / 1500)
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      setPower(from + (target - from) * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    setView(v => ({ ...v, zoom: 1 }))
    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [real, still])

  useEffect(() => {
    if (!playing || still) return
    let last = performance.now()
    let frame
    const tick = now => {
      const seconds = (now - last) / 1000
      last = now
      setTime(t => {
        const next = t + UNITS[unit].play * UNITS[unit].ms * seconds
        if (next >= MAX_DATE) setPlaying(false)
        return Math.min(next, MAX_DATE)
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [playing, unit, still])

  const label = `Model of the solar system on ${longDate(time)}. ${real ? 'Real distances.' : 'Distances squeezed to fit.'} Arrow keys turn and tilt it, plus and minus zoom.`

  return (
    <main className="solar">
      <div className="inner">
        <ToolTitle>Solar system view</ToolTitle>
        <p className="intro">Here’s where the planets are around the Sun today. Give it a spin!</p>

        <div className="layout">
          <div className="stage">
            <div className="model-wrap">
              <Model time={time} view={view} setView={moveView} power={power} showPluto={real} pick={pick} onPick={setPick} label={label} />
              <p className="note">Planets drawn much bigger than real. {real ? 'Distances true to scale.' : 'Distances squeezed to fit.'}</p>
            </div>
            <ViewControls setView={moveView} real={real} setReal={setReal} />
            <TimeControls time={time} setTime={setTime} unit={unit} setUnit={setUnit} playing={playing} setPlaying={setPlaying} still={still} announce={setSpoken} />
          </div>

          <Facts name={pick} time={time} />
        </div>

        <PlanetList time={time} showPluto={real} pick={pick} onPick={setPick} />

        <p className="visually-hidden" aria-live="polite">{spoken}</p>
      </div>
    </main>
  )
}

function Page() {
  return (
    <MemoryRouter initialEntries={['/tools/solar-system']}>
      <PlaceProvider>
        <SettingsProvider>
          <Header />
          <SolarSystem />
          <Footer />
        </SettingsProvider>
      </PlaceProvider>
    </MemoryRouter>
  )
}



// TILE SCENES

function SceneTilted() {
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <rect width="320" height="200" fill="var(--sky-night)" />
      <radialGradient id="tile-glow"><stop offset="0" stopColor="var(--beak)" stopOpacity="0.4" /><stop offset="1" stopColor="var(--bronze)" stopOpacity="0" /></radialGradient>
      {[52, 90, 132].map(r => <ellipse key={r} cx="160" cy="104" rx={r} ry={r * 0.42} fill="none" stroke="var(--mist)" strokeOpacity="0.3" strokeWidth="1.5" />)}
      <circle cx="160" cy="104" r="40" fill="url(#tile-glow)" />
      <circle cx="160" cy="104" r="12" fill="var(--beak)" />
      <g transform="translate(118 126) scale(1.2)"><Earth /></g>
      <g transform="translate(240 80) scale(1.4)"><PlanetIcon name="Saturn" /></g>
      <g transform="translate(66 92) scale(1.1)"><PlanetIcon name="Mars" /></g>
    </svg>
  )
}

function SceneTop() {
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <rect width="320" height="200" fill="var(--sky-night)" />
      {[34, 58, 84].map(r => <circle key={r} cx="160" cy="100" r={r} fill="none" stroke="var(--mist)" strokeOpacity="0.3" strokeWidth="1.5" />)}
      <circle cx="160" cy="100" r="11" fill="var(--beak)" />
      <g transform="translate(184 76)"><Earth /></g>
      <g transform="translate(108 128) scale(1.1)"><PlanetIcon name="Venus" /></g>
      <g transform="translate(238 108) scale(1.3)"><PlanetIcon name="Jupiter" /></g>
    </svg>
  )
}

const SCENES = [
  { id: 'A', name: 'Tilted dish', note: 'Three orbits on a tilted plane, Saturn in front: says “turn me”.', Scene: SceneTilted },
  { id: 'B', name: 'From above', note: 'A calm top-down orrery, closest to the classic view.', Scene: SceneTop },
]



// SHEET

function Sheet() {
  return (
    <main className="sheet">
      <h1>Solar system view mockup</h1>
      <p>The real header and footer around the tool, using the real planet positions. Everything inside each frame works: drag the model, tap planets, scrub the ruler, press Play, switch on Real distances. Wide screens on the left (shrunk to fit), phones on the right.</p>

      {STATES.map(state => (
        <div key={state.id}>
          <h2>{state.name}</h2>
          <small>{state.note} <a href={`?v=${state.id}`} target="_blank" rel="noreferrer">Open full size</a></small>

          <div className="frames">
            <div className="wide-frame"><iframe title={`${state.name}, wide`} src={`?v=${state.id}`} /></div>
            <iframe className="phone-frame" title={`${state.name}, phone`} src={`?v=${state.id}`} />
          </div>
        </div>
      ))}

      <h2>Tools page tile</h2>
      <small>Two ideas for the tile picture.</small>
      <div className="frames">
        {SCENES.map(({ id, name, note, Scene }) => (
          <div key={id} className="tile-sample">
            <div className="tool-art"><Scene /></div>
            <div className="tool-text">
              <h3>{id}. {name}</h3>
              <p>{note}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}



// RENDER

createRoot(document.getElementById('root')).render(variant ? <Page /> : <Sheet />)
