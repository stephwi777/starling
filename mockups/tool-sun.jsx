import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/components/moon/MoonPanel.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'
import MoonRuler from '../src/components/moon/MoonRuler.jsx'
import { clock } from '../src/sky/words.js'



// OPTIONS

const params = new URLSearchParams(location.search)
const variant = params.get('v')
const BUSY = variant === 'busy'
const PLACE = { name: 'Kansas City', timeZone: 'America/Chicago', country: 'US' }
const RAD = Math.PI / 180
const DISK = 0.4
const SLOT = 15 * 60 * 1000
const HOUR = 60 * 60 * 1000
const DAY_TURN = 13.2
const EARTH_DEGREES = 12742 / 12140
const EARTH_AREA = 42
const GLASSES_AREA = 1000
const SDO = 'https://sdo.gsfc.nasa.gov/assets/img'
const NOAA = 'https://services.swpc.noaa.gov'



// VIEWS

const VIEWS = [
  { id: 'sunspots', label: 'Sunspots', code: 'HMIIC', ratio: 0.4705, kept: true, line: 'The Sun’s surface in ordinary light, the way a solar filter shows it. Dark spots are cooler patches where magnetism holds back the heat.' },
  { id: 'flares', label: 'Flares', code: '0131', ratio: 0.395, kept: false, line: 'Very hot gas, over 10 million degrees. Flares show up here as sudden bright white flashes.' },
  { id: 'loops', label: 'Glowing loops', code: '0171', ratio: 0.395, kept: false, line: 'The Sun’s outer air. Glowing loops trace magnetism arching up above the sunspots.' },
  { id: 'magnetic', label: 'Magnetic field', code: 'HMIB', ratio: 0.4705, kept: true, line: 'Magnetism on the surface. White areas point one way and black areas the other. Groups with both packed close together are most likely to flare.' },
]



// BUSY SAMPLE

const BUSY_NOW = new Date('2024-05-10T00:00:00Z')

const BUSY_FILES = {
  '0131': `${SDO}/browse/2024/05/10/20240510_000532_1024_0131.jpg`,
  '0171': `${SDO}/browse/2024/05/10/20240510_000710_1024_0171.jpg`,
}

const BUSY_GROUPS = [
  { region: 3664, location: 'S18W33', area: 2400, extent: 17, spots: 62, mag: 'BGD', c: 99, m: 90, x: 50, cEvents: 4, mEvents: 3, xEvents: 1 },
  { region: 3663, location: 'N06W62', area: 380, extent: 9, spots: 14, mag: 'BG', c: 80, m: 40, x: 10, cEvents: 2, mEvents: 1, xEvents: 0 },
  { region: 3668, location: 'N23E57', area: 90, extent: 5, spots: 4, mag: 'B', c: 25, m: 5, x: 1, cEvents: 0, mEvents: 0, xEvents: 0 },
  { region: 3667, location: 'N27E08', area: 120, extent: 2, spots: 1, mag: 'A', c: 10, m: 1, x: 1, cEvents: 0, mEvents: 0, xEvents: 0 },
]

const BUSY_FLARES = [
  { time: '2024-05-09T17:44:00Z', size: 'X1.1' },
  { time: '2024-05-09T09:13:00Z', size: 'X2.2' },
  { time: '2024-05-08T21:40:00Z', size: 'M9.8' },
  { time: '2024-05-08T12:04:00Z', size: 'M8.7' },
  { time: '2024-05-08T05:09:00Z', size: 'X1.0' },
  { time: '2024-05-07T16:20:00Z', size: 'M2.4' },
  { time: '2024-05-06T06:35:00Z', size: 'X4.5' },
  { time: '2024-05-05T11:54:00Z', size: 'C8.1' },
]



// ADDRESSES

const pad = n => String(n).padStart(2, '0')

function stamp(date) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}_${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00`
}

function archive(code, date, size = 1024) {
  return `${SDO}/browse/${date.getUTCFullYear()}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${stamp(date)}_${size}_${code}.jpg`
}

function latest(code) {
  return `${SDO}/latest/latest_1024_${code}.jpg?slot=${Math.floor(Date.now() / SLOT)}`
}

function loads(src) {
  return new Promise(resolve => {
    const image = new Image()

    image.onload = () => resolve(true)
    image.onerror = () => resolve(false)
    image.src = src
  })
}

async function newestSlot() {
  const start = Math.floor((Date.now() - 20 * 60 * 1000) / SLOT) * SLOT

  for (let i = 0; i < 24; i++) {
    const time = new Date(start - i * SLOT)

    if (await loads(archive('HMIIC', time, 256))) return time
  }

  return new Date(start - 4 * SLOT)
}



// DATA

async function getJson(path) {
  const answer = await fetch(`${NOAA}${path}`)

  return answer.json()
}

function fromNoaa(entry) {
  return {
    region: entry.region,
    location: entry.location,
    date: entry.observed_date,
    area: entry.area,
    extent: entry.extent,
    spots: entry.number_spots,
    mag: entry.mag_class,
    c: entry.c_flare_probability,
    m: entry.m_flare_probability,
    x: entry.x_flare_probability,
    cEvents: entry.c_xray_events ?? 0,
    mEvents: entry.m_xray_events ?? 0,
    xEvents: entry.x_xray_events ?? 0,
  }
}

function useSunData() {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (BUSY) {
      setData({
        now: BUSY_NOW,
        days: { '2024-05-10': BUSY_GROUPS.map(group => ({ ...group, date: '2024-05-10' })) },
        flares: BUSY_FLARES,
        chances: { c: 99, m: 90, x: 75 },
        storm: { level: 4, when: 'tonight and tomorrow' },
      })
      return
    }

    Promise.all([
      newestSlot(),
      getJson('/json/solar_regions.json'),
      getJson('/json/goes/primary/xray-flares-7-day.json'),
      getJson('/json/solar_probabilities.json'),
      getJson('/products/noaa-scales.json'),
    ]).then(([now, regions, flares, chances, scales]) => {
      const days = {}

      regions.forEach(entry => {
        if (!entry.number_spots || !entry.area) return

        days[entry.observed_date] = [...(days[entry.observed_date] ?? []), fromNoaa(entry)]
      })

      const today = [...chances].sort((a, b) => b.date.localeCompare(a.date))[0]
      const ahead = ['1', '2', '3'].map(key => ({ level: Number(scales[key]?.G?.Scale ?? 0), date: scales[key]?.DateStamp })).filter(day => day.level > 0)

      setData({
        now,
        days,
        flares: flares.filter(flare => /^[CMX]/.test(flare.max_class)).map(flare => ({ time: flare.max_time, size: flare.max_class })),
        chances: { c: today.c_class_1_day, m: today.m_class_1_day, x: today.x_class_1_day },
        storm: ahead.length ? { level: Math.max(...ahead.map(day => day.level)), when: whenWords(ahead[0].date) } : null,
      })
    })
  }, [])

  return data
}

function whenWords(date) {
  const day = new Date(`${date}T12:00:00`)
  const today = new Date()

  if (day.toDateString() === today.toDateString()) return 'today'

  return `by ${new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(day)}`
}



// SUN GEOMETRY

function tiltB0(date) {
  const jd = date.getTime() / 86400000 + 2440587.5
  const k = (73.6667 + 1.3958333 * (jd - 2396758) / 36525) * RAD
  const lambda = Astronomy.SunPosition(date).elon * RAD

  return Math.asin(Math.sin(lambda - k) * Math.sin(7.25 * RAD))
}

function parseLocation(location) {
  const found = /([NS])(\d+)([EW])(\d+)/.exec(location)
  const lat = Number(found[2]) * (found[1] === 'S' ? -1 : 1)
  const lon = Number(found[4]) * (found[3] === 'E' ? -1 : 1)

  return { lat, lon }
}

function groupAt(group, time) {
  const measured = new Date(`${group.date}T00:00:00Z`)
  const { lat, lon } = parseLocation(group.location)
  const turned = lon + DAY_TURN * (time - measured) / (24 * HOUR)
  const b0 = tiltB0(time)
  const x = Math.cos(lat * RAD) * Math.sin(turned * RAD)
  const y = -(Math.sin(lat * RAD) * Math.cos(b0) - Math.cos(lat * RAD) * Math.cos(turned * RAD) * Math.sin(b0))

  return { ...group, lat, lon: turned, x, y, visible: Math.abs(turned) < 88 }
}

function groupsFor(days, time) {
  const date = time.toISOString().slice(0, 10)
  const known = Object.keys(days).filter(day => day <= date).sort()
  const pick = known.at(-1) ?? Object.keys(days).sort()[0]

  if (!pick) return []

  return days[pick].map(group => groupAt(group, time)).filter(group => group.visible).sort((a, b) => b.area - a.area)
}



// WORDS

const MAG_WORDS = {
  A: 'Simple and calm',
  B: 'A little tangled',
  G: 'Tangled',
  BG: 'Tangled',
  BD: 'Very tangled, most likely to flare',
  GD: 'Very tangled, most likely to flare',
  BGD: 'Very tangled, most likely to flare',
}

const MAG_CODES = { A: 'α', B: 'β', G: 'γ', BG: 'βγ', BD: 'βδ', GD: 'γδ', BGD: 'βγδ' }

const G_WORDS = { 1: 'a minor', 2: 'a moderate', 3: 'a strong', 4: 'a severe', 5: 'an extreme' }

function earths(n) {
  if (n < 0.75) return 'smaller than Earth'
  if (n < 1.5) return 'about 1 Earth'

  return `about ${Math.round(n)} Earths`
}

function widthWords(group) {
  const n = group.extent * EARTH_DEGREES

  return n < 0.75 ? 'Smaller than Earth' : `${earths(n)[0].toUpperCase()}${earths(n).slice(1)} wide`
}

function areaWords(group) {
  const n = group.area / EARTH_AREA

  if (n < 0.75) return 'Its dark spots together cover less than one Earth.'

  return `Its dark spots together cover ${n < 1.5 ? 'about as much as 1 Earth' : `about as much as ${Math.round(n)} Earths`}.`
}

function turningWords(group) {
  if (group.lon < -30) return `Turning into view. It’ll face Earth in about ${Math.max(1, Math.round(-group.lon / DAY_TURN))} days.`
  if (group.lon <= 30) return 'Facing Earth right now.'

  const days = Math.round((90 - group.lon) / DAY_TURN)

  return days < 1 ? 'Turning out of view today.' : `Turning out of view in about ${days} day${days === 1 ? '' : 's'}.`
}

function shortTurning(group) {
  if (group.lon < -30) return 'Turning into view'
  if (group.lon <= 30) return 'Facing Earth'

  return 'Turning out of view'
}

function flareKind(size) {
  return { C: 'Small', M: 'Medium', X: 'Big' }[size[0]]
}

function dayTime(date) {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: PLACE.timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(date)

  return `${day} · ${clock(date, PLACE.timeZone)}`
}

function lowerFirst(text) {
  return `${text[0].toLowerCase()}${text.slice(1)}`
}

function summary(groups, flares, now) {
  const recent = flares.filter(flare => now - new Date(flare.time) < 24 * HOUR)
  const biggest = recent.map(flare => flare.size).sort((a, b) => 'CMX'.indexOf(b[0]) - 'CMX'.indexOf(a[0]) || parseFloat(b.slice(1)) - parseFloat(a.slice(1)))[0]
  const spots = groups.length === 0
    ? 'No sunspots today. A spotless Sun!'
    : `${groups.length} sunspot group${groups.length === 1 ? '' : 's'} today, the biggest ${lowerFirst(widthWords(groups[0]))}.`
  const flareLine = recent.length === 0
    ? 'No flares bigger than tiny in the past day.'
    : `${recent.length} flare${recent.length === 1 ? '' : 's'} in the past day, the biggest ${flareKind(biggest).toLowerCase()} (${biggest}).`
  const mood = !biggest || biggest[0] === 'C' ? 'A calm day on the Sun.' : biggest[0] === 'M' ? 'A busy day on the Sun!' : 'A very busy day on the Sun!'

  return `${spots} ${flareLine} ${mood}`
}



// GLYPHS

function FlareGlyph({ size, scale = 24 }) {
  const rays = { C: 4, M: 6, X: 8 }[size[0]] ?? 4
  const long = { C: 7, M: 9, X: 11 }[size[0]] ?? 7

  return (
    <svg className="flare-glyph" viewBox="-12 -12 24 24" width={scale} height={scale} aria-hidden="true">
      <circle r="4" fill="currentColor" />
      {Array.from({ length: rays }, (_, i) => {
        const a = (i / rays) * Math.PI * 2

        return <line key={i} x1={Math.cos(a) * 6} y1={Math.sin(a) * 6} x2={Math.cos(a) * long} y2={Math.sin(a) * long} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      })}
    </svg>
  )
}

function SpotGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <circle cx="9" cy="10" r="3" fill="var(--moon-dark)" />
      <circle cx="15" cy="15" r="2" fill="var(--moon-dark)" />
    </svg>
  )
}

function EyeGlyph() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <path d="M3 14 C7 7 21 7 25 14 C21 21 7 21 3 14 Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="14" cy="14" r="3.6" fill="currentColor" />
    </svg>
  )
}

function GlassesGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <rect x="4" y="14" width="14" height="11" rx="5" fill="currentColor" />
      <rect x="22" y="14" width="14" height="11" rx="5" fill="currentColor" />
      <path d="M18 18 Q20 16 22 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

function PinholeGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <rect x="5" y="8" width="12" height="24" rx="3" fill="currentColor" />
      <circle cx="11" cy="20" r="1.8" fill="var(--high)" />
      <path d="M13 20 L31 13 M13 20 L31 27" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 3" opacity="0.7" />
      <rect x="31" y="10" width="4" height="20" rx="2" fill="currentColor" />
    </svg>
  )
}

function ScopeGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <rect x="6" y="15" width="22" height="9" rx="4" transform="rotate(-25 17 19)" fill="currentColor" />
      <rect x="27" y="6" width="6" height="14" rx="3" transform="rotate(-25 30 13)" fill="var(--beak)" />
      <path d="M16 24 L11 34 M18 24 L23 34" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

function AuroraGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      <path d="M4 26 C10 12 16 22 21 14 C26 6 31 18 36 10 L36 22 C31 30 26 18 21 26 C16 34 10 24 4 34 Z" fill="currentColor" />
    </svg>
  )
}

function TurnGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 14 A8 8 0 0 1 19 9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M15 8 L19.5 9 L20 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}



// RULER DAYS

function localParts(date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: PLACE.timeZone, hour: 'numeric', hourCycle: 'h23', day: 'numeric', year: 'numeric', month: 'numeric' }).formatToParts(date)

  return Object.fromEntries(parts.map(part => [part.type, part.value]))
}

function rulerFor(now) {
  const end = Math.floor(now / HOUR) * HOUR
  const first = end - 7 * 24 * HOUR
  const notches = []
  const days = []
  let lastKey = null

  for (let t = first; t <= end; t += HOUR) {
    const time = new Date(t)
    const parts = localParts(time)
    const key = `${parts.year}-${parts.month}-${parts.day}`

    if (key !== lastKey) {
      days.push({ noon: new Date(t + 12 * HOUR), day: Number(parts.day) })
      lastKey = key
    }

    const hour = Number(parts.hour)
    notches.push({ time, night: days.length - 1, kind: hour === 0 ? 'noon' : hour === 12 ? 'midnight' : 'hour' })
  }

  if (now.getTime() !== end) notches.push({ time: now, night: days.length - 1, kind: 'hour' })

  return { notches, days, home: notches.length - 1 }
}



// PICTURE

function pictureFor(view, time, newest) {
  if (BUSY && newest && !view.kept) return BUSY_FILES[view.code]
  if (newest && !view.kept) return latest(view.code)
  if (!view.kept) return archive('HMIIC', time)

  return archive(view.code, time)
}

function Picture({ src, view, shownView, label }) {
  const [ready, setReady] = useState(false)

  useEffect(() => setReady(false), [src])

  return (
    <div className="sun-photo" role="img" aria-label={label} style={{ clipPath: `circle(${shownView.kept ? 41 : 46}% at 50% 50%)` }}>
      {!ready && <p className="sun-wait">Loading NASA’s picture…</p>}
      <img src={src} alt="" style={{ width: `${(DISK / shownView.ratio) * 100}%`, opacity: ready ? 1 : 0 }} onLoad={() => setReady(true)} />
    </div>
  )
}



// MARKERS

function Markers({ groups, selected, zoom, onPick }) {
  return groups.map(group => (
    <button
      key={group.region}
      type="button"
      className={`sun-marker${selected === group.region ? ' chosen' : ''}`}
      style={{ left: `${50 + group.x * DISK * 100}%`, top: `${50 + group.y * DISK * 100}%`, scale: `${1 / zoom}` }}
      aria-label={`Sunspot group ${group.region}, ${lowerFirst(widthWords(group))}`}
      onClick={() => onPick(group.region)}
    >
      <span className="sun-ring" aria-hidden="true" />
      <span className="sun-number" aria-hidden="true">{group.region}</span>
    </button>
  ))
}



// CARD

function Card({ group, onBack }) {
  const glasses = group.area >= GLASSES_AREA

  return (
    <div className="sun-card" role="region" aria-labelledby="sun-card-title">
      <button type="button" className="sun-back" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 6 L8.5 12 L14.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Sunspots today
      </button>

      <h2 id="sun-card-title">Sunspot group {group.region}</h2>
      <p className="sun-kind">{widthWords(group)} · {group.spots} spot{group.spots === 1 ? '' : 's'}</p>

      <p className="sun-turning"><TurnGlyph />{turningWords(group)}</p>

      <dl className="sun-rows">
        <div><dt>Size</dt><dd>{areaWords(group)}</dd></div>
        <div><dt>Can you see it yourself?</dt><dd>{glasses ? 'Yes! It’s big enough to spot through eclipse glasses.' : 'Too small to see without a telescope and a solar filter.'}</dd></div>
        <div><dt>Calm or tangled</dt><dd>{MAG_WORDS[group.mag] ?? 'Not measured today'} <small>{MAG_CODES[group.mag] ? `(${MAG_CODES[group.mag]})` : ''}</small></dd></div>
        <div><dt>Flare chances today</dt><dd>Small {group.c ?? 0}% · Medium {group.m ?? 0}% · Big {group.x ?? 0}%</dd></div>
        <div><dt>Flares it made today</dt><dd>{group.cEvents + group.mEvents + group.xEvents === 0 ? 'None yet' : [group.xEvents && `${group.xEvents} big`, group.mEvents && `${group.mEvents} medium`, group.cEvents && `${group.cEvents} small`].filter(Boolean).join(', ')}</dd></div>
      </dl>
      <p className="sun-kind"><small>NOAA active region {group.region}</small></p>
    </div>
  )
}



// ARROWS

const AHEAD = 'M10 15 H20 M15.5 10.5 L20 15 L15.5 19.5'

function HomeArrow({ shown, onClick }) {
  return (
    <button type="button" className={`moon-home${shown ? '' : ' away'}`} aria-label="Back to now" tabIndex={shown ? 0 : -1} onClick={onClick}>
      <svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">
        <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d={AHEAD} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}



// SUN TODAY

const ZOOMS = [1, 1.5, 2]

function clampPan(pan, zoom) {
  const room = (1 - 1 / zoom) / 2

  return { x: Math.max(-room, Math.min(room, pan.x)), y: Math.max(-room, Math.min(room, pan.y)) }
}

function SunToday({ data }) {
  const ruler = useRef(null)
  const stage = useRef(null)
  const drag = useRef(null)
  const sky = useMemo(() => rulerFor(data.now), [data])
  const [index, setIndex] = useState(sky.home)
  const [glide, setGlide] = useState(false)
  const [viewId, setViewId] = useState(params.get('view') ?? 'sunspots')
  const [selected, setSelected] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })

  const notch = sky.notches[index]
  const newest = index === sky.home
  const view = VIEWS.find(item => item.id === viewId)
  const shownView = !newest && !view.kept ? VIEWS[0] : view
  const src = pictureFor(view, notch.time, newest)
  const groups = useMemo(() => groupsFor(data.days, notch.time), [data, notch])
  const todayGroups = useMemo(() => groupsFor(data.days, data.now), [data])
  const chosen = groups.find(group => group.region === selected)
  const dayWords = new Intl.DateTimeFormat('en-US', { timeZone: PLACE.timeZone, weekday: 'long', month: 'short', day: 'numeric' }).format(notch.time)
  const timeLine = `${dayWords} at ${clock(notch.time, PLACE.timeZone)}`
  const aiaNewest = newest && !view.kept && !BUSY
  const pictureLine = aiaNewest
    ? 'NASA’s newest picture, taken within about the last hour.'
    : !newest && !view.kept
      ? `NASA only keeps today’s ${view.label} picture handy. Here are the sunspots that day.`
      : null
  const big = data.flares.find(flare => /^[MX]/.test(flare.size) && data.now - new Date(flare.time) < 72 * HOUR)
  const label = `NASA picture of the Sun, ${shownView.label.toLowerCase()} view, ${timeLine}, with ${groups.length} sunspot group${groups.length === 1 ? '' : 's'} marked.`

  const stepTo = (target, smooth) => {
    setGlide(smooth)
    setIndex(Math.max(0, Math.min(sky.home, target)))
  }

  function zoomTo(next) {
    setZoom(next)
    setPan(current => clampPan(current, next))
  }

  function pointerDown(event) {
    if (zoom === 1 || event.target.closest('button')) return

    drag.current = { x: event.clientX, y: event.clientY, pan }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function pointerMove(event) {
    if (!drag.current) return

    const width = stage.current.clientWidth * zoom

    setPan(clampPan({ x: drag.current.pan.x + (event.clientX - drag.current.x) / width, y: drag.current.pan.y + (event.clientY - drag.current.y) / width }, zoom))
  }

  function keyDown(event) {
    const moves = { ArrowLeft: [0.06, 0], ArrowRight: [-0.06, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }

    if (event.target !== event.currentTarget) return
    if (event.key === '+' || event.key === '=') zoomTo(ZOOMS.find(z => z > zoom) ?? 2)
    else if (event.key === '-') zoomTo([...ZOOMS].reverse().find(z => z < zoom) ?? 1)
    else if (moves[event.key] && zoom > 1) setPan(current => clampPan({ x: current.x + moves[event.key][0], y: current.y + moves[event.key][1] }, zoom))
    else return

    event.preventDefault()
  }

  return (
    <main className="sun-page">
      <div className="inner">
        <h1>The Sun today{BUSY && <span className="sun-sample">Sample: May 10, 2024</span>}</h1>
        <p className="sun-line">{summary(todayGroups, data.flares, data.now)}</p>

        <div className="sun-strip">
          <EyeGlyph />
          <p>Never look at the Sun without a proper solar filter.</p>
          <a href="#safely">How to look safely</a>
        </div>



        {/* PICTURE */}

        <div className="sun-main">
          <div className="sun-stage-box">
            <ul className="sun-views" aria-label="Choose a view of the Sun">
              {VIEWS.map(item => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === viewId} onClick={() => setViewId(item.id)}>{item.label}</button>
                </li>
              ))}
            </ul>

            <div className="sun-stage-wrap">
            <div
              ref={stage}
              className={`sun-stage${zoom > 1 ? ' zoomed' : ''}`}
              tabIndex={0}
              aria-label="Sun picture. Use plus and minus to zoom, arrow keys to move around when zoomed."
              onPointerDown={pointerDown}
              onPointerMove={pointerMove}
              onPointerUp={() => { drag.current = null }}
              onKeyDown={keyDown}
            >
              <div className="sun-zoom-layer" style={{ transform: `scale(${zoom}) translate(${pan.x * 100}%, ${pan.y * 100}%)` }}>
                <Picture src={src} view={view} shownView={shownView} label={label} />
                <Markers groups={groups} selected={selected} zoom={zoom} onPick={setSelected} />
              </div>

              {zoom === 1 && (
                <div className="sun-earth">
                  <i style={{ width: `max(3px, ${(DISK * 2 / 109) * 100}cqw)`, aspectRatio: 1 }} />
                  <span>Earth, to scale</span>
                </div>
              )}
            </div>

            <div className="sun-zoom">
              <button type="button" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => zoomTo(ZOOMS.find(z => z > zoom) ?? 2)}>+</button>
              <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomTo([...ZOOMS].reverse().find(z => z < zoom) ?? 1)}>−</button>
            </div>
            </div>

            <p className="sun-seeing"><strong>{shownView.label}:</strong> {shownView.line}{pictureLine && <><br />{pictureLine}</>}</p>
          </div>



          {/* SIDE */}

          <div className="sun-side">
            {chosen ? (
              <Card group={chosen} onBack={() => setSelected(null)} />
            ) : (
              <>
                <h2>{newest ? 'Sunspots today' : `Sunspots on ${dayWords.split(',')[0]}`}</h2>
                {groups.length > 0 ? (
                  <ul className="sun-groups">
                    {groups.map(group => (
                      <li key={group.region}>
                        <button type="button" onClick={() => setSelected(group.region)}>
                          <span className="sun-well" aria-hidden="true"><SpotGlyph /></span>
                          <span>
                            <strong>Group {group.region}</strong>
                            <small>{widthWords(group)} · {shortTurning(group)}</small>
                          </span>
                          <svg className="sun-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9.5 6 L15.5 12 L9.5 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="sun-empty">No sunspots on the side facing us. Try the Glowing loops view, it’s never empty!</p>
                )}

                <div>
                  <h3>Chance of a flare today</h3>
                  <ul className="sun-chances">
                    <li><FlareGlyph size="C" /><span>Small</span><b>{data.chances.c}%</b></li>
                    <li><FlareGlyph size="M" /><span>Medium</span><b>{data.chances.m}%</b></li>
                    <li><FlareGlyph size="X" /><span>Big</span><b>{data.chances.x}%</b></li>
                  </ul>
                </div>
              </>
            )}
          </div>



          {/* RULER */}

          <div className="sun-ruler-box">
            <div className="moon-title">
              <span />
              <div>
                <p className="moon-phase">{newest ? 'Newest picture' : 'Earlier this week'}</p>
                <p className={`moon-night${newest ? ' tonight' : ''}`}>{timeLine}</p>
              </div>
              <HomeArrow shown={!newest} onClick={() => { stepTo(sky.home, false); ruler.current.focus() }} />
            </div>

            <MoonRuler
              ref={ruler}
              notches={sky.notches}
              nights={sky.days}
              tonightNight={-1}
              index={index}
              glide={glide}
              timeZone={PLACE.timeZone}
              valueText={timeLine}
              onMove={(target, smooth) => stepTo(target, smooth)}
              onStep={direction => stepTo(index + direction, true)}
              onNight={direction => stepTo(index + direction * 24, true)}
              onHome={() => stepTo(sky.home, false)}
            />
          </div>
        </div>



        {/* FLARES */}

        <section className="sun-section">
          <h2>Flares this week</h2>
          <p>Flares are graded by letter, and each letter is 10 times stronger than the last. C is small. M is medium and can briefly disturb radio near the poles. X is big.</p>
          {data.flares.length > 0 ? (
            <ul className="sun-flares">
              {[...data.flares].sort((a, b) => new Date(b.time) - new Date(a.time)).map(flare => (
                <li key={flare.time}>
                  <span className="sun-well" aria-hidden="true"><FlareGlyph size={flare.size} scale={28} /></span>
                  <span><strong>{flareKind(flare.size)} flare</strong> <small>· {flare.size}</small></span>
                  <small>{dayTime(new Date(flare.time))}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p>No flares bigger than tiny this week. The Sun’s resting!</p>
          )}
        </section>



        {/* AURORA */}

        {(data.storm || big) && (
          <section className="sun-aurora">
            <span className="sun-well" aria-hidden="true"><AuroraGlyph /></span>
            <div>
              <h2>Could this bring an aurora?</h2>
              <p>
                {data.storm ? `NOAA expects ${G_WORDS[data.storm.level]} geomagnetic storm ${data.storm.when}. ` : ''}
                Big flares often send a cloud of solar material toward Earth, and it can spark auroras a day or two later.
              </p>
            </div>
          </section>
        )}



        {/* SAFELY */}

        <section className="sun-section" id="safely">
          <h2>See it yourself, safely</h2>
          <p className="sun-warning">Never look at the Sun directly, or through binoculars, a telescope or a camera, without a proper solar filter. It can blind you in seconds, and it doesn’t hurt while it happens.</p>

          <div className="sun-ways">
            <div className="sun-way">
              <span className="sun-well" aria-hidden="true"><GlassesGlyph /></span>
              <h3>Eclipse glasses</h3>
              <p>Only ones made to the ISO 12312-2 standard. Sunglasses aren’t safe, even very dark ones.</p>
              <p className="sun-today">{todayGroups.some(group => group.area >= GLASSES_AREA) ? `Today: group ${todayGroups.find(group => group.area >= GLASSES_AREA).region} is big enough to spot this way!` : 'Today: the spots are too small to see this way.'}</p>
            </div>
            <div className="sun-way">
              <span className="sun-well" aria-hidden="true"><PinholeGlyph /></span>
              <h3>Pinhole or projection</h3>
              <p>Let sunlight through a pinhole, or through binoculars, onto white card. Look at the card, never through the binoculars.</p>
            </div>
            <div className="sun-way">
              <span className="sun-well" aria-hidden="true"><ScopeGlyph /></span>
              <h3>A telescope with a solar filter</h3>
              <p>The filter must cover the front of the telescope. Never use the small filters that screw into the eyepiece. They can crack.</p>
            </div>
          </div>
        </section>

        <p className="sun-credit">Pictures courtesy of NASA/SDO and the AIA, EVE, and HMI science teams. Sunspot and flare data from NOAA’s Space Weather Prediction Center.{BUSY ? ' Sample day: group numbers, positions and flare list are approximate.' : ' Mockup: markers are placed from NOAA’s positions and may be a little off.'}</p>
      </div>
    </main>
  )
}



// PAGE

function Loading() {
  return <main className="sun-page"><div className="inner"><h1>The Sun today</h1><p className="sun-line">Asking NASA and NOAA for today’s Sun…</p></div></main>
}

function Page() {
  const data = useSunData()

  return (
    <MemoryRouter initialEntries={['/tools/sun']}>
      <PlaceProvider>
        <SettingsProvider>
          <Header />
          {data ? <SunToday data={data} /> : <Loading />}
          <Footer />
        </SettingsProvider>
      </PlaceProvider>
    </MemoryRouter>
  )
}



// TILE SCENES

function SceneHills() {
  return (
    <svg viewBox="0 0 270 150" aria-hidden="true">
      <rect width="270" height="150" fill="var(--high)" />
      <circle cx="150" cy="92" r="52" fill="var(--beak)" />
      <circle cx="132" cy="78" r="6" fill="var(--bronze-shade)" />
      <circle cx="141" cy="84" r="3" fill="var(--bronze-shade)" />
      <circle cx="170" cy="100" r="4" fill="var(--bronze-shade)" />
      <path d="M0 120 C50 96 90 108 140 116 C190 124 230 100 270 108 L270 150 L0 150 Z" fill="var(--far-hills)" />
      <path d="M0 134 C60 122 120 138 180 130 C220 125 250 128 270 132 L270 150 L0 150 Z" fill="var(--horizon)" />
    </svg>
  )
}

function SceneLoop() {
  return (
    <svg viewBox="0 0 270 150" aria-hidden="true">
      <rect width="270" height="150" fill="var(--high)" />
      <circle cx="70" cy="170" r="130" fill="var(--bronze)" />
      <circle cx="70" cy="170" r="130" fill="none" stroke="var(--beak)" strokeWidth="6" />
      <path d="M150 62 C160 18 214 18 214 72" fill="none" stroke="var(--teal)" strokeWidth="9" strokeLinecap="round" />
      <path d="M150 62 C160 18 214 18 214 72" fill="none" stroke="var(--star-teal)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="96" cy="88" r="7" fill="var(--bronze-shade)" />
      <circle cx="110" cy="96" r="4" fill="var(--bronze-shade)" />
      <circle cx="40" cy="110" r="5" fill="var(--bronze-shade)" />
      <circle cx="232" cy="28" r="2" fill="var(--frost)" />
      <circle cx="252" cy="58" r="1.5" fill="var(--frost)" />
    </svg>
  )
}



// SHEET

function Sheet() {
  return (
    <main className="sheet">
      <h1>The Sun today</h1>
      <p>Mockup for the Sun tool (<code>/tools/sun</code>), round 1. Both pages use the real Starling header, footer and Moon ruler. The live page loads NASA’s real pictures and NOAA’s real numbers right now, for Kansas City.</p>

      <h2>A. Today’s real Sun</h2>
      <small>Live from NASA SDO and NOAA. The Sun is quiet today, so this shows what a calm day looks like: few or no markers, a short flare list.</small>
      <p><a href="?v=live">Open the live page</a></p>

      <h2>B. A busy day: May 10, 2024</h2>
      <small>NASA’s real pictures from the day of the huge May 2024 storm, with sample numbers. Shows a big group you could see through eclipse glasses, X flares and the aurora note.</small>
      <p><a href="?v=busy">Open the busy day</a></p>

      <h2>On a phone</h2>
      <small>The busy day at phone width. Scroll inside the frame; tap a group to see its card slide up from the bottom.</small>
      <iframe className="sheet-phone" src="?v=busy" title="The Sun today on a phone" />

      <h2>Tile picture for the Tools page</h2>
      <small>Two flat scenes made from Starling’s palette, no photos (Tools page rule). Pick one, or mix.</small>
      <div className="sheet-tiles">
        <div className="sheet-tile"><SceneHills /><div><strong>The Sun today</strong><span>Today’s sunspots and flares, straight from NASA!</span><em>1. Sun over the hills</em></div></div>
        <div className="sheet-tile"><SceneLoop /><div><strong>The Sun today</strong><span>Today’s sunspots and flares, straight from NASA!</span><em>2. Close up with a glowing loop</em></div></div>
      </div>

      <h2>Things to react to</h2>
      <small>The four view buttons and the tiny Earth. The ruler: hourly notches over 7 days; drag it and watch the spots roll. Past days on Flares or Glowing loops show the sunspots with a note (open question 2). Red light (Moon switch in the footer) dims the picture to red.</small>
    </main>
  )
}

createRoot(document.getElementById('root')).render(variant ? <Page /> : <Sheet />)
