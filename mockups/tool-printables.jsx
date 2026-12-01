import { createRoot } from 'react-dom/client'
import { useId, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/components/ui/ui.css'
import RAW_STARS from '../data/raw/stars.6.json'
import RAW_LINES from '../data/raw/constellations.lines.json'
import MILKY_WAY from '../data/raw/mw.json'
import STAR_NAMES from '../data/raw/starnames.json'
import { CONSTELLATIONS } from '../src/sky/catalog/constellations.js'
import { DEEP_SKY } from '../src/sky/catalog/deepSky.js'



// PLACE AND NIGHT

const params = new URLSearchParams(location.search)
const ONLY_PAGE = params.get('only') === 'page'

const PLACE = { name: 'St. Louis', latitude: 38.63, longitude: -90.2, zone: -6 }
const OBSERVER = new Astronomy.Observer(PLACE.latitude, PLACE.longitude, 0)
const NIGHT = new Date(Date.UTC(2026, 10, 27, 2, 0))
const NIGHT_WORDS = 'Thursday, November 26, 2026'

const PAPERS = {
  letter: { id: 'letter', name: 'Letter', width: 612, height: 792, page: 'letter' },
  a4: { id: 'a4', name: 'A4', width: 595, height: 842, page: 'A4' },
}

const INK = '#1a1645'
const LINE = '#8d8aa8'
const FAINT = '#c9c7da'
const WASH = '#f1f0f7'



// SKY DATA

const RAD = Math.PI / 180

const STARS = RAW_STARS.features.map(star => {
  const names = STAR_NAMES[star.id] ?? {}

  return {
    hip: star.id,
    ra: (star.geometry.coordinates[0] + 360) % 360,
    dec: star.geometry.coordinates[1],
    mag: star.properties.mag,
    name: names.name || null,
    bayer: names.bayer ? `${names.bayer} ${names.c}` : null,
  }
}).sort((a, b) => b.mag - a.mag)

const LINES = RAW_LINES.features.flatMap(feature => feature.geometry.coordinates.map(line => line.map(([ra, dec]) => [(ra + 360) % 360, dec])))

const MILKY = MILKY_WAY.features[0].geometry.coordinates.flatMap(polygon => polygon.map(ring => ring.map(([ra, dec]) => [(ra + 360) % 360, dec])))

const NAMES = CONSTELLATIONS.map(item => ({ name: item.id, ra: item.ra * 15, dec: item.dec, rank: item.rank }))

const DEEP = DEEP_SKY.map(item => ({ ...item, ra: item.ra * 15 }))

const ECLIPTIC = Array.from({ length: 181 }, (_, i) => {
  const lambda = i * 2 * RAD
  const tilt = 23.44 * RAD
  const ra = Math.atan2(Math.sin(lambda) * Math.cos(tilt), Math.cos(lambda)) / RAD
  const dec = Math.asin(Math.sin(lambda) * Math.sin(tilt)) / RAD

  return [(ra + 360) % 360, dec]
})



// DRAWING HELPERS

function starRadius(mag, large) {
  return Math.max(0.5, 2.7 - 0.44 * mag) * (large ? 1.25 : 1)
}

function polyline(points) {
  return points.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
}

function upright(angle) {
  const turn = 90 - angle

  return Math.sin(angle * RAD) < -0.05 ? turn + 180 : turn
}

function compass(az) {
  return ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'][Math.round(az / 22.5) % 16]
}

function fists(alt) {
  const count = Math.max(1, Math.round(alt / 10))

  if (alt > 80) return 'nearly straight overhead'

  return `${count} ${count === 1 ? 'fist' : 'fists'} up`
}

function whereAt(raDeg, dec, time = NIGHT) {
  const h = Astronomy.Horizon(time, OBSERVER, raDeg / 15, dec, 'normal')

  return { alt: h.altitude, az: h.azimuth }
}

function Symbol({ kind, x, y, size = 5, label }) {
  const common = { fill: 'white', stroke: INK, strokeWidth: 0.7 }

  if (kind === 'galaxy') return <ellipse cx={x} cy={y} rx={size * 1.3} ry={size * 0.6} transform={`rotate(-30 ${x} ${y})`} {...common} aria-label={label} />
  if (kind === 'cluster') return <circle cx={x} cy={y} r={size} {...common} strokeDasharray="1.2 1.2" aria-label={label} />
  if (kind === 'nebula') return <rect x={x - size * 0.85} y={y - size * 0.85} width={size * 1.7} height={size * 1.7} {...common} aria-label={label} />
  if (kind === 'globular') return (
    <g aria-label={label}>
      <circle cx={x} cy={y} r={size} {...common} />
      <path d={`M${x - size} ${y}H${x + size}M${x} ${y - size}V${y + size}`} stroke={INK} strokeWidth="0.6" />
    </g>
  )
  if (kind === 'planetary') return (
    <g aria-label={label}>
      <circle cx={x} cy={y} r={size * 0.6} {...common} />
      <path d={`M${x - size * 1.2} ${y}H${x - size * 0.6}M${x + size * 0.6} ${y}H${x + size * 1.2}M${x} ${y - size * 1.2}V${y - size * 0.6}M${x} ${y + size * 0.6}V${y + size * 1.2}`} stroke={INK} strokeWidth="0.6" />
    </g>
  )

  return <circle cx={x} cy={y} r={size * 0.5} {...common} />
}

function insideRings(rings, point) {
  let inside = false

  rings.forEach(ring => {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]

      if ((yi > point[1]) !== (yj > point[1]) && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) inside = !inside
    }
  })

  return inside
}

function MilkyWay({ place }) {
  const rings = MILKY.map(ring => ring.map(([ra, dec]) => place(ra, dec)))

  if (rings.some(ring => ring.some(p => !p))) return null

  const test = place(305, 40)
  const flip = test && !insideRings(rings, test) ? 'M-5000 -5000H5000V5000H-5000Z ' : ''

  return <path d={flip + rings.map(ring => polyline(ring) + 'Z').join(' ')} fillRule="evenodd" fill={WASH} stroke={FAINT} strokeWidth="0.5" />
}

function Stars({ stars, place, large, boost = 1 }) {
  return stars.map(star => {
    const p = place(star.ra, star.dec)

    if (!p) return null

    return <circle key={star.hip} cx={p[0].toFixed(1)} cy={p[1].toFixed(1)} r={(starRadius(star.mag, large) * boost).toFixed(2)} fill={INK} stroke="white" strokeWidth="0.55" />
  })
}

function Lines({ place, width = 0.6 }) {
  return LINES.map((line, i) => {
    const points = line.map(([ra, dec]) => place(ra, dec))

    if (points.some(p => !p)) return null

    return <path key={i} d={polyline(points)} fill="none" stroke={LINE} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  })
}

function Footer({ paper, what }) {
  return (
    <g fontFamily="Nunito" fontSize="7.5" fill={INK}>
      <line x1="34" x2={paper.width - 34} y1={paper.height - 34} y2={paper.height - 34} stroke={FAINT} strokeWidth="0.5" />
      <text x="34" y={paper.height - 22}>{what} · Made for {PLACE.name}, 38.6°N 90.2°W · {NIGHT_WORDS}</text>
      <text x={paper.width - 34} y={paper.height - 22} textAnchor="end" fontFamily="Fraunces" fontWeight="600" fontSize="9" style={{ fontVariationSettings: "'SOFT' 100" }}>Starling</text>
    </g>
  )
}

function Paper({ paper, label, children, className = 'sheet' }) {
  return (
    <svg className={className} viewBox={`0 0 ${paper.width} ${paper.height}`} role="img" aria-label={label} data-paper={paper.id}>
      <rect width={paper.width} height={paper.height} fill="white" />
      {children}
    </svg>
  )
}



// STAR WHEEL GEOMETRY

function wheelSizes(paper) {
  const disk = Math.min(paper.width - 60, 540) / 2
  const scale = disk / 270

  return {
    cx: paper.width / 2,
    cy: 66 + disk,
    disk,
    stars: 228 * scale,
    cover: 232 * scale,
    scale,
    lowest: PLACE.latitude - 90 - 8,
  }
}

function wheelRadius(sizes, dec) {
  return sizes.stars * (90 - dec) / (90 - sizes.lowest)
}

function diskPoint(sizes, ra, dec) {
  const r = wheelRadius(sizes, dec)
  const a = -ra * RAD

  return [sizes.cx + r * Math.cos(a), sizes.cy - r * Math.sin(a)]
}

function coverPoint(sizes, hourAngle, dec) {
  const r = wheelRadius(sizes, dec)
  const a = (-90 + hourAngle) * RAD

  return [sizes.cx + r * Math.cos(a), sizes.cy - r * Math.sin(a)]
}

function polar(sizes, r, angle) {
  return [sizes.cx + r * Math.cos(angle * RAD), sizes.cy - r * Math.sin(angle * RAD)]
}

function horizonPoint(azimuth) {
  const lat = PLACE.latitude * RAD
  const a = azimuth * RAD
  const dec = Math.asin(Math.cos(lat) * Math.cos(a))
  const hourAngle = Math.atan2(-Math.sin(a), -Math.sin(lat) * Math.sin(dec) / Math.cos(lat))

  return { dec: dec / RAD, hourAngle: hourAngle / RAD }
}

function midnightRa(year, month, day) {
  const utc = new Date(Date.UTC(year, month, day + 1, -PLACE.zone))

  return ((Astronomy.SiderealTime(utc) + PLACE.longitude / 15) * 15 + 720) % 360
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const DATE_TICKS = Array.from({ length: 365 }, (_, i) => {
  const date = new Date(Date.UTC(2027, 0, 1 + i))

  return { month: date.getUTCMonth(), day: date.getUTCDate(), ra: midnightRa(2027, date.getUTCMonth(), date.getUTCDate()) }
})



// STAR DISK

function useClip() {
  return 'clip' + useId().replace(/[^a-zA-Z0-9]/g, '')
}

function StarDisk({ paper, options }) {
  const clip = useClip()
  const sizes = wheelSizes(paper)
  const large = options.large
  const blank = options.disk === 'blank'
  const treasures = options.disk === 'treasures'
  const limit = large ? 4.5 : 5
  const place = (ra, dec) => (dec < sizes.lowest - 3 ? null : diskPoint(sizes, ra, dec))
  const stars = STARS.filter(star => star.mag <= limit)
  const named = STARS.filter(star => star.name && star.mag <= (large ? 1.3 : 1.6) && star.dec > sizes.lowest)
  const labelSize = (large ? 1.3 : 1) * 7.2 * Math.max(0.9, sizes.scale)
  const dateAngle = ra => 180 - ra

  return (
    <Paper paper={paper} label={`Star wheel disk for ${PLACE.name}: ${stars.length} stars, months around the edge.`}>
      <text x={sizes.cx} y="40" textAnchor="middle" fontFamily="Fraunces" fontSize="17" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>Star wheel · the disk</text>
      <text x={sizes.cx} y="55" textAnchor="middle" fontFamily="Nunito" fontSize="8.5" fill={INK}>Cut along the outer circle. {blank ? 'Draw your own constellations!' : treasures ? 'Binocular treasures marked with small symbols.' : 'Constellations and their brightest stars.'}</text>

      <defs>
        <clipPath id={clip}>
          <circle cx={sizes.cx} cy={sizes.cy} r={sizes.stars} />
        </clipPath>
      </defs>

      <circle cx={sizes.cx} cy={sizes.cy} r={sizes.disk} fill="white" stroke={INK} strokeWidth="0.9" />
      <circle cx={sizes.cx} cy={sizes.cy} r={sizes.stars + 2} fill="none" stroke={INK} strokeWidth="0.5" />

      <g clipPath={`url(#${clip})`}>
        {!blank && <MilkyWay place={(ra, dec) => diskPoint(sizes, ra, dec)} />}
        {!blank && <path d={polyline(ECLIPTIC.map(([ra, dec]) => diskPoint(sizes, ra, dec)))} fill="none" stroke={LINE} strokeWidth="1.3" strokeDasharray="0.1 3.4" strokeLinecap="round" />}
        {!blank && <Lines place={place} />}
        <Stars stars={stars} place={place} large={large} />
        {treasures && DEEP.filter(item => item.gear <= 2 && item.mag <= 7 && item.dec > sizes.lowest).map(item => {
          const p = diskPoint(sizes, item.ra, item.dec)

          return (
            <g key={item.id}>
              <Symbol kind={item.kind} x={p[0]} y={p[1]} size={3} label={item.name ?? item.id} />
              <text x={p[0] + 4.5} y={p[1] - 3} fontFamily="Nunito" fontSize="5.6" fontWeight="700" fill={INK}>{item.id}</text>
            </g>
          )
        })}
        {!blank && NAMES.filter(item => item.dec > sizes.lowest + 4 && (large ? item.rank === 1 : item.rank <= 2)).map(item => {
          const p = diskPoint(sizes, item.ra, item.dec)

          return <text key={item.name} x={p[0]} y={p[1]} textAnchor="middle" fontFamily="Nunito" fontSize={labelSize} fontWeight="800" fill={INK} stroke="white" strokeWidth="2" paintOrder="stroke">{item.name}</text>
        })}
        {!blank && named.map(star => {
          const p = diskPoint(sizes, star.ra, star.dec)

          return <text key={star.hip} x={p[0] + 3.5} y={p[1] + 7} fontFamily="Nunito" fontSize={labelSize * 0.8} fontStyle="italic" fill={INK} stroke="white" strokeWidth="1.6" paintOrder="stroke">{star.name}</text>
        })}
      </g>

      {DATE_TICKS.map(tick => {
        const angle = dateAngle(tick.ra)
        const long = tick.day === 1
        const mid = tick.day % 5 === 0
        const inner = sizes.cover + 2
        const outer = inner + (long ? 16 : mid ? 7 : 4) * sizes.scale
        const a = polar(sizes, inner, angle)
        const b = polar(sizes, outer, angle)

        return (
          <g key={`${tick.month}-${tick.day}`}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={long ? 0.8 : 0.45} />
            {mid && !long && (() => {
              const t = polar(sizes, inner + 11.5 * sizes.scale, angle)

              return <text x={t[0]} y={t[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize="5.4" fill={INK} transform={`rotate(${upright(angle)} ${t[0]} ${t[1]})`}>{tick.day}</text>
            })()}
          </g>
        )
      })}
      {MONTHS.map((month, i) => {
        const tick = DATE_TICKS.find(item => item.month === i && item.day === 15)
        const angle = dateAngle(tick.ra)
        const t = polar(sizes, sizes.disk - 10 * sizes.scale, angle)

        return <text key={month} x={t[0]} y={t[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={(large ? 10 : 8.6) * sizes.scale} fontWeight="800" fill={INK} transform={`rotate(${upright(angle)} ${t[0]} ${t[1]})`}>{month}</text>
      })}

      <circle cx={sizes.cx} cy={sizes.cy} r="2.2" fill="white" stroke={INK} strokeWidth="0.8" />
      <text x={sizes.cx + 5} y={sizes.cy - 5} fontFamily="Nunito" fontSize="6" fill={INK} stroke="white" strokeWidth="1.6" paintOrder="stroke">Push the fastener through here</text>

      <g transform={`translate(34 ${sizes.cy + sizes.disk + 34})`} fontFamily="Nunito" fill={INK}>
        <text fontSize="9" fontWeight="800">Star brightness</text>
        {[0, 1, 2, 3, 4, 5].map((mag, i) => (
          <g key={mag} transform={`translate(${i * 26} 14)`}>
            <circle cx="4" cy="0" r={starRadius(mag, large)} fill={INK} />
            <text x="10" y="3" fontSize="7">{mag}</text>
          </g>
        ))}
        <text y="34" fontSize="7.5">Bigger dots are brighter stars. The pale band is the Milky Way. The dotted line is the Sun's path: planets wander along it.</text>
      </g>

      <Footer paper={paper} what="Star wheel, page 1 of 3" />
    </Paper>
  )
}



// STAR WHEEL COVER

function WheelCover({ paper, options }) {
  const sizes = wheelSizes(paper)
  const large = options.large
  const windowPath = polyline(Array.from({ length: 181 }, (_, i) => {
    const h = horizonPoint(i * 2)

    return coverPoint(sizes, h.hourAngle, h.dec)
  })) + 'Z'
  const top = wheelRadius(sizes, 90 - PLACE.latitude)
  const zenith = coverPoint(sizes, 0, PLACE.latitude)
  const hours = Array.from({ length: 57 }, (_, i) => -7 + i * 0.25)
  const hourAngle = h => 90 + h * 15.041
  const hourLabel = h => (h === 0 ? 'Midnight' : h < 0 ? `${12 + h}${h === -7 ? ' pm' : ''}` : `${h}${h === 7 ? ' am' : ''}`)
  const directions = [
    { word: 'North', az: 0, push: 9 },
    { word: 'East', az: 90, push: 10 },
    { word: 'South', az: 180, push: 9 },
    { word: 'West', az: 270, push: 10 },
  ]

  return (
    <Paper paper={paper} label={`Star wheel cover for ${PLACE.name}: an oval window shaped like your horizon, with the hours from 5 pm to 7 am along the top.`}>
      <text x={sizes.cx} y="40" textAnchor="middle" fontFamily="Fraunces" fontSize="17" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>Star wheel · the cover</text>
      <text x={sizes.cx} y="55" textAnchor="middle" fontFamily="Nunito" fontSize="8.5" fill={INK}>Cut along the solid circle, then cut out the shaded window. Keep the thin strip in the middle.</text>

      <circle cx={sizes.cx} cy={sizes.cy} r={sizes.cover} fill="white" stroke={INK} strokeWidth="1" />
      <path d={windowPath} fill="#e6e5ef" stroke={INK} strokeWidth="0.8" strokeDasharray="4 2.5" />
      <rect x={sizes.cx - 5} y={sizes.cy - top + 1} width="10" height={top - 1} fill="white" stroke={INK} strokeWidth="0.6" strokeDasharray="4 2.5" />
      <rect x={sizes.cx - 4.6} y={sizes.cy - top - 1} width="9.2" height={top} fill="white" />
      <circle cx={sizes.cx} cy={sizes.cy} r="10" fill="white" stroke={INK} strokeWidth="0.6" strokeDasharray="4 2.5" />
      <rect x={sizes.cx - 4.6} y={sizes.cy - 12} width="9.2" height="10" fill="white" />
      <circle cx={sizes.cx} cy={sizes.cy} r="2.2" fill="white" stroke={INK} strokeWidth="0.8" />
      <text x={sizes.cx} y={sizes.cy + 6.5} textAnchor="middle" fontFamily="Nunito" fontSize="3.6" fill={INK}>Polaris</text>

      <text x={sizes.cx} y={sizes.cy + 60} textAnchor="middle" fontFamily="Nunito" fontSize="9" fontWeight="800" fill="#7b789a">Cut out this window</text>
      <text x={sizes.cx} y={sizes.cy + 72} textAnchor="middle" fontFamily="Nunito" fontSize="7.5" fill="#7b789a">Its edge is your horizon.</text>

      <g>
        <line x1={zenith[0] - 5} x2={zenith[0] + 5} y1={zenith[1]} y2={zenith[1]} stroke="#7b789a" strokeWidth="0.8" />
        <line x1={zenith[0]} x2={zenith[0]} y1={zenith[1] - 5} y2={zenith[1] + 5} stroke="#7b789a" strokeWidth="0.8" />
        <text x={zenith[0] + 7} y={zenith[1] + 3} fontFamily="Nunito" fontSize="7" fill="#7b789a">Straight overhead</text>
      </g>

      {directions.map(item => {
        const h = horizonPoint(item.az)
        const r = wheelRadius(sizes, h.dec) + item.push
        const angle = -90 + h.hourAngle
        const p = polar(sizes, r, angle)

        return <text key={item.word} x={p[0]} y={p[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={large ? 10.5 : 8.5} fontWeight="900" fill={INK} transform={item.az % 180 ? `rotate(${item.az === 90 ? -90 : 90} ${p[0]} ${p[1]})` : undefined}>{item.word}</text>
      })}

      {hours.map(h => {
        const angle = hourAngle(h)
        const whole = Number.isInteger(h)
        const half = Math.abs(h % 1) === 0.5
        const a = polar(sizes, sizes.cover, angle)
        const b = polar(sizes, sizes.cover - (whole ? 9 : half ? 6 : 3.5), angle)

        return <line key={h} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={whole ? 0.9 : 0.45} />
      })}
      {hours.filter(Number.isInteger).map(h => {
        const angle = hourAngle(h)
        const t = polar(sizes, sizes.cover - 17, angle)

        return <text key={h} x={t[0]} y={t[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={(h === 0 ? 8.4 : 8.8) * (large ? 1.2 : 1)} fontWeight="800" fill={INK} transform={`rotate(${upright(angle)} ${t[0]} ${t[1]})`}>{hourLabel(h)}</text>
      })}

      <g fontFamily="Nunito" fill={INK} textAnchor="middle">
        <text x={sizes.cx} y={sizes.cy - top - 92} fontFamily="Fraunces" fontWeight="600" fontSize="15" style={{ fontVariationSettings: "'SOFT' 100" }}>Star wheel for {PLACE.name}</text>
        <text x={sizes.cx} y={sizes.cy - top - 78} fontSize="7.5">Made for 38.6° north. Good from about 34° to 43° north.</text>
        <text x={sizes.cx} y={sizes.cy - top - 58} fontSize="8.2" fontWeight="700">1. Turn the disk until tonight's date meets the time.</text>
        <text x={sizes.cx} y={sizes.cy - top - 46} fontSize="8.2" fontWeight="700">2. Hold it up, with the way you face at the bottom.</text>
        <text x={sizes.cx} y={sizes.cy - top - 28} fontSize="6.8">Clocks set ahead for summer? Use the hour before your clock's.</text>
      </g>

      <g transform={`translate(34 ${sizes.cy + sizes.disk + 30})`} fontFamily="Nunito" fill={INK}>
        <text fontSize="9" fontWeight="800">Check the size before you cut</text>
        <line x1="0" x2="288" y1="14" y2="14" stroke={INK} strokeWidth="1.2" />
        {[0, 72, 144, 216, 288].map(x => <line key={x} x1={x} x2={x} y1="9" y2="19" stroke={INK} strokeWidth="0.8" />)}
        <text y="31" fontSize="7.5">This line should be exactly 4 inches long. If it isn't, print again at "Actual size".</text>
      </g>

      <Footer paper={paper} what="Star wheel, page 2 of 3" />
    </Paper>
  )
}



// STAR WHEEL STEPS

function StepPicture({ step }) {
  const disk = <circle cx="40" cy="40" r="30" fill="white" stroke={INK} strokeWidth="1.2" />
  const cover = <path d="M14 40a26 26 0 1 0 52 0a26 26 0 1 0 -52 0" fill="white" stroke={INK} strokeWidth="1.2" />
  const hole = <path d="M24 38c4-14 28-14 32 0c0 14-6 24-16 24s-16-10-16-24z" fill="#e6e5ef" stroke={INK} strokeWidth="1" strokeDasharray="3 2" />
  const scissors = (
    <g transform="translate(58 10) rotate(30)" stroke={INK} strokeWidth="1.2" fill="none">
      <circle cx="-4" cy="10" r="3.4" />
      <circle cx="4" cy="10" r="3.4" />
      <path d="M-2.5 7L4 -8M2.5 7L-4 -8" />
    </g>
  )

  if (step === 1) return (
    <g>
      <rect x="18" y="8" width="44" height="58" rx="2" fill="white" stroke={INK} strokeWidth="1.2" />
      <path d="M26 20h28M26 28h28M26 36h20" stroke={FAINT} strokeWidth="2" />
      <path d="M18 72h44" stroke={INK} strokeWidth="1.4" />
      <path d="M18 68v8M62 68v8" stroke={INK} strokeWidth="1" />
    </g>
  )
  if (step === 2) return <g>{disk}{scissors}<circle cx="40" cy="40" r="1.6" fill={INK} /></g>
  if (step === 3) return <g>{cover}{hole}<rect x="38" y="24" width="4" height="16" fill="white" stroke={INK} strokeWidth="0.6" />{scissors}</g>
  if (step === 4) return (
    <g>
      {disk}
      <circle cx="40" cy="40" r="24" fill="white" stroke={INK} strokeWidth="1" />
      <circle cx="40" cy="40" r="3.6" fill={INK} />
      <path d="M40 40l-9 16M40 40l9 16" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  )

  return (
    <g>
      {disk}
      <circle cx="40" cy="40" r="24" fill="white" stroke={INK} strokeWidth="1" />
      <path d="M22 18a30 30 0 0 1 36 0" fill="none" stroke={INK} strokeWidth="1.4" markerEnd="url(#arrow)" />
      <path d="M52 15l6 3-5 4" fill="none" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  )
}

const BUILD_STEPS = [
  ['Print at actual size', 'Print pages 1 and 2 on card stock at "Actual size" (not "Fit to page"). Plain paper works too: glue it onto a cereal box.'],
  ['Cut out the disk', 'Cut around the outer circle of page 1. Poke a small hole in the center dot with a pencil.'],
  ['Cut out the cover', 'Cut around the circle on page 2, then cut out the shaded window. Leave the thin strip that holds the center dot.'],
  ['Join them', 'Put the cover on top of the disk. Push a paper fastener through both center dots and open its legs at the back.'],
  ['Turn it to tonight', 'Turn the disk until tonight\'s date lines up with the time on the cover. The window now shows tonight\'s sky.'],
]

function WheelSteps({ paper }) {
  const left = 40
  const usable = paper.width - left * 2

  return (
    <Paper paper={paper} label="How to build and use the star wheel, in five steps with pictures.">
      <text x={left} y="56" fontFamily="Fraunces" fontSize="22" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>Build your star wheel</text>
      <text x={left} y="74" fontFamily="Nunito" fontSize="9.5" fill={INK}>You'll need scissors, one paper fastener (a brad), and about 15 minutes.</text>

      {BUILD_STEPS.map(([title, words], i) => (
        <g key={title} transform={`translate(${left} ${98 + i * 88})`}>
          <svg x="0" y="0" width="80" height="80" viewBox="0 0 80 80" overflow="visible"><StepPicture step={i + 1} /></svg>
          <circle cx="104" cy="16" r="11" fill={INK} />
          <text x="104" y="20" textAnchor="middle" fontFamily="Nunito" fontSize="11" fontWeight="900" fill="white">{i + 1}</text>
          <text x="124" y="20" fontFamily="Nunito" fontSize="12" fontWeight="800" fill={INK}>{title}</text>
          <foreignObject x="124" y="28" width={usable - 124} height="50">
            <p xmlns="http://www.w3.org/1999/xhtml" style={{ margin: 0, font: '400 9.5px/1.45 Nunito', color: INK }}>{words}</p>
          </foreignObject>
        </g>
      ))}

      <g transform={`translate(${left} ${98 + 5 * 88 + 6})`} fontFamily="Nunito" fill={INK}>
        <rect width={usable} height="150" rx="14" fill={WASH} />
        <text x="18" y="28" fontFamily="Fraunces" fontSize="15" fontWeight="600" style={{ fontVariationSettings: "'SOFT' 100" }}>Using it outside</text>
        {[
          'Face any direction and hold the wheel above your head, with that direction\'s name at the bottom.',
          'Stars near the bottom edge of the window are low in the sky in front of you. The cross is straight overhead.',
          'Read it with a red flashlight so your eyes stay used to the dark. Nothing on the wheel is printed in red.',
          'Turn the disk a little each hour: the stars rise in the east and slide west, just like the real sky.',
        ].map((line, i) => (
          <foreignObject key={i} x="18" y={40 + i * 26} width={usable - 36} height="26">
            <p xmlns="http://www.w3.org/1999/xhtml" style={{ margin: 0, font: '400 9.5px/1.4 Nunito', color: INK }}>• {line}</p>
          </foreignObject>
        ))}
      </g>

      <Footer paper={paper} what="Star wheel, page 3 of 3" />
    </Paper>
  )
}



// FINDER CHART

const TARGET = DEEP.find(item => item.id === 'M31')
const HOP = [
  ['Find the Great Square', 'Look nearly overhead for four stars in a big square: the Great Square of Pegasus.'],
  ['Go to Mirach', 'From the Square\'s top-left star, Alpheratz, move left along a gentle curve of two stars. The second one is Mirach.'],
  ['Turn up', 'From Mirach, look up (north) for a fainter star, μ And. Keep going the same distance again to ν And.'],
  ['Spot the smudge', 'Just beside ν And is a soft oval glow. That\'s it: the light left it 2.5 million years ago.'],
]

function finderView(center, fov, width, height, ox, oy, mirror, loose = false) {
  const a0 = center.ra * RAD
  const d0 = center.dec * RAD
  const scale = (width / 2) / (2 * Math.tan((fov / 4) * RAD))

  return (ra, dec) => {
    const a = ra * RAD
    const d = dec * RAD
    const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0)

    if (cosc < (loose ? -0.98 : 0.2)) return null

    const k = 2 / (1 + cosc)
    const x = k * Math.cos(d) * Math.sin(a - a0)
    const y = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0))
    const sx = ox + width / 2 - scale * x * (mirror ? -1 : 1)
    const sy = oy + height / 2 - scale * y

    if (!loose && (sx < ox - 20 || sx > ox + width + 20 || sy < oy - 20 || sy > oy + height + 20)) return null

    return [sx, sy]
  }
}

function degreesToPoints(fov, width, deg) {
  return (width / 2) / (2 * Math.tan((fov / 4) * RAD)) * 2 * Math.tan((deg / 2) * RAD)
}

function FinderChart({ paper, options }) {
  const clip = useClip()
  const left = 34
  const usable = paper.width - left * 2
  const mirror = options.advanced && options.mirror
  const wide = { x: left, y: 104, w: usable, h: 300, fov: 62 }
  const close = { x: left, y: 420, w: 262, h: 262, fov: 12 }
  const wideCenter = { ra: 4, dec: 31 }
  const wideView = finderView(wideCenter, wide.fov, wide.w, wide.h, wide.x, wide.y, mirror)
  const wideLoose = finderView(wideCenter, wide.fov, wide.w, wide.h, wide.x, wide.y, mirror, true)
  const closeView = finderView(TARGET, close.fov, close.w, close.h, close.x, close.y, mirror)
  const closeLoose = finderView(TARGET, close.fov, close.w, close.h, close.x, close.y, mirror, true)
  const where = whereAt(TARGET.ra, TARGET.dec)
  const targetWide = wideView(TARGET.ra, TARGET.dec)
  const targetClose = closeView(TARGET.ra, TARGET.dec)
  const boxHalf = degreesToPoints(wide.fov, wide.w, close.fov) / 2
  const perDegree = degreesToPoints(close.fov, close.w, 1)
  const gear = options.gear
  const circles = gear === 'telrad' ? [0.5, 2, 4] : gear === 'finder' ? [5] : gear === 'binoculars' ? [7] : []
  const gearWords = { eyes: 'your eyes', binoculars: 'binoculars (7° circle)', finder: 'a finder scope (5° circle)', telrad: 'a Telrad (0.5°, 2° and 4° rings)' }
  const wideNames = ['Andromeda', 'Pegasus', 'Cassiopeia', 'Perseus', 'Triangulum', 'Pisces', 'Lacerta', 'Aries']
  const closeLabels = STARS.filter(star => star.mag < 4.7 && closeView(star.ra, star.dec))
  const textX = close.x + close.w + 22
  const textW = paper.width - left - textX

  return (
    <Paper paper={paper} label={`Finder chart for the Andromeda Galaxy, M31, for ${PLACE.name}. ${HOP.map(([t, w], i) => `Step ${i + 1}, ${t}: ${w}`).join(' ')}`}>
      <text x={left} y="52" fontFamily="Fraunces" fontSize="24" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>Andromeda Galaxy <tspan fontSize="15">(M31)</tspan></text>
      <text x={left} y="70" fontFamily="Nunito" fontSize="9.5" fill={INK}>A whole galaxy of stars, the farthest thing you can see with your eyes alone. Finder chart for {gearWords[gear]}.</text>
      <text x={left} y="90" fontFamily="Nunito" fontSize="10.5" fontWeight="800" fill={INK}>Where to look: {fists(where.alt)} at 8 pm{where.alt > 80 ? '' : `, toward the ${compass(where.az)}`}. Face east, then tip your head all the way back.</text>

      <defs>
        <clipPath id={`${clip}w`}><rect x={wide.x} y={wide.y} width={wide.w} height={wide.h} rx="10" /></clipPath>
        <clipPath id={`${clip}c`}><rect x={close.x} y={close.y} width={close.w} height={close.h} rx="10" /></clipPath>
      </defs>

      <g clipPath={`url(#${clip}w)`}>
        <MilkyWay place={wideLoose} />
        <Lines place={wideLoose} width={0.7} />
        <Stars stars={STARS.filter(star => star.mag <= 5)} place={wideView} boost={1.45} />
        {NAMES.filter(item => wideNames.includes(item.name)).map(item => {
          const p = wideView(item.ra, item.dec)

          return p && <text key={item.name} x={p[0]} y={p[1]} textAnchor="middle" fontFamily="Nunito" fontSize="10" fontWeight="800" fill={INK} stroke="white" strokeWidth="2.4" paintOrder="stroke">{item.name}</text>
        })}
        {STARS.filter(star => star.name && star.mag < 2.6).map(star => {
          const p = wideView(star.ra, star.dec)

          return p && <text key={star.hip} x={p[0] + 5} y={p[1] + 9} fontFamily="Nunito" fontSize="7.5" fontStyle="italic" fill={INK} stroke="white" strokeWidth="2" paintOrder="stroke">{star.name}</text>
        })}
        {targetWide && (
          <g>
            <rect x={targetWide[0] - boxHalf} y={targetWide[1] - boxHalf} width={boxHalf * 2} height={boxHalf * 2} fill="none" stroke={INK} strokeWidth="0.8" strokeDasharray="3 2" />
            <Symbol kind="galaxy" x={targetWide[0]} y={targetWide[1]} size={6} label="Andromeda Galaxy" />
            <text x={targetWide[0]} y={targetWide[1] + boxHalf + 11} textAnchor="middle" fontFamily="Nunito" fontSize="8" fontWeight="900" fill={INK} stroke="white" strokeWidth="2.4" paintOrder="stroke">Andromeda Galaxy · close up below</text>
          </g>
        )}
      </g>
      <rect x={wide.x} y={wide.y} width={wide.w} height={wide.h} rx="10" fill="none" stroke={INK} strokeWidth="0.8" />
      <g fontFamily="Nunito" fontSize="7.5" fontWeight="800" fill={INK}>
        <text x={wide.x + wide.w / 2} y={wide.y + 12} textAnchor="middle">North</text>
        <text x={mirror ? wide.x + wide.w - 8 : wide.x + 8} y={wide.y + wide.h / 2} textAnchor={mirror ? 'end' : 'start'}>East</text>
        <text x={mirror ? wide.x + 8 : wide.x + wide.w - 8} y={wide.y + wide.h / 2} textAnchor={mirror ? 'start' : 'end'}>West</text>
        <text x={wide.x + 10} y={wide.y + wide.h - 9} fontWeight="400">Where to look · about 60° of sky{mirror ? ' · mirror image' : ''}</text>
      </g>

      <g clipPath={`url(#${clip}c)`}>
        <Lines place={closeLoose} width={0.7} />
        <Stars stars={STARS} place={closeView} boost={1.9} />
        {['M31', 'M32', 'M110'].map(id => {
          const item = DEEP.find(entry => entry.id === id)
          const p = closeView(item.ra, item.dec)
          const rx = Math.max(2.5, perDegree * item.size[0] / 120)
          const ry = Math.max(2, perDegree * item.size[1] / 120)

          return p && (
            <g key={id}>
              <ellipse cx={p[0]} cy={p[1]} rx={rx} ry={ry} transform={`rotate(${mirror ? -55 : 55} ${p[0]} ${p[1]})`} fill="white" stroke={INK} strokeWidth="0.8" />
              <text x={p[0] + (id === 'M31' ? 10 : 6)} y={p[1] + (id === 'M110' ? -6 : id === 'M32' ? 9 : 3)} fontFamily="Nunito" fontSize={id === 'M31' ? 9 : 7} fontWeight="900" fill={INK} stroke="white" strokeWidth="2" paintOrder="stroke">{id}</text>
            </g>
          )
        })}
        {closeLabels.map(star => {
          const p = closeView(star.ra, star.dec)

          return <text key={star.hip} x={p[0] + 6} y={p[1] + 3} fontFamily="Nunito" fontSize="8" fontStyle="italic" fill={INK} stroke="white" strokeWidth="2" paintOrder="stroke">{star.name ?? star.bayer}{options.advanced ? ` ${star.mag.toFixed(1)}` : ''}</text>
        })}
        {targetClose && circles.map(deg => <circle key={deg} cx={targetClose[0]} cy={targetClose[1]} r={degreesToPoints(close.fov, close.w, deg) / 2} fill="none" stroke={INK} strokeWidth="0.9" strokeDasharray={gear === 'telrad' ? undefined : '5 3'} />)}
      </g>
      <rect x={close.x} y={close.y} width={close.w} height={close.h} rx="10" fill="none" stroke={INK} strokeWidth="0.8" />
      <g fontFamily="Nunito" fontSize="7.5" fill={INK}>
        <text x={close.x + 10} y={close.y + 16}>Close up · 12° · stars to magnitude 6{mirror ? ' · mirror image' : ''}</text>
        <line x1={close.x + close.w - 10 - perDegree * 5} x2={close.x + close.w - 10} y1={close.y + close.h - 22} y2={close.y + close.h - 22} stroke={INK} strokeWidth="1.2" />
        <text x={close.x + close.w - 10} y={close.y + close.h - 10} textAnchor="end">5°, about three fingers</text>
      </g>

      <foreignObject x={textX} y={close.y - 4} width={textW} height={close.h + 10}>
        <div xmlns="http://www.w3.org/1999/xhtml" style={{ font: '400 9.2px/1.42 Nunito', color: INK }}>
          <p style={{ margin: '0 0 6px', font: '600 14px Fraunces', fontVariationSettings: "'SOFT' 100" }}>How to get there</p>
          <ol style={{ margin: 0, paddingLeft: 15 }}>
            {HOP.map(([title, words]) => <li key={title} style={{ marginBottom: 5 }}><b>{title}.</b> {words}</li>)}
          </ol>
          <p style={{ margin: '8px 0 2px', font: '600 12px Fraunces', fontVariationSettings: "'SOFT' 100" }}>What you'll see</p>
          <p style={{ margin: 0 }}>A soft gray oval, wider than the full Moon, brightest in the middle. Look a little to one side of it and it grows. Tonight's bright Moon will make it fainter.</p>
          <p style={{ margin: '8px 0 2px', font: '600 12px Fraunces', fontVariationSettings: "'SOFT' 100" }}>Best time</p>
          <p style={{ margin: 0 }}>High all evening from September to January.</p>
        </div>
      </foreignObject>

      <g transform={`translate(${left} ${close.y + close.h + 26})`} fontFamily="Nunito" fontSize="7.5" fill={INK}>
        <text fontWeight="800" fontSize="8.5">Symbols</text>
        {[['galaxy', 'Galaxy'], ['cluster', 'Star cluster'], ['globular', 'Ball of stars'], ['nebula', 'Glowing cloud'], ['planetary', 'Dying star\'s shell']].map(([kind, word], i) => (
          <g key={kind} transform={`translate(${i * 98} 18)`}>
            <Symbol kind={kind} x={6} y={-3} size={4.5} label={word} />
            <text x="16">{word}</text>
          </g>
        ))}
      </g>

      <Footer paper={paper} what="Finder chart" />
    </Paper>
  )
}



// TONIGHT'S SKY SHEET

const SIDEREAL = (Astronomy.SiderealTime(NIGHT) + PLACE.longitude / 15 + 48) % 24

function skyAltAz(ra, dec) {
  const hourAngle = (SIDEREAL * 15 - ra) * RAD
  const lat = PLACE.latitude * RAD
  const d = dec * RAD
  const sinAlt = Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(hourAngle)
  const alt = Math.asin(sinAlt)
  const az = Math.atan2(-Math.cos(d) * Math.sin(hourAngle), Math.sin(d) * Math.cos(lat) - Math.cos(d) * Math.sin(lat) * Math.cos(hourAngle))

  return { alt: alt / RAD, az: (az / RAD + 360) % 360 }
}

function skyView(cx, cy, radius, loose = false) {
  return (ra, dec) => {
    const { alt, az } = skyAltAz(ra, dec)

    if (alt < (loose ? -88 : -12)) return null

    const r = radius * Math.tan(((90 - alt) / 2) * RAD)

    return [cx - r * Math.sin(az * RAD), cy - r * Math.cos(az * RAD)]
  }
}

const SKY_BODIES = ['Moon', 'Saturn', 'Jupiter', 'Mars', 'Venus'].map(name => {
  const eq = Astronomy.Equator(name, NIGHT, OBSERVER, true, true)

  return { name, ra: eq.ra * 15, dec: eq.dec }
})

const TONIGHT_LIST = [
  { group: 'With your eyes', items: [
    { kind: 'moon', name: 'The Moon', ra: SKY_BODIES[0].ra, dec: SKY_BODIES[0].dec, line: 'Nearly full and rising. So bright it hides the faintest stars tonight.' },
    { kind: 'planet', name: 'Saturn', ra: SKY_BODIES[1].ra, dec: SKY_BODIES[1].dec, line: 'A steady, cream-colored "star" that doesn\'t twinkle.' },
    { kind: 'cluster', name: 'The Pleiades', ra: 56.75, dec: 24.12, line: 'A tiny, misty dipper of six or seven stars.' },
    { kind: 'star', name: 'Cassiopeia', ra: 15, dec: 60, line: 'Five stars in a big W (or M, depending on the hour).' },
  ] },
  { group: 'With binoculars', items: [
    { kind: 'galaxy', name: 'Andromeda Galaxy', ra: 10.68, dec: 41.27, line: 'A soft oval glow, 2.5 million light-years away.' },
    { kind: 'cluster', name: 'Double Cluster', ra: 34.75, dec: 57.13, line: 'Two sparkling star clusters side by side.' },
    { kind: 'moon', name: 'The Moon\'s seas', ra: SKY_BODIES[0].ra, dec: SKY_BODIES[0].dec, line: 'Dark plains of old lava, and craters along the shadow\'s edge.' },
  ] },
  { group: 'With a telescope', items: [
    { kind: 'planet', name: 'Saturn\'s rings', ra: SKY_BODIES[1].ra, dec: SKY_BODIES[1].dec, line: 'Tipped only a little toward us this year, so they look thin.' },
    { kind: 'star', name: 'Almach', ra: 30.97, dec: 42.33, line: 'A gold star with a small blue partner right beside it.' },
  ] },
]

function MoonPicture({ x, y, r }) {
  const lit = Astronomy.Illumination('Moon', NIGHT).phase_fraction
  const bulge = r * (2 * lit - 1)

  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={FAINT} stroke={INK} strokeWidth="0.7" />
      <path d={`M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}A${Math.abs(bulge)} ${r} 0 0 ${bulge > 0 ? 0 : 1} ${x} ${y - r}Z`} fill="white" stroke={INK} strokeWidth="0.5" />
    </g>
  )
}

function SkySheet({ paper, options }) {
  const clip = useClip()
  const radius = Math.min(paper.width - 100, 500) / 2
  const cx = paper.width / 2
  const cy = 112 + radius
  const place = skyView(cx, cy, radius)
  const placeLoose = skyView(cx, cy, radius, true)
  const large = options.large
  const limit = large ? 4.5 : 5
  const directions = [['North', 0], ['Northeast', 45], ['East', 90], ['Southeast', 135], ['South', 180], ['Southwest', 225], ['West', 270], ['Northwest', 315]]

  return (
    <Paper paper={paper} label={`Tonight's sky over ${PLACE.name} at 8 pm on ${NIGHT_WORDS}: a round map of the whole sky with the horizon at the edge.`}>
      <text x={cx} y="50" textAnchor="middle" fontFamily="Fraunces" fontSize="24" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>The sky tonight</text>
      <text x={cx} y="68" textAnchor="middle" fontFamily="Nunito" fontSize="10" fontWeight="700" fill={INK}>{PLACE.name} · {NIGHT_WORDS} · 8 pm</text>
      <text x={cx} y="83" textAnchor="middle" fontFamily="Nunito" fontSize="8.5" fill={INK}>Hold the map up and turn it so the direction you're facing is at the bottom. The middle is straight overhead.</text>

      <defs>
        <clipPath id={clip}><circle cx={cx} cy={cy} r={radius} /></clipPath>
      </defs>

      <circle cx={cx} cy={cy} r={radius} fill="white" stroke={INK} strokeWidth="1.2" />
      <g clipPath={`url(#${clip})`}>
        <MilkyWay place={placeLoose} />
        <path d={polyline(ECLIPTIC.map(([ra, dec]) => place(ra, dec)).filter(Boolean))} fill="none" stroke={LINE} strokeWidth="0.8" strokeDasharray="0.1 2.8" strokeLinecap="round" />
        <Lines place={place} width={0.7} />
        <Stars stars={STARS.filter(star => star.mag <= limit)} place={place} large={large} />
        {NAMES.filter(item => item.rank <= (large ? 1 : 2)).map(item => {
          const p = place(item.ra, item.dec)

          return p && <text key={item.name} x={p[0]} y={p[1]} textAnchor="middle" fontFamily="Nunito" fontSize={large ? 10.5 : 8.6} fontWeight="800" fill={INK} stroke="white" strokeWidth="2.4" paintOrder="stroke">{item.name}</text>
        })}
        {STARS.filter(star => star.name && star.mag < 1.6).map(star => {
          const p = place(star.ra, star.dec)

          return p && <text key={star.hip} x={p[0] + 4} y={p[1] + 9} fontFamily="Nunito" fontSize={large ? 8.5 : 7} fontStyle="italic" fill={INK} stroke="white" strokeWidth="2" paintOrder="stroke">{star.name}</text>
        })}
        {SKY_BODIES.map(body => {
          const p = place(body.ra, body.dec)

          if (!p || skyAltAz(body.ra, body.dec).alt < 0) return null

          return (
            <g key={body.name}>
              {body.name === 'Moon' ? <MoonPicture x={p[0]} y={p[1]} r={9} /> : <circle cx={p[0]} cy={p[1]} r="4" fill="white" stroke={INK} strokeWidth="1.4" />}
              {body.name !== 'Moon' && <circle cx={p[0]} cy={p[1]} r="1.4" fill={INK} />}
              <text x={p[0] + (body.name === 'Moon' ? 13 : 8)} y={p[1] + 4} fontFamily="Nunito" fontSize={large ? 11 : 9.5} fontWeight="900" fill={INK} stroke="white" strokeWidth="2.4" paintOrder="stroke">{body.name}</text>
            </g>
          )
        })}
      </g>
      <g stroke="#7b789a" strokeWidth="0.8">
        <line x1={cx - 5} x2={cx + 5} y1={cy} y2={cy} />
        <line x1={cx} x2={cx} y1={cy - 5} y2={cy + 5} />
      </g>

      {directions.map(([word, az]) => {
        const r = radius + 14
        const x = cx - r * Math.sin(az * RAD)
        const y = cy - r * Math.cos(az * RAD)
        const turn = az > 90 && az < 270 ? 180 - az : -az

        return <text key={word} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={az % 90 ? 8 : 10.5} fontWeight="900" fill={INK} transform={`rotate(${turn} ${x} ${y})`}>{word}</text>
      })}

      <g fontFamily="Nunito" fontSize="8" fill={INK} textAnchor="middle">
        <text x={cx} y={cy + radius + 46} fontWeight="800">This map also works for</text>
        <text x={cx} y={cy + radius + 59}>November 11 at 9 pm · November 26 at 8 pm · December 11 at 7 pm</text>
        <text x={cx} y={cy + radius + 76} fill="#5b5880">The dotted line is the Sun's path: planets are always near it.</text>
      </g>

      <Footer paper={paper} what="Tonight's sky, front" />
    </Paper>
  )
}

function SkyListSheet({ paper }) {
  const left = 40
  const usable = paper.width - left * 2
  let y = 108

  return (
    <Paper paper={paper} label={`What to look for tonight: ${TONIGHT_LIST.map(group => `${group.group}: ${group.items.map(item => item.name).join(', ')}`).join('. ')}.`}>
      <text x={left} y="56" fontFamily="Fraunces" fontSize="22" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>What to look for tonight</text>
      <text x={left} y="76" fontFamily="Nunito" fontSize="9.5" fill={INK}>From {PLACE.name} at 8 pm. "Fists up" means how many fists, held at arm's length, from the horizon.</text>

      {TONIGHT_LIST.map(group => {
        const top = y
        y += 34 + group.items.length * 50 + 18

        return (
          <g key={group.group} transform={`translate(${left} ${top})`}>
            <text fontFamily="Fraunces" fontSize="15" fontWeight="600" fill={INK} style={{ fontVariationSettings: "'SOFT' 100" }}>{group.group}</text>
            {group.items.map((item, i) => {
              const where = skyAltAz(item.ra, item.dec)

              return (
                <g key={item.name} transform={`translate(0 ${20 + i * 50})`}>
                  <rect width={usable} height="42" rx="10" fill={WASH} />
                  <g transform="translate(22 21)">
                    {item.kind === 'moon' ? <MoonPicture x={0} y={0} r={8} /> : item.kind === 'planet' ? <g><circle r="5" fill="white" stroke={INK} strokeWidth="1.4" /><circle r="1.6" fill={INK} /></g> : item.kind === 'star' ? <circle r="3.4" fill={INK} stroke="white" /> : <Symbol kind={item.kind} x={0} y={0} size={6} label={item.name} />}
                  </g>
                  <text x="44" y="17" fontFamily="Nunito" fontSize="10.5" fontWeight="900" fill={INK}>{item.name}</text>
                  <text x="44" y="32" fontFamily="Nunito" fontSize="9" fill={INK}>{item.line}</text>
                  <text x={usable - 14} y="17" textAnchor="end" fontFamily="Nunito" fontSize="8.5" fontWeight="800" fill={INK}>{where.alt > 80 ? 'Overhead' : `${compass(where.az)[0].toUpperCase()}${compass(where.az).slice(1)}`}</text>
                  <text x={usable - 14} y="32" textAnchor="end" fontFamily="Nunito" fontSize="8.5" fill={INK}>{where.alt > 80 ? 'look straight up' : fists(where.alt)}</text>
                </g>
              )
            })}
          </g>
        )
      })}

      <Footer paper={paper} what="Tonight's sky, back" />
    </Paper>
  )
}



// CHARTS

const CHARTS = [
  { id: 'wheel', name: 'Star wheel', line: 'Turn it to any night of the year.', pages: [['The disk', StarDisk], ['The cover', WheelCover], ['Building it', WheelSteps]], note: '3 pages · card stock works best' },
  { id: 'finder', name: 'Finder chart', line: 'Find one object, step by step.', pages: [['Andromeda Galaxy', FinderChart]], note: '1 page' },
  { id: 'sky', name: "Tonight's sky", line: 'The whole sky for one night.', pages: [['The map', SkySheet], ['What to look for', SkyListSheet]], note: '2 pages · print on both sides if you like' },
]

function ChartPicture({ id }) {
  if (id === 'wheel') return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="var(--frost)" />
      <circle cx="32" cy="32" r="21" fill="var(--snow)" />
      <path d="M14 30c2-14 34-14 36 0c0 12-8 20-18 20s-18-8-18-20z" fill="var(--raised)" />
      <circle cx="26" cy="32" r="1.6" fill="var(--beak)" /><circle cx="36" cy="27" r="1.2" fill="var(--frost)" /><circle cx="39" cy="38" r="1.4" fill="var(--frost)" /><circle cx="30" cy="42" r="1" fill="var(--frost)" />
      <circle cx="32" cy="22" r="2.4" fill="var(--bronze)" />
    </svg>
  )
  if (id === 'finder') return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="13" y="7" width="38" height="50" rx="5" fill="var(--frost)" />
      <circle cx="32" cy="29" r="11" fill="none" stroke="var(--teal)" strokeWidth="2.6" />
      <ellipse cx="32" cy="29" rx="5" ry="2.2" transform="rotate(-30 32 29)" fill="var(--wing)" />
      <circle cx="21" cy="17" r="1.4" fill="var(--ink)" /><circle cx="44" cy="40" r="1.6" fill="var(--ink)" /><circle cx="22" cy="44" r="1.1" fill="var(--ink)" />
      <path d="M19 50h26" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )

  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="9" y="7" width="46" height="52" rx="5" fill="var(--frost)" />
      <circle cx="32" cy="32" r="18" fill="var(--high)" />
      <path d="M20 26l8 4 7-6 8 5" fill="none" stroke="var(--lilac)" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="20" cy="26" r="1.4" fill="var(--frost)" /><circle cx="28" cy="30" r="1.2" fill="var(--frost)" /><circle cx="35" cy="24" r="1.6" fill="var(--frost)" /><circle cx="43" cy="29" r="1.2" fill="var(--frost)" />
      <circle cx="38" cy="41" r="3" fill="var(--moon)" />
    </svg>
  )
}



// PAGE

function guessPaper() {
  return /-(US|CA|MX|PH)$/.test(navigator.language) || navigator.language === 'en' ? 'letter' : 'a4'
}

function Radio({ name, value, current, onChange, children, hint }) {
  return (
    <label className="choice">
      <input type="radio" name={name} value={value} checked={current === value} onChange={() => onChange(value)} />
      <span>{children}{hint && <small>{hint}</small>}</span>
    </label>
  )
}

function Check({ checked, onChange, children, hint }) {
  return (
    <label className="choice">
      <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span>{children}{hint && <small>{hint}</small>}</span>
    </label>
  )
}

function Settings({ chart, options, set }) {
  return (
    <div className="card settings">
      <h2>Settings</h2>

      <div className="setting place">
        <span className="setting-name">Made for</span>
        <span><b>{PLACE.name}</b> · 38.6°N</span>
        <button type="button" className="text-link">Change</button>
      </div>

      <fieldset className="setting">
        <legend>Paper</legend>
        <div className="row">
          <Radio name="paper" value="letter" current={options.paper} onChange={value => set({ paper: value })}>Letter</Radio>
          <Radio name="paper" value="a4" current={options.paper} onChange={value => set({ paper: value })}>A4</Radio>
        </div>
      </fieldset>

      {chart === 'wheel' && (
        <fieldset className="setting">
          <legend>On the disk</legend>
          <Radio name="disk" value="constellations" current={options.disk} onChange={value => set({ disk: value })} hint="Star patterns with their names">Constellations</Radio>
          <Radio name="disk" value="treasures" current={options.disk} onChange={value => set({ disk: value })} hint="Adds clusters and galaxies to find">Binocular treasures</Radio>
          <Radio name="disk" value="blank" current={options.disk} onChange={value => set({ disk: value })} hint="Stars only: draw your own patterns">Blank</Radio>
        </fieldset>
      )}

      {chart === 'finder' && (
        <>
          <div className="setting">
            <label className="setting-name" htmlFor="object">Object</label>
            <input id="object" className="search" type="search" defaultValue="Andromeda Galaxy (M31)" />
          </div>
          <fieldset className="setting">
            <legend>Circles for</legend>
            <div className="grid-2">
              <Radio name="gear" value="eyes" current={options.gear} onChange={value => set({ gear: value })}>Just eyes</Radio>
              <Radio name="gear" value="binoculars" current={options.gear} onChange={value => set({ gear: value })}>Binoculars</Radio>
              <Radio name="gear" value="finder" current={options.gear} onChange={value => set({ gear: value })}>Finder scope</Radio>
              <Radio name="gear" value="telrad" current={options.gear} onChange={value => set({ gear: value })}>Telrad</Radio>
            </div>
          </fieldset>
          {options.advanced && <Check checked={options.mirror} onChange={value => set({ mirror: value })} hint="For telescopes with a star diagonal">Mirror image</Check>}
        </>
      )}

      {chart === 'sky' && (
        <div className="setting">
          <span className="setting-name">Night and time</span>
          <span>Tonight, Nov 26 · 8 pm</span>
          <button type="button" className="text-link">Change</button>
        </div>
      )}

      <Check checked={options.large} onChange={value => set({ large: value })} hint="Bigger labels, fewer faint stars">Large print</Check>
    </div>
  )
}

function Preview({ chart, options }) {
  const paper = PAPERS[options.paper]
  const info = CHARTS.find(item => item.id === chart)

  return (
    <div className="card preview">
      <h2>What you'll print</h2>
      <div className="pages">
        {info.pages.map(([title, Sheet], i) => (
          <figure key={title}>
            <div className="thumb"><Sheet paper={paper} options={options} /></div>
            <figcaption>{info.pages.length > 1 ? `${i + 1}. ` : ''}{title}</figcaption>
          </figure>
        ))}
      </div>
      <p className="note">{info.note} · print at "Actual size"</p>
      <div className="actions">
        <button type="button" className="press" onClick={() => window.print()}>Print</button>
        <details className="pdf">
          <summary>How to save as a PDF</summary>
          <p>Press Print, then pick <b>Save as PDF</b> as the printer. On a Mac it's the PDF button at the bottom; on Windows, choose "Microsoft Print to PDF"; on a phone, tap Print, then Share.</p>
        </details>
      </div>
    </div>
  )
}

function PrintPage({ chart, options, set }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Printable charts</h1>
        <p>Star wheels and finder charts to print and take outside.</p>
      </header>

      <fieldset className="charts">
        <legend className="hidden">Choose a chart</legend>
        {CHARTS.map(item => (
          <label key={item.id} className="chart-choice" data-chosen={chart === item.id}>
            <input type="radio" name="chart" value={item.id} checked={chart === item.id} onChange={() => set({ chart: item.id })} />
            <span className="chart-well"><ChartPicture id={item.id} /></span>
            <span className="chart-words">
              <b>{item.name}</b>
              <span>{item.line}</span>
            </span>
            <span className="chart-check" aria-hidden="true">✓</span>
          </label>
        ))}
      </fieldset>

      <div className="workspace">
        <Settings chart={chart} options={options} set={set} />
        <Preview chart={chart} options={options} />
      </div>
    </div>
  )
}



// REVIEW SHEET

function PrintArea({ chart, options }) {
  const paper = PAPERS[options.paper]
  const info = CHARTS.find(item => item.id === chart)

  return (
    <div className="print-area" aria-hidden="true">
      <style>{`@page { size: ${paper.page}; margin: 0; }`}</style>
      {info.pages.map(([title, Sheet]) => <div key={title} className="print-page" data-paper={paper.id}><Sheet paper={paper} options={options} /></div>)}
    </div>
  )
}

const SHEET_NOTES = {
  'The disk': 'A real star wheel for St. Louis, drawn from about 1,600 stars. The months run around the rim; the date ticks are worked out for 90.2°W, so no time-zone fixing is needed.',
  'The cover': 'The window is the exact shape of the horizon at 38.6°N. The thin strip holds the fastener over Polaris. Hours from 5 pm to 7 am run along the top.',
  'Building it': 'Five steps with pictures, then four tips for using it outside.',
  'Andromeda Galaxy': 'Top: where to look, with the close-up area boxed. Bottom: the close up with the gear circle, and the written star-hop beside it.',
  'The map': 'Like the Evening Sky Map: the whole sky at 8 pm, Moon drawn in its real phase, Saturn marked.',
  'What to look for': 'Grouped Eyes / Binoculars / Telescope. Directions are worked out for 8 pm from St. Louis.',
}

function Review() {
  const [state, setState] = useState({ chart: params.get('chart') ?? 'wheel', paper: guessPaper(), disk: 'constellations', gear: 'binoculars', mirror: false, large: false, advanced: false })
  const set = change => setState(old => ({ ...old, ...change }))
  const paper = PAPERS[state.paper]

  if (ONLY_PAGE) return (
    <>
      <div className="solo"><PrintPage chart={state.chart} options={state} set={set} /></div>
      <PrintArea chart={state.chart} options={state} />
    </>
  )

  return (
    <>
      <main className="review">
        <header className="review-head">
          <h1>Printable charts · mockup round 1</h1>
          <p>Everything below is drawn from Starling's real star data for St. Louis on November 26, 2026. Change the settings in the page and the sheets further down change too. The Print button really prints, so you can build the wheel and try it.</p>
          <div className="mode" role="group" aria-label="Starling mode (mockup only)">
            <span>Mode (mockup only):</span>
            <button type="button" aria-pressed={!state.advanced} onClick={() => set({ advanced: false, mirror: false })}>Hobbyist</button>
            <button type="button" aria-pressed={state.advanced} onClick={() => set({ advanced: true })}>Advanced</button>
          </div>
        </header>

        <section>
          <h2 className="section-title">1. The page</h2>
          <p className="section-note">A calm information page: pick a chart, adjust a few settings, see exactly what will print, then one yellow Print button.</p>
          <div className="frame"><PrintPage chart={state.chart} options={state} set={set} /></div>
        </section>

        <section>
          <h2 className="section-title">2. The printed sheets, full size</h2>
          <p className="section-note">Dark indigo ink on white, nothing in red (red ink disappears under a red flashlight), shapes rather than colors for object types.</p>
          {CHARTS.map(item => (
            <div key={item.id} className="sheet-group">
              <h3>{item.name}</h3>
              <div className="sheet-row">
                {item.pages.map(([title, Sheet]) => (
                  <figure key={title} className="big-sheet">
                    <Sheet paper={paper} options={state} />
                    <figcaption><b>{title}.</b> {SHEET_NOTES[title]}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section>
          <h2 className="section-title">3. On a phone</h2>
          <p className="section-note">The chart cards stack, settings come next, and the page previews scroll sideways. Phones print through Share or Print.</p>
          <iframe className="phone" title="Printable charts on a phone" src="tool-printables.html?only=page" />
        </section>

        <section className="questions">
          <h2 className="section-title">Things to react to</h2>
          <ul>
            <li>Does the page feel calm and clear? Is three chart cards across the top the right start?</li>
            <li>The star wheel: do the disk and cover look like something you'd want to build? Try printing it!</li>
            <li>The finder chart: is the written star-hop helpful next to the pictures?</li>
            <li>Tonight's sky: too much, too little, or about right on each side?</li>
          </ul>
        </section>
      </main>
      <PrintArea chart={state.chart} options={state} />
    </>
  )
}

createRoot(document.getElementById('root')).render(<Review />)
