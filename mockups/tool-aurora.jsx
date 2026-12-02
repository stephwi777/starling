import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as Astronomy from 'astronomy-engine'
import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm'
import * as topojson from 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/components/ui/ui.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import { usePlace } from '../src/place/usePlace.js'
import { useSettings } from '../src/settings/useSettings.js'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const variant = params.get('v')
const STORM = variant === 'storm'
const FORCE_ADVANCED = params.get('mode') === 'advanced'
const NOAA = 'https://services.swpc.noaa.gov'
const LAND = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json'
const HOUR = 60 * 60 * 1000
const SIZE = 440
const TILT = 56
const STEPS = [3, 8, 15, 25, 40]
const STEP_NAMES = ['Faint', 'Fair', 'Bright', 'Strong', 'Very strong']
const STEP_OPACITY = [0.7, 0.9, 1, 1, 1]
const LEVELS = ['Unlikely', 'Possible', 'Likely']
const MAG_POLE = [-72.7, 80.8]
const SAMPLE_KP = [7.33, 7.67, 8, 7.67, 7, 6.33, 5.67, 5.33, 5, 4.67, 4.33, 4, 4.33, 4.67, 4.33, 4, 3.67, 3.33, 3.67, 4, 3.67, 3.33, 3, 3, 3]

const TOWNS = [
  { name: 'Fairbanks', country: 'Alaska', lon: -147.7, lat: 64.8 },
  { name: 'Yellowknife', country: 'Canada', lon: -114.4, lat: 62.5 },
  { name: 'Churchill', country: 'Canada', lon: -94.2, lat: 58.8 },
  { name: 'Reykjavík', country: 'Iceland', lon: -21.9, lat: 64.1 },
  { name: 'Tromsø', country: 'Norway', lon: 18.9, lat: 69.6 },
  { name: 'Abisko', country: 'Sweden', lon: 18.8, lat: 68.3 },
  { name: 'Rovaniemi', country: 'Finland', lon: 25.7, lat: 66.5 },
  { name: 'Hobart', country: 'Tasmania', lon: 147.3, lat: -42.9 },
  { name: 'Queenstown', country: 'New Zealand', lon: 168.7, lat: -45.0 },
  { name: 'Ushuaia', country: 'Argentina', lon: -68.3, lat: -54.8 },
]

const AREAS = [
  ...TOWNS,
  { name: 'Hudson Bay', lon: -85, lat: 60 },
  { name: 'Greenland', lon: -40, lat: 72 },
  { name: 'Svalbard', lon: 16, lat: 78 },
  { name: 'northern Russia', lon: 60, lat: 68 },
  { name: 'Siberia', lon: 110, lat: 68 },
  { name: 'the Bering Sea', lon: -175, lat: 60 },
  { name: 'northern Canada', lon: -105, lat: 67 },
  { name: 'Scotland', lon: -4, lat: 57 },
  { name: 'the Great Lakes', lon: -84, lat: 45 },
  { name: 'Antarctica', lon: 0, lat: -78 },
  { name: 'the Southern Ocean', lon: 100, lat: -62 },
  { name: 'Patagonia', lon: -70, lat: -48 },
]



// WORDS

function kpWord(kp) {
  if (kp < 3) return 'Quiet'
  if (kp < 5) return 'Active'
  if (kp < 6) return 'Minor storm'
  if (kp < 7) return 'Moderate storm'
  if (kp < 8) return 'Strong storm'
  if (kp < 9) return 'Severe storm'
  return 'Extreme storm'
}

function stepIndex(value) {
  return STEPS.findLastIndex(step => value >= step)
}

function strengthWord(value) {
  const index = stepIndex(value)
  return index < 0 ? 'None' : STEP_NAMES[index]
}

function cloudWord(cloud) {
  if (cloud === null) return 'Clouds unknown'
  if (cloud < 25) return 'Clear'
  if (cloud < 60) return 'Partly cloudy'
  if (cloud < 85) return 'Mostly cloudy'
  return 'Cloudy'
}

function hourWord(date, timeZone) {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(date).replace(':00', '').replace(' ', '').toLowerCase()
}

function dayWord(date, timeZone) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(date)
}

function nightKey(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(date.getTime() - 12 * HOUR))
}

function coordinates(lon, lat) {
  return `${Math.abs(Math.round(lat))}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(Math.round(lon))}°${lon >= 0 ? 'E' : 'W'}`
}

function nearestArea(lon, lat) {
  const found = d3.least(AREAS, area => d3.geoDistance([area.lon, area.lat], [lon, lat]))
  const km = d3.geoDistance([found.lon, found.lat], [lon, lat]) * 6371
  return km < 700 ? `near ${found.name}` : `over ${coordinates(lon, lat)}`
}



// SKY

function observerOf(place) {
  return new Astronomy.Observer(place.latitude, place.longitude, 0)
}

function sunAltitude(date, latitude, longitude) {
  const observer = new Astronomy.Observer(latitude, longitude, 0)
  const sky = Astronomy.Equator('Sun', date, observer, true, true)
  return Astronomy.Horizon(date, observer, sky.ra, sky.dec, 'normal').altitude
}

function darkSpan(place, now) {
  const observer = observerOf(place)
  const from = sunAltitude(now, place.latitude, place.longitude) < -12 ? new Date(now.getTime() - 16 * HOUR) : now
  const begin = Astronomy.SearchAltitude('Sun', observer, -1, from, 2, -12)
  const end = begin && Astronomy.SearchAltitude('Sun', observer, 1, begin.date, 2, -12)
  return { begin: begin?.date ?? null, end: end?.date ?? null }
}

function moonWords(place, span) {
  if (!span.begin) return null
  const observer = observerOf(place)
  const lit = Astronomy.Illumination('Moon', span.begin).phase_fraction
  const waxing = Astronomy.MoonPhase(span.begin) < 180
  const rise = Astronomy.SearchRiseSet('Moon', observer, 1, new Date(span.begin.getTime() - 12 * HOUR), 1)
  const set = Astronomy.SearchRiseSet('Moon', observer, -1, span.begin, 1)
  const name = lit < 0.05 ? 'New Moon' : lit < 0.4 ? `${waxing ? 'Waxing' : 'Waning'} crescent` : lit < 0.6 ? `${waxing ? 'First' : 'Last'} quarter` : lit < 0.95 ? `${waxing ? 'Waxing' : 'Waning'} gibbous` : 'Full Moon'
  return { name, lit: Math.round(lit * 100), rise: rise?.date ?? null, set: set?.date ?? null, bright: lit > 0.6 }
}

function nightCircle(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = (date - start) / 86400000
  const declination = -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10))
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60
  const sunLon = -(hours - 12) * 15

  return d3.geoCircle().center([sunLon + 180, -declination]).radius(90)()
}



// AURORA GRID

function toGrid(ovation) {
  const width = 361
  const height = 181
  const values = new Float64Array(width * height)

  ovation.coordinates.forEach(([lon, lat, value]) => {
    const x = (lon + 180) % 360
    values[(lat + 90) * width + x] = value
    if (x === 0) values[(lat + 90) * width + 360] = value
  })

  return { width, height, values }
}

function valueAt(grid, lon, lat) {
  const x = (((Math.round(lon) + 180) % 360) + 360) % 360
  const y = Math.max(0, Math.min(180, Math.round(lat) + 90))
  return grid.values[y * grid.width + x]
}

function strongGrid(grid) {
  const values = new Float64Array(grid.values.length)

  for (let y = 0; y < grid.height; y++) {
    const lat = y - 90
    const from = lat > 0 ? Math.min(90, lat + 9) : Math.max(-90, lat - 9)
    for (let x = 0; x < grid.width; x++) {
      values[y * grid.width + x] = Math.min(100, grid.values[(from + 90) * grid.width + x] * 4)
    }
  }

  return { ...grid, values }
}

const toMagnetic = d3.geoRotation([-MAG_POLE[0], 90 - MAG_POLE[1]])

function estimateGrid(grid, kpChange, hours) {
  const values = new Float64Array(grid.values.length)
  const gain = 1.35 ** kpChange

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const [magLon, magLat] = toMagnetic([x - 180, y - 90])
      const fromLat = Math.max(-90, Math.min(90, magLat + Math.sign(magLat) * 2.5 * kpChange))
      const [lon, lat] = toMagnetic.invert([magLon + 15 * hours, fromLat])
      values[y * grid.width + x] = Math.min(100, valueAt(grid, lon, lat) * gain)
    }
  }

  return { ...grid, values }
}

function auroraShapes(grid) {
  const data = { data: Float64Array.from(grid.values), width: grid.width, height: grid.height }
  d3.blur2(data, 1)

  return d3.contours().size([grid.width, grid.height]).thresholds(STEPS)(data.data).map(shape => {
    shape.coordinates = shape.coordinates.map(polygon => {
      const rings = polygon.map(ring => ring.map(([x, y]) => [x - 180.5, y - 90.5]))
      return d3.geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI ? rings.map(ring => ring.reverse()) : rings
    })
    return shape
  })
}

function strongest(grid, hemisphere) {
  let best = { value: -1, lon: 0, lat: 0 }

  for (let y = 0; y < grid.height; y++) {
    const lat = y - 90
    if (Math.sign(lat) !== hemisphere) continue
    for (let x = 0; x < 360; x++) {
      const value = grid.values[y * grid.width + x]
      if (value > best.value) best = { value, lon: x - 180, lat }
    }
  }

  return best
}



// VIEW LINES

function edgeAt(grid, lon, hemisphere) {
  for (let lat = 40; lat <= 80; lat++) {
    if (valueAt(grid, lon, hemisphere * lat) >= 8) return lat
  }
  return null
}

function fillGaps(raw) {
  const known = raw.map((lat, i) => [i, lat]).filter(([, lat]) => lat !== null)
  if (known.length === 0) return raw.map(() => 80)

  return raw.map((lat, i) => {
    if (lat !== null) return lat
    const before = [...known].reverse().find(([k]) => k < i) ?? [known.at(-1)[0] - 361, known.at(-1)[1]]
    const after = known.find(([k]) => k > i) ?? [known[0][0] + 361, known[0][1]]
    return before[1] + (after[1] - before[1]) * (i - before[0]) / (after[0] - before[0])
  })
}

function viewLines(grid, hemisphere) {
  const raw = fillGaps(d3.range(-180, 181).map(lon => edgeAt(grid, lon, hemisphere)))
  const edge = raw.map((_, i) => d3.mean(d3.range(-20, 21), k => raw[(i + k + 361) % 361]))
  const line = offset => ({ type: 'LineString', coordinates: edge.map((lat, i) => [i - 180, hemisphere * (lat - offset)]) })

  return {
    eyes: line(8),
    camera: line(13),
    eyesAt: lon => edge[Math.round(lon) + 180] - 8,
    cameraAt: lon => edge[Math.round(lon) + 180] - 13,
  }
}



// ANSWER

function judge(placeLat, lineLat, alt, cloud) {
  const km = (Math.abs(placeLat) - lineLat) * 111
  const level = km > 300 ? 2 : km >= -300 ? 1 : 0

  if (level === 0) return { level, reason: 'far', km: Math.round(-km / 50) * 50 }
  if (alt > -12) return { level: 0, reason: 'light' }
  if (cloud !== null && cloud > 75) return { level: 0, reason: 'clouds' }
  if (cloud !== null && cloud >= 40 && level === 2) return { level: 1, reason: 'gaps' }
  return { level, reason: null }
}

function detail(kind, result, hemisphere, cloud) {
  const facing = hemisphere > 0 ? 'north' : 'south'
  const toward = hemisphere > 0 ? 'south' : 'north'

  if (result.reason === 'far') return `The aurora would need to reach about ${result.km.toLocaleString()} km farther ${toward}.`
  if (result.reason === 'light') return 'It isn’t dark enough here yet.'
  if (result.reason === 'clouds') return `Clouds are likely in the way (${cloud}% cover).`
  if (result.reason === 'gaps') return `Look ${facing} through gaps in the clouds.`
  if (kind === 'eyes') return result.level === 2 ? `Look ${facing}. It could reach high into the sky!` : `Low in the ${facing}ern sky, away from city lights.`
  return result.level === 2 ? `Your phone should catch it easily, facing ${facing}.` : `Try a 3–5 second photo facing ${facing}, held very still.`
}

function cloudAt(series, date) {
  if (!series) return null
  const times = series.hourly.time
  const target = date.getTime()
  let best = 0

  times.forEach((time, i) => {
    if (Math.abs(new Date(`${time}:00Z`) - target) < Math.abs(new Date(`${times[best]}:00Z`) - target)) best = i
  })

  return series.hourly.cloud_cover[best] ?? null
}



// DATA

async function getJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} from ${url}`)
  return response.json()
}

function weatherUrl(spots) {
  const lats = spots.map(spot => spot.lat.toFixed(2)).join(',')
  const lons = spots.map(spot => spot.lon.toFixed(2)).join(',')
  return `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&hourly=cloud_cover&forecast_days=4&timezone=GMT`
}

function useAuroraData(place) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const spots = [{ lat: place.latitude, lon: place.longitude }, ...TOWNS]

    Promise.all([
      getJson(`${NOAA}/json/ovation_aurora_latest.json`),
      getJson(`${NOAA}/products/noaa-planetary-k-index-forecast.json`),
      getJson(`${NOAA}/json/planetary_k_index_1m.json`),
      getJson(LAND),
      getJson(`${NOAA}/products/summary/solar-wind-speed.json`).catch(() => null),
      getJson(`${NOAA}/products/summary/solar-wind-mag-field.json`).catch(() => null),
      getJson(weatherUrl(spots)).catch(() => null),
    ]).then(([ovation, kpForecast, kpMinutes, world, speed, field, weather]) => {
      const realGrid = toGrid(ovation)
      const now = new Date()
      const kpRows = kpForecast.map((row, i) => ({ start: new Date(`${row.time_tag}Z`), kp: STORM ? SAMPLE_KP[Math.max(0, i - kpForecast.length + SAMPLE_KP.length)] ?? row.kp : row.kp, scale: STORM ? null : row.noaa_scale }))

      setData({
        now,
        grid: STORM ? strongGrid(realGrid) : realGrid,
        forecastTime: new Date(ovation['Forecast Time']),
        kpNow: STORM ? 7.33 : (kpRows.find(row => row.start <= now && now - row.start < 3 * HOUR)?.kp ?? kpMinutes.at(-1).estimated_kp),
        kpRows,
        land: topojson.feature(world, world.objects.land),
        speed: speed?.[0]?.proton_speed ?? null,
        bz: field?.[0]?.bz_gsm ?? null,
        weather: weather ? [weather].flat() : null,
      })
    }).catch(problem => setError(problem.message))
  }, [place.latitude, place.longitude])

  return { data, error }
}

function makeBlocks(data, place) {
  const blocks = [{ id: 'now', mid: data.now, kp: data.kpNow, isNow: true }]

  data.kpRows.filter(row => row.start > data.now).forEach(row => {
    const mid = new Date(row.start.getTime() + 1.5 * HOUR)
    if (sunAltitude(mid, place.latitude, place.longitude) < -12) blocks.push({ id: row.start.toISOString(), start: row.start, mid, kp: row.kp, scale: row.scale })
  })

  const tonight = nightKey(data.now, place.timeZone)

  return blocks.map(block => {
    const key = nightKey(block.mid, place.timeZone)
    return { ...block, night: key === tonight ? 'Tonight' : `${dayWord(new Date(`${key}T12:00:00Z`), 'UTC')} night`, time: block.isNow ? 'Now' : hourWord(block.start, place.timeZone) }
  })
}



// GLOBE

function Globe({ grid, place, hemisphere, isEstimate, mid, land, advanced, updated }) {
  const home = useMemo(() => [-place.longitude, -hemisphere * TILT], [place.longitude, hemisphere])
  const [rotate, setRotate] = useState(home)
  const [readout, setReadout] = useState('Tap or click anywhere on the globe to read the aurora’s strength there.')
  const drag = useRef(null)
  const svg = useRef(null)

  useEffect(() => setRotate(home), [home])

  const shapes = useMemo(() => auroraShapes(grid), [grid])
  const lines = useMemo(() => viewLines(grid, hemisphere), [grid, hemisphere])
  const night = useMemo(() => nightCircle(mid), [mid])

  const projection = d3.geoOrthographic().rotate(rotate).fitExtent([[24, 24], [SIZE - 24, SIZE - 24]], { type: 'Sphere' })
  const path = d3.geoPath(projection)
  const center = [-rotate[0], -rotate[1]]
  const facing = point => d3.geoDistance(point, center) < Math.PI / 2
  const here = projection([place.longitude, place.latitude])
  const top = strongest(grid, hemisphere)
  const eyesLat = lines.eyesAt(place.longitude)
  const gap = Math.round((eyesLat - Math.abs(place.latitude)) * 111 / 50) * 50
  const description = `${isEstimate ? 'Estimated aurora' : 'The aurora'}: strongest ${nearestArea(top.lon, top.lat)} (${strengthWord(top.value).toLowerCase()}). ${gap > 0 ? `The line where eyes might see it is about ${gap.toLocaleString()} km from ${place.name}.` : `${place.name} is inside the line where eyes might see it.`}`
  const turned = Math.abs(rotate[0] - home[0]) > 1 || Math.abs(rotate[1] - home[1]) > 1

  function read(point) {
    if (!point || !facing(point)) return
    const value = valueAt(grid, point[0], point[1])
    const where = nearestArea(point[0], point[1])
    setReadout(`${where[0].toUpperCase()}${where.slice(1)}: ${strengthWord(value)}${advanced ? ` (${Math.round(value)} out of 100)` : ''}${isEstimate ? ', estimated' : ''}.`)
  }

  function svgPoint(event) {
    const box = svg.current.getBoundingClientRect()
    return [(event.clientX - box.left) * SIZE / box.width, (event.clientY - box.top) * SIZE / box.height]
  }

  function pointerDown(event) {
    drag.current = { x: event.clientX, y: event.clientY, rotate, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function pointerMove(event) {
    if (!drag.current) return
    const dx = event.clientX - drag.current.x
    const dy = event.clientY - drag.current.y
    if (Math.hypot(dx, dy) > 4) drag.current.moved = true
    if (drag.current.moved) setRotate([drag.current.rotate[0] + dx * 0.4, Math.max(-90, Math.min(90, drag.current.rotate[1] - dy * 0.4))])
  }

  function pointerUp(event) {
    if (drag.current && !drag.current.moved) {
      const [x, y] = svgPoint(event)
      if (Math.hypot(x - SIZE / 2, y - SIZE / 2) <= projection.scale()) read(projection.invert([x, y]))
    }
    drag.current = null
  }

  function keyDown(event) {
    const moves = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }
    if (moves[event.key]) setRotate(current => [current[0] + moves[event.key][0], Math.max(-90, Math.min(90, current[1] + moves[event.key][1]))])
    else if (event.key === 'Enter' || event.key === ' ') read(center)
    else return
    event.preventDefault()
  }

  return (
    <div className="globe-box">
      <div className="globe-turn" tabIndex="0" role="group" aria-label="Aurora globe. Arrow keys turn it. Enter reads the middle." onKeyDown={keyDown}>
        <svg ref={svg} className="globe" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={description} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { drag.current = null }}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={projection.scale() + 12} fill="var(--raised)" />
          <path d={path({ type: 'Sphere' })} fill="var(--globe-ocean)" />
          <path d={path(land)} fill="var(--globe-land)" />
          <path d={path(night)} fill="var(--zenith)" opacity="0.5" />
          <g opacity={isEstimate ? 0.75 : 1}>
            {shapes.map((shape, i) => <path key={i} d={path(shape)} fill={`var(--aurora-${i + 1})`} opacity={STEP_OPACITY[i]} />)}
          </g>
          <path d={path(lines.camera)} fill="none" stroke="var(--meteor-rose)" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
          <path d={path(lines.eyes)} fill="none" stroke="var(--frost)" strokeWidth="2.5" strokeLinecap="round" />
          {TOWNS.filter(town => facing([town.lon, town.lat])).map((town, i, shown) => {
            const [x, y] = projection([town.lon, town.lat])
            const crowded = shown.slice(0, i).some(other => d3.geoDistance([other.lon, other.lat], [town.lon, town.lat]) * 6371 < 400)
            return (
              <g key={town.name}>
                <circle cx={x} cy={y} r="3" fill="var(--frost)" />
                {!crowded && <text className="globe-town" x={x + 7} y={y + 4}>{town.name}</text>}
              </g>
            )
          })}
          {facing([place.longitude, place.latitude]) && (
            <g>
              <circle cx={here[0]} cy={here[1]} r="9" fill="var(--zenith)" />
              <circle cx={here[0]} cy={here[1]} r="6" fill="var(--beak)" />
              <text className="globe-town" x={here[0] + 12} y={here[1] + 5}>You</text>
            </g>
          )}
        </svg>
        {isEstimate && <span className="globe-chip">Estimate</span>}
      </div>

      <p className="globe-readout" aria-live="polite">{readout}</p>
      {turned && <button type="button" className="soft-button globe-home" onClick={() => setRotate(home)}>Turn back to me</button>}

      <div className="steps" aria-hidden="true">
        {STEP_NAMES.map((name, i) => (
          <div key={name}>
            <span style={{ background: `var(--aurora-${i + 1})`, opacity: STEP_OPACITY[i] }} />
            <small>{name}</small>
          </div>
        ))}
      </div>

      <ul className="globe-key">
        <li><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="0" y1="5" x2="30" y2="5" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" /></svg>Eyes might see it on this side of the line</li>
        <li><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="2" y1="5" x2="28" y2="5" stroke="var(--meteor-rose)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" /></svg>A phone camera might catch a red glow on this side</li>
      </ul>

      <p className="globe-note">{isEstimate ? 'This ring is Starling’s estimate from NOAA’s storm forecast.' : `NOAA’s forecast for ${updated}.`} The two lines are Starling’s estimates.</p>
    </div>
  )
}



// TIME STRIP

function StripBlock({ block, chosen, choose, advanced }) {
  return (
    <button type="button" data-id={block.id} className={block.kp >= 5 ? 'storm' : ''} aria-pressed={block.id === chosen} tabIndex={block.id === chosen ? 0 : -1} aria-label={`${block.isNow ? 'Now' : `${block.night}, ${block.time}`}: ${kpWord(block.kp)}${advanced ? `, Kp ${block.kp.toFixed(1)}` : ''}`} onClick={() => choose(block.id)}>
      <span className="when">{block.time}</span>
      <span className="kp-bar"><i style={{ height: `${Math.max(8, block.kp / 9 * 100)}%` }} /></span>
      <span className="word">{kpWord(block.kp)}</span>
      {advanced && <span className="number">Kp {block.kp.toFixed(1)}</span>}
    </button>
  )
}

function TimeStrip({ blocks, chosen, choose, advanced }) {
  const nights = d3.groups(blocks.filter(block => !block.isNow), block => block.night)
  const strip = useRef(null)
  const shared = { chosen, choose, advanced }

  function keyDown(event) {
    const index = blocks.findIndex(block => block.id === chosen)
    const next = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : null
    if (next === null || !blocks[next]) return
    event.preventDefault()
    choose(blocks[next].id)
    strip.current.querySelector(`[data-id="${blocks[next].id}"]`)?.focus()
  }

  return (
    <div className="strip" ref={strip} onKeyDown={keyDown}>
      <div className="strip-group">
        <span className="strip-label">Live</span>
        <div><StripBlock block={blocks[0]} {...shared} /></div>
      </div>
      {nights.map(([night, items]) => (
        <div className="strip-group" key={night}>
          <span className="strip-label">{night}</span>
          <div>{items.map(block => <StripBlock key={block.id} block={block} {...shared} />)}</div>
        </div>
      ))}
    </div>
  )
}



// PAGE

function AuroraPage({ data }) {
  const { place, isSample } = usePlace()
  const settings = useSettings()
  const advanced = FORCE_ADVANCED || settings.mode === 'advanced'
  const hemisphere = place.latitude >= 0 ? 1 : -1
  const blocks = useMemo(() => makeBlocks(data, place), [data, place])
  const [chosen, setChosen] = useState(() => (sunAltitude(data.now, place.latitude, place.longitude) < -12 ? 'now' : blocks[1]?.id ?? 'now'))
  const block = blocks.find(item => item.id === chosen) ?? blocks[0]
  const grid = useMemo(() => (block.isNow ? data.grid : estimateGrid(data.grid, block.kp - data.kpNow, (block.mid - data.forecastTime) / HOUR)), [block, data])
  const lines = useMemo(() => viewLines(grid, hemisphere), [grid, hemisphere])
  const cloud = STORM ? 10 : cloudAt(data.weather?.[0], block.mid)
  const alt = sunAltitude(block.mid, place.latitude, place.longitude)
  const eyes = judge(place.latitude, lines.eyesAt(place.longitude), alt, cloud)
  const camera = judge(place.latitude, lines.cameraAt(place.longitude), alt, cloud)
  const overhead = valueAt(grid, place.longitude, place.latitude)
  const span = useMemo(() => darkSpan(place, data.now), [place, data])
  const moon = useMemo(() => moonWords(place, span), [place, span])
  const updated = hourWord(data.forecastTime, place.timeZone)
  const heading = block.isNow ? `Right now from ${place.name}` : `${block.night} at ${block.time} from ${place.name}`

  const bets = TOWNS.filter(town => Math.sign(town.lat) === hemisphere).map((town, i) => {
    const dark = sunAltitude(block.mid, town.lat, town.lon) < -12
    const strength = d3.max(d3.range(-2, 3).flatMap(dy => d3.range(-4, 5).map(dx => valueAt(grid, town.lon + dx, town.lat + dy))))
    const sky = cloudAt(data.weather?.[TOWNS.indexOf(town) + 1], block.mid)
    return { ...town, dark, strength, sky, score: dark ? strength * (1 - (sky ?? 50) / 100) : -1 }
  }).filter(town => town.dark).sort((a, b) => b.score - a.score).slice(0, 4)

  const storm = data.kpRows.filter(row => row.start > data.now && row.scale).sort((a, b) => b.scale.localeCompare(a.scale))[0]
  const stormNames = { G1: 'minor', G2: 'moderate', G3: 'strong', G4: 'severe', G5: 'extreme' }

  return (
    <main className="aurora-page">
      <div className="inner">
        <h1>Aurora</h1>
        <p className="aurora-line">Could you catch an aurora tonight?{STORM && <span className="aurora-sample">Sample storm, not real data</span>}</p>



        {/* ANSWER */}

        <section className="card answer" aria-labelledby="answer-title">
          <h2 id="answer-title">{heading}{isSample && <span className="aurora-sample">sample place</span>}</h2>
          <dl className="answer-rows">
            <div>
              <dt>With your eyes</dt>
              <dd><strong className={`level-${eyes.level}`}>{LEVELS[eyes.level]}</strong><span>{detail('eyes', eyes, hemisphere, cloud)}</span></dd>
            </div>
            <div>
              <dt>With a phone camera</dt>
              <dd><strong className={`level-${camera.level}`}>{LEVELS[camera.level]}</strong><span>{detail('camera', camera, hemisphere, cloud)}</span></dd>
            </div>
          </dl>
          {block.isNow && overhead >= 3 && <p className="answer-noaa">NOAA: about {Math.round(overhead)}% chance of aurora overhead right now.</p>}

          <h3 className="strip-title">Pick a time</h3>
          <TimeStrip blocks={blocks} chosen={block.id} choose={setChosen} advanced={advanced} />
        </section>



        {/* GLOBE AND SIDE */}

        <div className="aurora-main">
          <section className="card globe-card" aria-labelledby="globe-title">
            <h2 id="globe-title">Where the aurora is {block.isNow ? 'right now' : `${block.night.toLowerCase()} at ${block.time}`}</h2>
            <Globe grid={grid} place={place} hemisphere={hemisphere} isEstimate={!block.isNow} mid={block.mid} land={data.land} advanced={advanced} updated={updated} />
          </section>

          <div className="aurora-side">
            <section className="card" aria-labelledby="bets-title">
              <h2 id="bets-title">Best bets {block.isNow ? 'right now' : `at ${block.time}`}</h2>
              {bets.length === 0 && <p className="quiet">It’s daytime at all the aurora towns {block.isNow ? 'right now' : 'then'}.</p>}
              {bets.length > 0 && bets.every(town => town.strength < 3) && <p className="quiet">The aurora is quiet near all of them {block.isNow ? 'right now' : 'then'}.</p>}
              <ol className="bets">
                {bets.map(town => (
                  <li key={town.name}>
                    <div><strong>{town.name}</strong><small>{town.country}</small></div>
                    <div className="bet-words"><strong>{strengthWord(town.strength)}</strong><small>{cloudWord(town.sky)}</small></div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="card" aria-labelledby="place-title">
              <h2 id="place-title">Tonight in {place.name}</h2>
              <ul className="facts">
                <li><strong>Dark enough</strong><span>{span.begin ? `${hourWord(span.begin, place.timeZone)} to ${span.end ? hourWord(span.end, place.timeZone) : 'morning'}` : 'Not tonight'}</span></li>
                <li><strong>Clouds {block.isNow ? 'now' : `at ${block.time}`}</strong><span>{cloudWord(cloud)}{cloud !== null && ` (${cloud}%)`}</span></li>
                {moon && <li><strong>Moon</strong><span>{moon.name}, {moon.lit}% lit{moon.rise && `. Rises ${hourWord(moon.rise, place.timeZone)}`}{moon.set && `, sets ${hourWord(moon.set, place.timeZone)}`}</span></li>}
              </ul>
              {moon?.bright && <p className="quiet">A bright Moon washes out faint aurora, so look when it’s low or down.</p>}
            </section>
          </div>
        </div>



        {/* MORE */}

        <div className="aurora-more">
          <section className="card" aria-labelledby="driving-title">
            <h2 id="driving-title">What’s driving it</h2>
            <p className="lead">{STORM ? 'Sample: a strong storm is underway, and NOAA expects it to ease over the next two nights.' : storm ? `NOAA expects a ${stormNames[storm.scale]} storm (${storm.scale}) around ${hourWord(storm.start, place.timeZone)} ${dayWord(storm.start, place.timeZone)}.` : 'No storms expected in the next 3 days. The Sun’s been fairly calm.'}</p>
            <p>Big flares on the Sun often come with a cloud of solar material, called a CME. When one reaches Earth 1–3 days later, it can spark auroras. The flare itself isn’t the cause.</p>
            {advanced && (
              <ul className="facts">
                <li><strong>Kp right now</strong><span>{data.kpNow.toFixed(2)}</span></li>
                {data.speed !== null && <li><strong>Solar wind</strong><span>{data.speed} km/s</span></li>}
                {data.bz !== null && <li><strong>Bz</strong><span>{data.bz} nT{data.bz < 0 ? ' (south, helps auroras)' : ' (north)'}</span></li>}
              </ul>
            )}
          </section>

          <section className="card" aria-labelledby="look-title">
            <h2 id="look-title">How to look</h2>
            <ul className="tips">
              <li>Get away from city lights and face {hemisphere > 0 ? 'north' : 'south'}.</li>
              <li>Look low on the horizon first. Faint aurora starts as a gray-green glow.</li>
              <li>The best hours are usually 10pm to 2am.</li>
              <li>Give your eyes 20 minutes to get used to the dark.</li>
              <li>For the red glow, use your phone’s night mode, or a 3–5 second photo resting on something steady.</li>
            </ul>
          </section>
        </div>

        <p className="aurora-credit">Aurora forecast: NOAA SWPC. Coastlines: Natural Earth. Clouds: Open-Meteo. Future rings, the eyes and camera lines and the answers are Starling’s own estimates, not NOAA’s.</p>
      </div>
    </main>
  )
}

function Waiting({ error }) {
  return (
    <main className="aurora-page">
      <div className="inner">
        <h1>Aurora</h1>
        <p className="aurora-line">{error ? 'Couldn’t reach NOAA right now. Try again in a few minutes.' : 'Asking NOAA where the aurora is…'}</p>
      </div>
    </main>
  )
}

function Live() {
  const { place } = usePlace()
  const { data, error } = useAuroraData(place)
  return data ? <AuroraPage data={data} /> : <Waiting error={error} />
}

function Page() {
  return (
    <MemoryRouter initialEntries={['/tools/aurora']}>
      <PlaceProvider>
        <SettingsProvider>
          <Header />
          <Live />
          <Footer />
        </SettingsProvider>
      </PlaceProvider>
    </MemoryRouter>
  )
}



// TILE SCENES

function SceneRibbons() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="34" cy="28" r="1.6" fill="var(--frost)" />
      <circle cx="292" cy="24" r="1.8" fill="var(--frost)" />
      <circle cx="250" cy="52" r="1.2" fill="var(--frost)" />
      <path d="M-10 92 C40 60 90 104 140 76 C190 48 240 96 330 62 L330 22 C250 52 200 12 140 38 C90 60 40 24 -10 52 Z" fill="var(--lilac)" opacity="0.45" />
      <path d="M-10 118 C50 84 100 126 160 96 C220 66 260 112 330 84 L330 40 C260 70 220 28 160 54 C100 82 50 44 -10 72 Z" fill="var(--teal)" opacity="0.6" />
      <path d="M-10 118 C50 84 100 126 160 96 C220 66 260 112 330 84" fill="none" stroke="var(--star-teal)" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 150c46-24 98-30 150-18s104 6 170-16v84H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow)" />
    </svg>
  )
}

function SceneGlobe() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="40" cy="34" r="1.6" fill="var(--frost)" />
      <circle cx="282" cy="30" r="1.8" fill="var(--frost)" />
      <circle cx="262" cy="80" r="1.2" fill="var(--frost)" />
      <circle cx="160" cy="112" r="74" fill="var(--high)" />
      <circle cx="160" cy="112" r="66" fill="var(--globe-ocean)" />
      <path d="M112 84c14-18 40-22 58-12 10 6 26 2 34 12 6 10-4 22-18 22-16 0-22 14-38 12-18-2-44-18-36-34z" fill="var(--wing)" />
      <path d="M118 150c10-8 30-10 44-4 8 4 4 14-8 16-14 2-34 0-36-12z" fill="var(--wing)" />
      <ellipse cx="160" cy="86" rx="48" ry="22" fill="none" stroke="var(--aurora-2)" strokeWidth="16" />
      <ellipse cx="160" cy="86" rx="48" ry="22" fill="none" stroke="var(--aurora-3)" strokeWidth="9" />
      <ellipse cx="160" cy="86" rx="48" ry="22" fill="none" stroke="var(--aurora-5)" strokeWidth="3" strokeDasharray="40 30 70 160" />
      <circle cx="146" cy="140" r="5" fill="var(--beak)" stroke="var(--zenith)" strokeWidth="2" />
      <path d="M0 174c60-14 120-14 180-4s100 6 140-6v36H0z" fill="var(--snow)" />
    </svg>
  )
}



// SHEET

function Sheet() {
  return (
    <main className="sheet">
      <h1>Aurora</h1>
      <p>Mockup for the Aurora tool (<code>/tools/aurora</code>), round 1, built from the approved plan with look F. Both pages use the real Starling header and footer, and your saved place (Kansas City until you pick one). Nothing here is installed in the site.</p>

      <h2>A. Tonight’s real aurora</h2>
      <small>Live from NOAA and Open-Meteo right now. Drag the globe, tap it to read a spot, and pick times in the strip. On a quiet night most answers say Unlikely, which is honest.</small>
      <p><a href="?v=live">Open the live page</a> · <a href="?v=live&amp;mode=advanced">Live in Advanced mode</a></p>

      <h2>B. A strong storm (sample)</h2>
      <small>Today’s real ring made brighter and pushed south, with made-up Kp values from 7 to 8. Shows Possible and Likely answers, storm words in the strip, and busy best bets.</small>
      <p><a href="?v=storm">Open the storm sample</a> · <a href="?v=storm&amp;mode=advanced">Storm in Advanced mode</a></p>

      <h2>On a phone</h2>
      <small>The storm sample at phone width. Scroll inside the frame. The time strip scrolls sideways.</small>
      <iframe className="sheet-phone" src="?v=storm" title="Aurora page at phone width" />

      <h2>Tile picture for the Tools page</h2>
      <small>Two flat scenes on the same raised block, hills and snow as the Printable charts tile, so they stand out from the page instead of blending in. Pick one, or mix.</small>
      <div className="sheet-tiles">
        <div className="sheet-tile">
          <SceneRibbons />
          <div><strong>Aurora</strong><span>Could you catch an aurora tonight?</span><em>1. The approved ribbons over the hills</em></div>
        </div>
        <div className="sheet-tile">
          <SceneGlobe />
          <div><strong>Aurora</strong><span>Could you catch an aurora tonight?</span><em>2. A little globe with its ring</em></div>
        </div>
      </div>

      <h2>Earlier globe rounds</h2>
      <small>Where look F was picked.</small>
      <p><a href="./tool-aurora-globes.html">Open the globe sketches</a></p>
    </main>
  )
}



// START

createRoot(document.getElementById('root')).render(variant ? <Page /> : <Sheet />)
