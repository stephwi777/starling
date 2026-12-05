import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { useEffect, useRef, useState } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'
import Card from '../src/components/ui/Card.jsx'
import PressButton from '../src/components/ui/PressButton.jsx'
import ToolTitle from '../src/components/tools/ToolTitle.jsx'
import Chevron from '../src/components/ui/Chevron.jsx'
import { Dot, Spark } from '../src/components/sky-icons/parts.jsx'
import { compass, shortCompass } from '../src/sky/words.js'



// OPTIONS

const params = new URLSearchParams(location.search)
const variant = params.get('v')
const STATE = params.get('state') ?? 'normal'
const ADVANCED = params.get('mode') === 'advanced'
const MINUTE = 60 * 1000
const RAD = Math.PI / 180



// SAMPLE PASSES (Kansas City, made up but shaped like real ones)

function at(day, h, m, s = 0) {
  return new Date(Date.UTC(2026, 11, day, h + 6, m, s))
}

const STATIONS = {
  iss: { name: 'ISS', long: 'the ISS' },
  tiangong: { name: 'Tiangong', long: 'Tiangong' },
  hubble: { name: 'Hubble', long: 'Hubble' },
}

const PASSES = [
  { id: 1, station: 'iss', start: at(3, 18, 12, 10), peak: at(3, 18, 15, 20), end: at(3, 18, 18, 0), a: [292, 10], p: [215, 48], e: [125, 22], ends: 'fades', mag: -3.4, range: 560, cloudy: false },
  { id: 2, station: 'hubble', start: at(3, 18, 31, 0), peak: at(3, 18, 34, 10), end: at(3, 18, 37, 30), a: [240, 10], p: [180, 18], e: [125, 10], ends: 'sets', mag: 2.0, range: 1210, cloudy: false },
  { id: 3, station: 'iss', start: at(4, 17, 24, 30), peak: at(4, 17, 27, 40), end: at(4, 17, 30, 50), a: [305, 10], p: [25, 64], e: [100, 10], ends: 'sets', mag: -3.9, range: 450, cloudy: true },
  { id: 4, station: 'tiangong', start: at(4, 18, 2, 0), peak: at(4, 18, 4, 30), end: at(4, 18, 6, 10), a: [250, 10], p: [200, 34], e: [150, 18], ends: 'fades', mag: -1.2, range: 610, cloudy: false },
  { id: 5, station: 'iss', start: at(5, 18, 10, 0), peak: at(5, 18, 11, 40), end: at(5, 18, 13, 20), a: [268, 10], p: [300, 16], e: [332, 10], ends: 'sets', mag: -1.0, range: 1180, cloudy: false },
  { id: 6, station: 'tiangong', start: at(6, 17, 40, 0), peak: at(6, 17, 42, 50), end: at(6, 17, 45, 10), a: [230, 10], p: [170, 52], e: [110, 25], ends: 'fades', mag: -1.8, range: 480, cloudy: false },
  { id: 7, station: 'hubble', start: at(7, 17, 55, 0), peak: at(7, 17, 58, 0), end: at(7, 18, 1, 0), a: [235, 10], p: [178, 17], e: [122, 10], ends: 'sets', mag: 2.3, range: 1260, cloudy: false },
]

const NOW = STATE === 'soon' ? new Date(PASSES[0].start.getTime() - 6 * MINUTE - 12000) : at(3, 16, 5)



// WORDS

function clockTime(date, seconds = false) {
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', second: seconds ? '2-digit' : undefined, timeZone: 'America/Chicago' }).formatToParts(date)
  const get = type => parts.find(part => part.type === type)?.value
  const time = seconds ? `${get('hour')}:${get('minute')}:${get('second')}` : `${get('hour')}:${get('minute')}`

  return `${time}${get('dayPeriod').toLowerCase()}`
}

function dayName(date) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'America/Chicago' }).format(date)
}

function dateLine(date) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Chicago' }).format(date)
}

function nightLabel(pass) {
  const day = pass.start.getUTCDate() - (pass.start.getUTCHours() < 6 ? 1 : 0)

  if (day === 3) return 'Tonight'
  if (day === 4) return 'Tomorrow night'
  return dayName(pass.start)
}

function bright(mag) {
  if (mag <= -2) return { word: 'Brighter than any star', short: 'Very bright', size: 4 }
  if (mag <= 0) return { word: 'As bright as the brightest stars', short: 'Bright', size: 3 }
  if (mag <= 2) return { word: 'Like a Big Dipper star', short: 'Easy to miss', size: 2 }
  return { word: 'Faint, easy to miss', short: 'Faint', size: 1 }
}

function fistsUp(alt) {
  const count = Math.max(1, Math.round(alt / 10))

  return count === 1 ? '1 fist' : `${count} fists`
}

function minutes(pass) {
  const count = Math.round((pass.end - pass.start) / MINUTE)

  return `${count} minutes`
}

function until(pass, now) {
  const left = Math.round((pass.start - now) / MINUTE)

  if (left < 60) return `in ${left} minutes`
  const hours = Math.round(left / 60)

  if (hours < 20) return hours === 1 ? 'in about an hour' : `in about ${hours} hours`
  const days = Math.max(1, Math.round(hours / 24))

  return days === 1 ? 'in about a day' : `in ${days} days`
}

function tip(pass) {
  if (pass.station === 'hubble') return pass.p[1] < 20 ? 'Bonus catch: Hubble is faint and low, so find an open view.' : 'Bonus catch: Hubble is smaller and fainter, so look closely.'
  if (pass.p[1] < 20) return `Low pass: find an open view to the ${compass(pass.p[0])}.`
  if (pass.ends === 'fades') return 'It fades out partway across, as it enters Earth’s shadow.'
  return `Step out a minute early and face the ${compass(pass.a[0])}.`
}

function steps(pass) {
  const [aAz, aAlt] = pass.a
  const [pAz, pAlt] = pass.p
  const [eAz, eAlt] = pass.e

  if (ADVANCED) {
    return [
      { kind: 'appear', time: clockTime(pass.start, true), text: `Appears ${aAlt}° up at ${aAz}° (${shortCompass(aAz)})` },
      { kind: 'peak', time: clockTime(pass.peak, true), text: `Highest: ${pAlt}° up at ${pAz}° (${shortCompass(pAz)}), ${pass.range} km away` },
      { kind: pass.ends, time: clockTime(pass.end, true), text: `${pass.ends === 'fades' ? 'Enters Earth’s shadow' : 'Drops below 10°'} at ${eAlt}°, ${eAz}° (${shortCompass(eAz)})` },
    ]
  }

  return [
    { kind: 'appear', time: clockTime(pass.start), text: `Appears low in the ${compass(aAz)}` },
    { kind: 'peak', time: clockTime(pass.peak), text: `Highest: about ${fistsUp(pAlt)} up, in the ${compass(pAz)}` },
    { kind: pass.ends, time: clockTime(pass.end), text: pass.ends === 'fades' ? `Fades out in the ${compass(eAz)}${eAlt > 15 ? `, ${fistsUp(eAlt)} up` : ''}` : `Sets in the ${compass(eAz)}` },
  ]
}



function notes(pass) {
  const list = []

  if (pass.station === 'hubble') list.push('Harder to spot')
  if (pass.p[1] < 20) list.push('Low')
  if (pass.cloudy) list.push('Clouds likely')
  return list
}

function rowLabel(pass) {
  const b = bright(pass.mag)

  return `${nightLabel(pass)}, ${clockTime(pass.start)}, ${STATIONS[pass.station].name}, ${b.word.toLowerCase()}, ${fistsUp(pass.p[1])} high, ${minutes(pass)}${notes(pass).length ? `, ${notes(pass).join(', ').toLowerCase()}` : ''}`
}



// PATH POINTS

function unwrap(list) {
  const out = [list[0]]

  for (let i = 1; i < list.length; i++) {
    let az = list[i]

    while (az - out[i - 1] > 180) az -= 360
    while (az - out[i - 1] < -180) az += 360
    out.push(az)
  }
  return out
}

function trackOf(pass, extra = 0) {
  const [aAz, pAz, eAz] = unwrap([pass.a[0], pass.p[0], pass.e[0]])
  const points = []
  const count = 28

  for (let i = 0; i <= count; i++) {
    const u = i / count
    const az = u < 0.5 ? aAz + (pAz - aAz) * (u * 2) : pAz + (eAz - pAz) * ((u - 0.5) * 2)
    const alt = u < 0.5 ? pass.a[1] + (pass.p[1] - pass.a[1]) * Math.sin(u * 2 * Math.PI / 2) : pass.e[1] + (pass.p[1] - pass.e[1]) * Math.cos((u - 0.5) * 2 * Math.PI / 2)

    points.push({ az, alt })
  }

  if (extra && pass.ends === 'fades') {
    const last = points.at(-1)
    const before = points.at(-2)
    const dAz = last.az - before.az
    const dAlt = last.alt - before.alt
    const tail = []

    for (let i = 1; i <= 10 && last.alt + dAlt * i > 2; i++) tail.push({ az: last.az + dAz * i, alt: last.alt + dAlt * i * 1.15 })
    return { points, tail }
  }
  return { points, tail: [] }
}

function useMotion() {
  const [ok, setOk] = useState(() => matchMedia('(prefers-reduced-motion: no-preference)').matches && !document.documentElement.classList.contains('still'))

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: no-preference)')
    const update = () => setOk(query.matches && !document.documentElement.classList.contains('still'))

    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return ok
}

function line(points) {
  return points.map((point, i) => `${i ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
}



// STARS

const STARS = [[0.12, 0.1, 1.4], [0.27, 0.32, 1], [0.41, 0.08, 1.2], [0.55, 0.4, 0.9], [0.68, 0.15, 1.5], [0.83, 0.3, 1], [0.93, 0.07, 1.2], [0.2, 0.6, 0.9], [0.75, 0.62, 1], [0.48, 0.7, 0.8]]



// HILLS

function Hills({ width, ground }) {
  const far = `M0 ${ground - 12} C ${width * 0.18} ${ground - 26}, ${width * 0.32} ${ground - 4}, ${width * 0.5} ${ground - 16} S ${width * 0.82} ${ground - 26}, ${width} ${ground - 10} V ${ground + 60} H0 Z`
  const near = `M0 ${ground + 4} C ${width * 0.22} ${ground - 14}, ${width * 0.4} ${ground + 12}, ${width * 0.62} ${ground - 4} S ${width * 0.9} ${ground + 8}, ${width} ${ground - 6} V ${ground + 60} H0 Z`

  return (
    <g>
      <path d={far} fill="var(--far-hills)" />
      <path d={near} fill="var(--snow)" />
    </g>
  )
}

function Pine({ x, y, size = 1 }) {
  return <path d={`M${x} ${y - 30 * size} L${x + 9 * size} ${y - 12 * size} H${x + 5 * size} L${x + 12 * size} ${y} H${x - 12 * size} L${x - 5 * size} ${y - 12 * size} H${x - 9 * size} Z`} fill="var(--ink)" />
}



// MARKERS

function Marks({ start, peak, end, ends, labels, times }) {
  return (
    <g>
      <circle cx={start.x} cy={start.y} r="6" fill="var(--zenith)" stroke="var(--frost)" strokeWidth="2.5" />
      <circle cx={peak.x} cy={peak.y} r="13" fill="var(--bronze)" opacity="0.25" />
      <circle cx={peak.x} cy={peak.y} r="7" fill="var(--bronze)" />
      {ends === 'fades'
        ? <g><circle cx={end.x} cy={end.y} r="6" fill="var(--frost)" opacity="0.55" /><circle cx={end.x} cy={end.y} r="10" fill="none" stroke="var(--frost)" strokeWidth="1.5" strokeDasharray="2 3" opacity="0.6" /></g>
        : <circle cx={end.x} cy={end.y} r="6" fill="var(--frost)" />}
      {labels && (
        <g className="path-times">
          <text x={start.x} y={start.y - 14} textAnchor="middle">{times[0]}</text>
          <text x={peak.x} y={peak.y - 20} textAnchor="middle">{times[1]}</text>
          <text x={end.x} y={end.y - 16} textAnchor="middle">{times[2]}</text>
        </g>
      )}
    </g>
  )
}

function Arrows({ drawn }) {
  return [7, 21].map(i => {
    const a = drawn[i]
    const b = drawn[i + 1]
    const turn = Math.atan2(b.y - a.y, b.x - a.x) / RAD

    return <path key={i} d="M-6 -6 L3 0 L-6 6" transform={`translate(${a.x} ${a.y}) rotate(${turn})`} fill="none" stroke="var(--frost)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  })
}

function Glider({ d, motion }) {
  if (!motion) return null

  return (
    <g>
      <circle r="10" fill="var(--bronze)" opacity="0">
        <animateMotion dur="3.6s" path={d} fill="freeze" begin="0.4s" />
        <animate attributeName="opacity" values="0;0.35;0.35;0" keyTimes="0;0.08;0.9;1" dur="3.6s" begin="0.4s" fill="freeze" />
      </circle>
      <circle r="4.5" fill="var(--bronze)" opacity="0">
        <animateMotion dur="3.6s" path={d} fill="freeze" begin="0.4s" />
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.9;1" dur="3.6s" begin="0.4s" fill="freeze" />
      </circle>
    </g>
  )
}



// SHADOW NOTE

function ShadowNote({ end, toward, left, width }) {
  const way = toward.x < end.x ? -1 : 1
  const x = end.x + way * 16
  const room = way < 0 ? x - left : width - 10 - x

  if (room < 106) return null

  return <text className="path-note" x={x} y={end.y + 4} textAnchor={way < 0 ? 'end' : 'start'}>into Earth’s shadow</text>
}



// HORIZON VIEW

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(640)

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))

    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [])
  return [ref, width]
}

function HorizonView(props) {
  const [ref, measured] = useWidth()

  return <div ref={ref}><HorizonDrawing {...props} width={Math.round(Math.max(330, Math.min(680, measured)))} /></div>
}

function HorizonDrawing({ pass, labels = true, width }) {
  const motion = useMotion()
  const height = Math.round(width * 0.6)
  const ground = height - 64
  const { points, tail } = trackOf(pass, 1)
  const azs = [...points, ...tail].map(point => point.az)
  let lo = Math.min(...azs) - 22
  let hi = Math.max(...azs) + 22

  if (hi - lo < 130) {
    const middle = (hi + lo) / 2
    lo = middle - 65
    hi = middle + 65
  }

  const top = Math.min(90, Math.max(40, Math.ceil((pass.p[1] + 14) / 10) * 10))
  const left = 46
  const x = az => left + (az - lo) / (hi - lo) * (width - left - 10)
  const y = alt => ground - alt / top * (ground - 26)
  const place = point => ({ x: x(point.az), y: y(point.alt) })
  const drawn = points.map(place)
  const shadow = [drawn.at(-1), ...tail.map(place)]
  const rise = { x: x(points[0].az - (points[1].az - points[0].az) * 3), y: y(0) }
  const d = line(drawn)
  const fists = []

  for (let alt = 10; alt < top; alt += 10) fists.push(alt)

  const letters = []

  const step = width < 480 ? 45 : 22.5

  for (let az = Math.ceil(lo / step) * step; az <= hi; az += step) letters.push(az)

  return (
    <svg className="path-view" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <clipPath id={`sky-${pass.id}`}><rect width={width} height={height} rx="22" /></clipPath>
      <g clipPath={`url(#sky-${pass.id})`}>
        <rect width={width} height={height} fill="var(--zenith)" />
        <rect y={ground * 0.45} width={width} height={height} fill="var(--high)" />
        <rect y={ground * 0.75} width={width} height={height} fill="var(--horizon)" />
        {STARS.map(([sx, sy, r]) => <circle key={`${sx}-${sy}`} cx={sx * width} cy={sy * ground * 0.8} r={r} fill="var(--frost)" opacity="0.5" />)}
      </g>
      {fists.map(alt => (
        <g key={alt}>
          <line x1={left} x2={width - 10} y1={y(alt)} y2={y(alt)} stroke="var(--raised)" strokeWidth="1.5" strokeDasharray={alt % 30 ? '2 7' : 'none'} />
          <text className="path-fist" x={left - 10} y={y(alt) + 4} textAnchor="end">{alt / 10}</text>
        </g>
      ))}
      <text className="path-fist-title" x="14" y="20">fists</text>
      <path d={`M${rise.x} ${rise.y} L${drawn[0].x} ${drawn[0].y}`} stroke="var(--mist)" strokeWidth="2" strokeDasharray="3 6" opacity="0.5" fill="none" />
      {tail.length > 0 && <path d={line(shadow)} stroke="var(--mist)" strokeWidth="2" strokeDasharray="3 6" opacity="0.5" fill="none" />}
      <path d={d} stroke="var(--frost)" strokeWidth="9" opacity="0.1" fill="none" strokeLinecap="round" />
      <path d={d} stroke="var(--frost)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Arrows drawn={drawn} />
      <Marks start={drawn[0]} peak={drawn[14]} end={drawn.at(-1)} ends={pass.ends} labels={labels} times={[clockTime(pass.start), clockTime(pass.peak), clockTime(pass.end)]} />
      <Glider d={d} motion={motion} />
      <g clipPath={`url(#sky-${pass.id})`}>
        <Hills width={width} ground={ground} />
      </g>
      <Pine x={drawn[14].x - 6} y={ground + 2} />
      <Pine x={drawn[14].x + 14} y={ground + 6} size={0.7} />
      {letters.map(az => {
        const main = az % 45 === 0

        return <text key={az} className={main ? 'path-compass main' : 'path-compass'} x={x(az)} y={ground + 40} textAnchor="middle">{shortCompass(((az % 360) + 360) % 360)}</text>
      })}
      {pass.ends === 'fades' && <ShadowNote end={drawn.at(-1)} toward={shadow.at(-1)} left={left} width={width} />}
    </svg>
  )
}



// SMALL PICTURES

function Station({ id, size = 28 }) {
  if (id === 'hubble') {
    return (
      <svg className="station-glyph" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="3" y="7" width="6" height="14" rx="1.5" fill="var(--bronze)" />
        <rect x="19" y="7" width="6" height="14" rx="1.5" fill="var(--bronze)" />
        <rect x="10" y="5" width="8" height="18" rx="3" fill="var(--frost)" />
        <rect x="10" y="5" width="8" height="4" rx="2" fill="var(--mist)" />
      </svg>
    )
  }

  if (id === 'tiangong') {
    return (
      <svg className="station-glyph" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="2" y="10" width="7" height="8" rx="1.5" fill="var(--bronze)" />
        <rect x="19" y="10" width="7" height="8" rx="1.5" fill="var(--bronze)" />
        <rect x="9" y="12" width="10" height="4" rx="2" fill="var(--frost)" />
        <rect x="12" y="4" width="4" height="20" rx="2" fill="var(--frost)" />
      </svg>
    )
  }

  return (
    <svg className="station-glyph" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="2" y="5" width="5" height="18" rx="1.2" fill="var(--bronze)" />
      <rect x="21" y="5" width="5" height="18" rx="1.2" fill="var(--bronze)" />
      <rect x="7" y="13" width="14" height="2.4" rx="1.2" fill="var(--frost)" />
      <rect x="11" y="10" width="6" height="8" rx="2" fill="var(--frost)" />
    </svg>
  )
}

function Brightness({ size, big = false }) {
  const spark = [0.5, 0.62, 0.8, 1][size - 1]
  const px = big ? 34 : 24

  return (
    <svg className="brightness" width={px} height={px} viewBox="-13 -13 26 26" aria-hidden="true">
      {size === 4 && <Dot r={10.5} fill="var(--frost)" opacity={0.16} />}
      {size >= 3 && <Dot r={6.5} fill="var(--frost)" opacity={0.22} />}
      {size === 2 && <Dot r={6} fill="var(--frost)" opacity={0.18} />}
      <Spark s={spark} fill={size === 1 ? 'var(--mist)' : 'var(--frost)'} />
    </svg>
  )
}

function Fist() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M3 18 Q11 2 19 18" fill="none" stroke="var(--teal)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="11" cy="10" r="2.6" fill="var(--teal)" />
    </svg>
  )
}

function Clock() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r="8" fill="none" stroke="var(--lilac)" strokeWidth="2.2" />
      <path d="M11 6.5 V11 L14 13" fill="none" stroke="var(--lilac)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

function Cloud({ clear }) {
  if (clear) {
    return (
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <path d="M11 3 L12.8 9.2 L19 11 L12.8 12.8 L11 19 L9.2 12.8 L3 11 L9.2 9.2 Z" fill="var(--beak)" />
      </svg>
    )
  }

  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M6 17 H16.5 A3.5 3.5 0 0 0 16 10 A5 5 0 0 0 6.5 9.5 A3.8 3.8 0 0 0 6 17 Z" fill="var(--cloud-2)" />
    </svg>
  )
}

function StepDot({ kind }) {
  if (kind === 'appear') return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="var(--frost)" strokeWidth="2.4" /></svg>
  if (kind === 'peak') return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="var(--bronze)" /></svg>
  if (kind === 'fades') return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4.5" fill="var(--frost)" opacity="0.55" /><circle cx="8" cy="8" r="7" fill="none" stroke="var(--frost)" strokeWidth="1.3" strokeDasharray="2 2.5" opacity="0.6" /></svg>
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="var(--frost)" /></svg>
}



// CALENDAR FILE

function calendarFile(pass) {
  const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const start = new Date(pass.start.getTime() - 5 * MINUTE)
  const text = steps(pass).map(step => `${step.time} ${step.text}`).join('\\n')
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Starling//Passes//EN', 'BEGIN:VEVENT', `UID:starling-pass-${pass.id}@starling`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(pass.end)}`, `SUMMARY:Watch ${STATIONS[pass.station].long} fly over`, `DESCRIPTION:${text}`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:Head outside soon!', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const link = document.createElement('a')

  link.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }))
  link.download = `starling-${pass.station}-pass.ics`
  link.click()
}



// NEXT PASS CARD

function Countdown({ pass }) {
  const [now, setNow] = useState(NOW)

  useEffect(() => {
    const started = Date.now()
    const timer = setInterval(() => setNow(new Date(NOW.getTime() + Date.now() - started)), 1000)

    return () => clearInterval(timer)
  }, [])

  const left = Math.max(0, Math.round((pass.start - now) / 1000))

  return <span className="soon-count" aria-hidden="true">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
}

function NextPass({ pass, picked, back, step }) {
  const b = bright(pass.mag)
  const soon = STATE === 'soon' && !picked
  const index = PASSES.indexOf(pass)

  return (
    <Card labelledBy="next-pass" className={soon ? 'next-pass soon' : 'next-pass'}>
      <div className="next-head">
        <div className="next-top">
          {picked
            ? <button type="button" className="back-next" onClick={back}>Back to next pass</button>
            : <p className={soon ? 'next-kicker soon' : 'next-kicker'}>{soon ? 'Head outside now!' : 'Next pass'}</p>}

          <div className="next-step">
            <button type="button" className="step-arrow" aria-label="Earlier pass" aria-disabled={index === 0} onClick={() => index > 0 && step(-1)}><Chevron left /></button>
            <span className="step-count" aria-live="polite"><span className="visually-hidden">Pass </span>{index + 1} of {PASSES.length}</span>
            <button type="button" className="step-arrow" aria-label="Later pass" aria-disabled={index === PASSES.length - 1} onClick={() => index < PASSES.length - 1 && step(1)}><Chevron /></button>
          </div>
        </div>

        <h2 id="next-pass">
          <Station id={pass.station} size={34} />
          <span>{STATIONS[pass.station].name}</span>
        </h2>

        <p className="next-when">
          {soon
            ? <><strong>Starts in <Countdown pass={pass} /><span className="visually-hidden">about 6 minutes</span></strong><span>Tonight at {clockTime(pass.start)}</span></>
            : <><strong>{nightLabel(pass)} at {clockTime(pass.start)}</strong><span>{until(pass, NOW)}</span></>}
        </p>
      </div>

      <div className="next-picture">
        <HorizonView pass={pass} />
      </div>

      <div className="next-details">
        <ul className="next-facts">
          <li className="fact-bright"><Brightness size={b.size} big /><span>{ADVANCED ? `Magnitude ${pass.mag.toFixed(1)}` : b.word}</span></li>
          <li><Fist /><span>{ADVANCED ? `${pass.p[1]}° high` : `${fistsUp(pass.p[1])} high`}</span></li>
          <li><Clock /><span>{minutes(pass)}</span></li>
          <li><Cloud clear={!pass.cloudy} /><span>{pass.cloudy ? 'Clouds likely' : 'Clear skies'}</span></li>
        </ul>

        <ol className={ADVANCED ? 'next-steps exact' : 'next-steps'}>
          {steps(pass).map(each => (
            <li key={each.kind}>
              <StepDot kind={each.kind} />
              <strong>{each.time}</strong>
              <span>{each.text}</span>
            </li>
          ))}
        </ol>

        <p className="next-tip">{tip(pass)}</p>

        <div className="next-actions">
          <PressButton onClick={() => calendarFile(pass)}>Add to my calendar</PressButton>
        </div>
      </div>
    </Card>
  )
}



// EMPTY CARD

function EmptyPass() {
  return (
    <Card labelledBy="next-pass" className="next-pass empty">
      <div className="next-head">
        <p className="next-kicker">Next pass</p>
        <h2 id="next-pass">No visible passes this week</h2>
        <p className="next-body">The ISS and Tiangong only pass over Kansas City in daylight until about December 12, when you can’t see them. Visible passes usually come back within a week or two, so check again soon!</p>
        <p className="next-body">Hubble doesn’t pass over in the evening or before dawn this week either.</p>
      </div>
      <div className="next-picture">
        <svg className="path-view" viewBox="0 0 640 330" aria-hidden="true">
          <rect width="640" height="330" rx="22" fill="var(--zenith)" />
          <path d="M60 270 Q320 40 580 270" stroke="var(--mist)" strokeWidth="2.5" strokeDasharray="3 8" fill="none" opacity="0.5" />
          <circle cx="470" cy="80" r="26" fill="var(--sun-pale)" opacity="0.18" />
          <circle cx="470" cy="80" r="15" fill="var(--sun-pale)" opacity="0.5" />
          <Hills width={640} ground={270} />
          <Pine x={560} y={272} />
        </svg>
      </div>
    </Card>
  )
}



// WEEK

function Week({ pickedId, pick }) {
  const groups = []

  for (const pass of PASSES) {
    const label = nightLabel(pass)
    const group = groups.at(-1)

    if (group?.label === label) group.passes.push(pass)
    else groups.push({ label, date: dateLine(pass.start), passes: [pass] })
  }

  return (
    <Card labelledBy="week" className="week">
      <div className="week-head">
        <h2 id="week">This week</h2>
        <p>{PASSES.length} passes you can see in the next 7 days</p>
      </div>

      {groups.map(group => (
        <div key={group.label} className="week-night">
          <h3>{group.label} <span>{group.date}</span></h3>
          <ul>
            {group.passes.map(pass => {
              const b = bright(pass.mag)

              return (
                <li key={pass.id}>
                  <button type="button" className={pass.id === pickedId ? 'week-row picked' : 'week-row'} aria-pressed={pass.id === pickedId} aria-label={rowLabel(pass)} onClick={() => pick(pass.id)}>
                    <strong className="week-time">{clockTime(pass.start)}</strong>
                    <span className="week-station"><Station id={pass.station} size={24} />{STATIONS[pass.station].name}</span>
                    <span className="week-bright"><Brightness size={b.size} />{ADVANCED ? pass.mag.toFixed(1) : b.short}</span>
                    <span className="week-high">{ADVANCED ? `${pass.p[1]}°` : `${fistsUp(pass.p[1])} high`}</span>
                    <span className="week-notes">{notes(pass).map(note => <em key={note}>{note}</em>)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      <p className="week-quiet">Tiangong and Hubble only rise high enough to see from places south of about 55° and 43° north. Kansas City sees all three.</p>
    </Card>
  )
}



// SIDE CARDS

function HowToSpot() {
  return (
    <Card labelledBy="spot" className="small-card">
      <h2 id="spot">How to spot it</h2>
      <ul className="spot-list">
        <li><strong>A steady, moving star.</strong> No blinking and no colored lights: those are planes.</li>
        <li><strong>Smooth and quick.</strong> It crosses the sky in a few minutes, faster than you’d expect.</li>
        <li><strong>It can vanish mid-sky.</strong> When it slides into Earth’s shadow it fades out in seconds.</li>
        <li><strong>No gear needed.</strong> Just your eyes, a few minutes early, facing the right way.</li>
      </ul>
    </Card>
  )
}

function MeetStations() {
  return (
    <Card labelledBy="meet" className="small-card">
      <h2 id="meet">Meet the stations</h2>
      <ul className="meet-list">
        <li><Station id="iss" size={36} /><div><strong>ISS</strong><span>Usually about 7 people live aboard, 420 km up. It goes around Earth 16 times a day!</span></div></li>
        <li><Station id="tiangong" size={36} /><div><strong>Tiangong</strong><span>China’s space station, a little lower and smaller, usually with 3 astronauts.</span></div></li>
        <li><Station id="hubble" size={36} /><div><strong>Hubble</strong><span>The famous telescope. No crew, about the size of a school bus.</span></div></li>
      </ul>
      <p className="meet-fun">They move about 8 km every second: coast to coast across the US in about 10 minutes.</p>
    </Card>
  )
}



// PAGE

function Page() {
  const [pickedId, setPickedId] = useState(STATE === 'picked' ? 4 : null)
  const picked = PASSES.find(pass => pass.id === pickedId)
  const next = PASSES[0]
  const shown = picked ?? next
  const motion = useMotion()
  const choose = id => setPickedId(id === next.id ? null : id)
  const step = by => choose(PASSES[PASSES.indexOf(shown) + by].id)

  function pickRow(id) {
    choose(id)
    const card = document.getElementById('next-pass').closest('section')

    if (card.getBoundingClientRect().top < 96) card.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' })
  }

  return (
    <MemoryRouter>
      <SettingsProvider>
        <PlaceProvider>
          <Header />
          <main className="passes-page">
            <div className="inner">
              <ToolTitle>Space station passes</ToolTitle>
              <p className="passes-line">See when the station flies over you!</p>
              <p className="passes-place">Kansas City · Thursday, December 3</p>

              {STATE === 'empty' ? <EmptyPass /> : <NextPass pass={shown} picked={Boolean(picked)} back={() => setPickedId(null)} step={step} />}

              <div className="passes-lower">
                {STATE !== 'empty' && <Week pickedId={shown.id} pick={pickRow} />}
                <div className="passes-side">
                  <HowToSpot />
                  <MeetStations />
                </div>
              </div>

              <p className="passes-credit">Orbit data: CelesTrak. Passes worked out on your device with satellite.js. Clouds: Open-Meteo. Sample passes in this mockup.</p>
            </div>
          </main>
          <Footer />
        </PlaceProvider>
      </SettingsProvider>
    </MemoryRouter>
  )
}



// TILE SCENES

function TileStation() {
  return (
    <svg viewBox="0 0 300 170" aria-hidden="true">
      <rect width="300" height="170" fill="var(--zenith)" />
      {[[30, 40], [70, 20], [260, 50], [230, 22], [120, 70]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="var(--frost)" opacity="0.7" />)}
      <path d="M30 128 Q150 14 270 112" stroke="var(--frost)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" fill="none" opacity="0.55" />
      <g transform="translate(183.6 67.9) rotate(10.2)">
        <rect x="-30" y="-14" width="14" height="30" rx="2.5" fill="var(--bronze)" />
        <rect x="16" y="-14" width="14" height="30" rx="2.5" fill="var(--bronze)" />
        <rect x="-16" y="-1" width="32" height="4" rx="2" fill="var(--frost)" />
        <rect x="-7" y="-6" width="14" height="14" rx="4" fill="var(--frost)" />
      </g>
      <path d="M0 136 C 60 112, 110 150, 170 128 S 260 112, 300 130 V170 H0 Z" fill="var(--far-hills)" />
      <path d="M0 152 C 70 138, 120 160, 190 146 S 270 144, 300 150 V170 H0 Z" fill="var(--snow)" />
    </svg>
  )
}

// SHEET

function Sheet() {
  const base = 'tool-passes.html?v=page'

  return (
    <MemoryRouter>
      <main className="sheet">
        <h1>Space station passes: mockups, round 2</h1>
        <p>Sample passes for Kansas City on the evening of Thursday, December 3. The horizon view, all the extras and tile B are kept from round 1.</p>



        <h2>1. What changed</h2>
        <ul className="sheet-list">
          <li><strong>Gold highest point:</strong> the highest dot, its step dot and the gliding dot now use the stations’ gold.</li>
          <li><strong>Brightness stars:</strong> built from the same star pieces as Tonight’s bright star icons. Brighter passes get a bigger star with more glow; faint ones a small gray star.</li>
          <li><strong>Steady card:</strong> the heading is always just the station’s name, the time always takes two lines, the facts are a wide brightness tile over three small ones, every step and the tip keep room for two lines. Stepping through all 7 passes, nothing below the heading jumps.</li>
          <li><strong>Step dots line up with their times,</strong> even when a step wraps onto a second line.</li>
          <li><strong>No more scrolling back and forth:</strong> round arrows at the top of the card step to the earlier or later pass (“1 of 7”), so you can flip through the week while looking at the drawing. Tapping a row in the week list also slides the card back into view when it’s off screen (it jumps instead when animations are paused).</li>
          <li><strong>Back to next pass</strong> now sits where “Next pass” was, so the heading doesn’t change size.</li>
          <li><strong>Tile B:</strong> the station now sits right on its dashed arc, tilted along it.</li>
        </ul>



        <h2>2. The whole page (wide screen)</h2>
        <small>Try the arrows at the top of the card, and the rows in the week. <a href={base} target="_blank">Open on its own</a></small>
        <iframe className="sheet-wide" src={base} title="Wide screen page"></iframe>



        <h2>3. On a phone</h2>
        <small>Normal, then “Head outside now!” (under 10 minutes away, with a live countdown), then a pass picked from the week.</small>
        <div className="sheet-phones">
          <iframe className="sheet-phone" src={base} title="Phone, normal"></iframe>
          <iframe className="sheet-phone" src={`${base}&state=soon`} title="Phone, head outside now"></iframe>
          <iframe className="sheet-phone" src={`${base}&state=picked`} title="Phone, picked pass"></iframe>
        </div>



        <h2>4. Other states</h2>
        <small>A week with no visible passes, and Advanced mode (degrees, magnitudes, distance, seconds).</small>
        <div className="sheet-phones">
          <iframe className="sheet-phone" src={`${base}&state=empty`} title="Phone, no passes"></iframe>
          <iframe className="sheet-phone" src={`${base}&mode=advanced`} title="Phone, Advanced mode"></iframe>
        </div>



        <h2>5. Tools tile picture</h2>
        <small>Tile B, with the station on the arc. In the built tile it glides along the arc when animations are allowed.</small>
        <div className="sheet-tiles">
          <figure className="sheet-tile"><TileStation /><figcaption><strong>Space station passes</strong><span>See when the station flies over you!</span></figcaption></figure>
        </div>
      </main>
    </MemoryRouter>
  )
}

createRoot(document.getElementById('root')).render(variant ? <Page /> : <Sheet />)
