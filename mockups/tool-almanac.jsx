import { createRoot } from 'react-dom/client'
import { useMemo, useState } from 'react'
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
import { MoonIcon, PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import { SAMPLE_PLACE } from '../src/place/placeStorage.js'
import { buildNight, localNoon, localParts, observerFor } from '../src/sky/night.js'
import { darkSpan } from '../src/sky/darkness.js'
import { hoursWords, moonlessWindows } from '../src/sky/darkPanel.js'
import { moonAt, phaseName } from '../src/sky/moonFacts.js'
import { shortCompass, where } from '../src/sky/words.js'



// SETTINGS

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const PLACE = SAMPLE_PLACE
const TZ = PLACE.timeZone
const OBSERVER = observerFor(PLACE)
const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
const BODIES = ['Sun', 'Moon', ...PLANETS]
const params = new URLSearchParams(location.search)
const variant = params.get('v')

const BANDS = [
  { id: 'day', name: 'Day', color: 'var(--sky-day)' },
  { id: 'civil', name: 'Civil twilight', color: 'var(--sky-civil)' },
  { id: 'nautical', name: 'Nautical twilight', color: 'var(--sky-nautical)' },
  { id: 'astro', name: 'Astronomical twilight', color: 'var(--sky-astro)' },
  { id: 'night', name: 'Night', color: 'var(--sky-night)' },
]

const BAND_COLOR = Object.fromEntries(BANDS.map(band => [band.id, band.color]))

const LANE_COLOR = {
  Moon: 'var(--moon)',
  Mercury: 'var(--mercury)',
  Venus: 'var(--venus)',
  Mars: 'var(--mars)',
  Jupiter: 'var(--jupiter)',
  Saturn: 'var(--saturn)',
  Uranus: 'var(--uranus)',
  Neptune: 'var(--neptune)',
}



// DATES

function pad(n) {
  return String(n).padStart(2, '0')
}

function keyOf(d) {
  return `${d.year}-${pad(d.month)}-${pad(d.day)}`
}

function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number)

  return { year, month, day }
}

function addDays(d, n) {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + n))

  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() }
}

function addMonths(d, n) {
  const t = new Date(Date.UTC(d.year, d.month - 1 + n, 1))

  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: 1 }
}

function daysIn(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function localMidnight(d) {
  const target = Date.UTC(d.year, d.month - 1, d.day)
  let guess = target

  for (let i = 0; i < 3; i++) {
    const shown = localParts(new Date(guess), TZ)

    guess -= Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute) - target
  }

  return new Date(guess)
}

function bounds(d) {
  return { start: localMidnight(d), end: localMidnight(addDays(d, 1)) }
}

function fmt(date, options) {
  return new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...options }).format(date)
}

function noonOf(d) {
  return localNoon(d.year, d.month, d.day, TZ)
}

function todayKey() {
  const now = localParts(new Date(), TZ)

  return keyOf(now)
}

function zoneName(date) {
  return fmt(date, { timeZoneName: 'long' }).split(', ').at(-1)
}

function minutesOf(date) {
  const parts = localParts(date, TZ)

  return parts.hour * 60 + parts.minute
}



// CALCULATIONS

function within(found, start, end) {
  const date = found?.date ?? null

  return date && date >= start && date < end ? date : null
}

function sky(body, date) {
  const equator = Astronomy.Equator(body, date, OBSERVER, true, true)
  const horizon = Astronomy.Horizon(date, OBSERVER, equator.ra, equator.dec, 'normal')

  return { alt: horizon.altitude, az: horizon.azimuth, ra: equator.ra, dec: equator.dec }
}

const cache = new Map()

function remember(key, make) {
  if (!cache.has(key)) cache.set(key, make())

  return cache.get(key)
}

function bodyDay(body, d) {
  return remember(`${body} ${keyOf(d)}`, () => {
    const { start, end } = bounds(d)
    const rise = within(Astronomy.SearchRiseSet(body, OBSERVER, 1, start, 1.1), start, end)
    const set = within(Astronomy.SearchRiseSet(body, OBSERVER, -1, start, 1.1), start, end)
    const transit = Astronomy.SearchHourAngle(body, OBSERVER, 0, start, 1)
    const top = transit.time.date < end ? { time: transit.time.date, alt: transit.hor.altitude, az: transit.hor.azimuth } : null

    return {
      rise,
      set,
      top,
      riseAz: rise ? sky(body, rise).az : null,
      setAz: set ? sky(body, set).az : null,
      upAtStart: sky(body, start).alt > 0,
    }
  })
}

function sunDay(d) {
  return remember(`sun ${keyOf(d)}`, () => {
    const { start, end } = bounds(d)
    const at = (direction, altitude) => within(Astronomy.SearchAltitude('Sun', OBSERVER, direction, start, 1.1, altitude), start, end)
    const base = bodyDay('Sun', d)

    return {
      ...base,
      astroDawn: at(1, -18),
      nauticalDawn: at(1, -12),
      civilDawn: at(1, -6),
      blueDawn: at(1, -4),
      goldenEnds: at(1, 6),
      goldenBegins: at(-1, 6),
      blueDusk: at(-1, -4),
      civilDusk: at(-1, -6),
      nauticalDusk: at(-1, -12),
      astroDusk: at(-1, -18),
      length: base.rise && base.set ? base.set - base.rise : null,
    }
  })
}

function nightOf(d) {
  return remember(`night ${keyOf(d)}`, () => {
    const night = buildNight(PLACE, 0, noonOf(d))
    const dark = darkSpan(night)
    const moonless = moonlessWindows(night)

    return { night, dark, moonless, moonlessTotal: moonless.reduce((sum, w) => sum + (w.to - w.from), 0) }
  })
}

function sunBands(d) {
  const { start, end } = bounds(d)
  const runs = []

  for (let t = start.getTime(); t < end.getTime(); t += 5 * MINUTE) {
    const alt = sky('Sun', new Date(t)).alt
    const id = alt > -0.833 ? 'day' : alt > -6 ? 'civil' : alt > -12 ? 'nautical' : alt > -18 ? 'astro' : 'night'
    const last = runs.at(-1)

    if (last && last.id === id) last.to = t + 5 * MINUTE
    else runs.push({ id, from: t, to: t + 5 * MINUTE })
  }

  return runs
}

function upRuns(body, d) {
  const { start, end } = bounds(d)
  const runs = []

  for (let t = start.getTime(); t < end.getTime(); t += 10 * MINUTE) {
    const up = sky(body, new Date(t)).alt > 0
    const last = runs.at(-1)

    if (!up) continue
    if (last && last.to === t) last.to = t + 10 * MINUTE
    else runs.push({ from: t, to: t + 10 * MINUTE })
  }

  return runs
}

function planetFacts(body, date) {
  const elongation = Astronomy.Elongation(body, date)
  const where = sky(body, date)
  const mag = Astronomy.Illumination(body, date).mag
  const constellation = Astronomy.Constellation(where.ra, where.dec).name
  let note = elongation.visibility === 'evening' ? 'Evening sky' : 'Morning sky'

  if (elongation.elongation < 12) note = 'Too close to the Sun'
  else if (elongation.elongation > 140) note = 'Up most of the night'

  return { note, mag, constellation, elongation: elongation.elongation }
}

function brightness(mag) {
  if (mag < -2) return 'Dazzling'
  if (mag < 0) return 'Very bright'
  if (mag < 2) return 'Bright'
  if (mag < 6) return 'Faint'

  return 'Telescope only'
}

const GEAR = { Uranus: 'Use binoculars', Neptune: 'Use a telescope' }



// WORDS

function time(date) {
  if (!date) return null

  const nearest = new Date(Math.round(date / MINUTE) * MINUTE)

  return fmt(nearest, { hour: 'numeric', minute: '2-digit' }).replace(' PM', 'pm').replace(' AM', 'am')
}

function span(from, to) {
  return `${time(from)}–${time(to)}`
}

function lengthWords(ms, details) {
  const seconds = Math.round(ms / 1000)
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  return details ? `${h}h ${pad(m)}m ${pad(s)}s` : `${h} hr ${Math.round((seconds % 3600) / 60)} min`
}

function changeWords(ms, details) {
  const seconds = Math.round(Math.abs(ms) / 1000)
  const word = ms < 0 ? 'shorter' : 'longer'

  if (details) return `${Math.floor(seconds / 60)} min ${seconds % 60} s ${word}`
  if (seconds < 30) return 'About the same'

  return `${Math.round(seconds / 60)} min ${word}`
}

function flipNote(info) {
  if (!info.rise || !info.set || info.set > info.rise) return null

  return localParts(info.rise, TZ).hour >= 15 ? 'Sets first, rises again tonight' : 'Sets first, rises again later'
}

function missing(kind, body) {
  const name = body === 'Sun' ? 'sun' : body === 'Moon' ? 'moon' : null

  if (name) return `No ${name}${kind} today`

  return kind === 'rise' ? 'Doesn’t rise today' : 'Doesn’t set today'
}



// ICONS

function SunGlyph() {
  return (
    <g>
      <circle r="6.5" fill="var(--beak)" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
        <line key={a} x1="0" y1="-9" x2="0" y2="-11.5" stroke="var(--beak)" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a})`} />
      ))}
    </g>
  )
}

function BodyIcon({ body, angle }) {
  return (
    <svg className="body-icon" viewBox="-13 -13 26 26" aria-hidden="true">
      {body === 'Sun' ? <SunGlyph /> : body === 'Moon' ? <MoonIcon angle={angle} /> : <PlanetIcon name={body} />}
    </svg>
  )
}



// DAY STRIP

const TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24]
const TICK_NAMES = { 0: '12am', 3: '3am', 6: '6am', 9: '9am', 12: 'noon', 15: '3pm', 18: '6pm', 21: '9pm', 24: '12am' }

function DayStrip({ d, angle, isToday }) {
  const { start, end } = bounds(d)
  const total = end - start
  const pct = t => `${((t - start) / total) * 100}%`
  const width = (from, to) => `${((to - from) / total) * 100}%`
  const bands = useMemo(() => sunBands(d), [d])
  const lanes = useMemo(() => BODIES.slice(1).map(body => ({ body, runs: upRuns(body, d) })), [d])
  const now = Date.now()

  return (
    <div className="strip" aria-hidden="true">
      <div className="strip-backdrop">
        {bands.map(run => <span key={run.from} style={{ left: pct(run.from), width: width(run.from, run.to), background: BAND_COLOR[run.id] }} />)}
        {isToday && <i className="strip-now" style={{ left: pct(now) }} />}
      </div>

      <div className="strip-label">
        <BodyIcon body="Sun" />
        Sun
      </div>
      <div className="strip-sun">
        {bands.map(run => <span key={run.from} style={{ left: pct(run.from), width: width(run.from, run.to), background: BAND_COLOR[run.id] }} />)}
      </div>

      {lanes.map(({ body, runs }) => (
        <div className="strip-row" key={body}>
          <div className="strip-label">
            <BodyIcon body={body} angle={angle} />
            {body}
          </div>
          <div className="strip-lane">
            {runs.map(run => <span key={run.from} style={{ left: pct(run.from), width: width(run.from, run.to), background: LANE_COLOR[body] }} />)}
          </div>
        </div>
      ))}

      <div className="strip-ticks">
        {TICKS.map(h => <span key={h} className={h % 12 ? 'minor' : ''} style={{ left: `${(h / 24) * 100}%` }}>{TICK_NAMES[h]}</span>)}
      </div>
    </div>
  )
}

function BandKey() {
  return (
    <ul className="band-key">
      {BANDS.map(band => (
        <li key={band.id}>
          <i style={{ background: band.color }} />
          {band.name}
        </li>
      ))}
    </ul>
  )
}



// DAY VIEW

function TimeCell({ label, date, az, missingText, details }) {
  if (!date) return <td className="none" data-label={label}>{missingText}</td>

  return (
    <td data-label={label}>
      <strong>{time(date)}</strong>
      <small>{details ? `${Math.round(az)}°` : shortCompass(az)}</small>
    </td>
  )
}

function TopCell({ top, details }) {
  if (!top) return <td className="none" data-label="Highest">Not today</td>

  return (
    <td data-label="Highest">
      <strong>{time(top.time)}</strong>
      <small>{details ? `${top.alt.toFixed(1)}° up` : top.alt < 0 ? 'Below the horizon' : where(top.alt, top.az)}</small>
    </td>
  )
}

function RiseSetTable({ d, details }) {
  const noon = noonOf(d)
  const moon = moonAt(noon)
  const age = (moon.angle / 360) * 29.53

  const rows = BODIES.map(body => {
    const info = body === 'Sun' ? sunDay(d) : bodyDay(body, d)
    let note = null
    let extra = null

    if (body === 'Moon') {
      note = `${phaseName(moon.angle)}, ${Math.round(moon.lit * 100)}% lit`
      extra = [`${Math.round(moon.km).toLocaleString('en-US')} km away`, `${age.toFixed(1)} days old`]
    } else if (body !== 'Sun') {
      const facts = planetFacts(body, noon)

      note = GEAR[body] && facts.note !== 'Too close to the Sun' ? `${facts.note}. ${GEAR[body]}` : facts.note
      extra = [`Magnitude ${facts.mag.toFixed(1).replace('-', '−')}`, `In ${facts.constellation}`, `${Math.round(facts.elongation)}° from the Sun`]
    }

    return { body, info, note, extra, flip: flipNote(info) }
  })

  return (
    <table className="rise-table">
      <caption className="visually-hidden">Rise, highest and set times on {fmt(noon, { month: 'long', day: 'numeric', year: 'numeric' })}</caption>
      <thead>
        <tr>
          <th scope="col"><span className="visually-hidden">Object</span></th>
          <th scope="col">Rises</th>
          <th scope="col">Highest</th>
          <th scope="col">Sets</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ body, info, note, extra, flip }) => (
          <tr key={body}>
            <th scope="row">
              <div className="body-name">
                <span className="mini-well"><BodyIcon body={body} angle={moon.angle} /></span>
                <span>
                  <strong>{body}</strong>
                  {note && <small>{note}</small>}
                  {flip && <small className="flip">{flip}</small>}
                  {details && extra && <small className="extra">{extra.map(fact => <span key={fact}>{fact}</span>)}</small>}
                </span>
              </div>
            </th>
            <TimeCell label="Rises" date={info.rise} az={info.riseAz} missingText={missing('rise', body)} details={details} />
            <TopCell top={info.top} details={details} />
            <TimeCell label="Sets" date={info.set} az={info.setAz} missingText={missing('set', body)} details={details} />
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TwilightCard({ d, details }) {
  const sun = sunDay(d)
  const yesterday = sunDay(addDays(d, -1))
  const top = sun.top

  const rows = [
    { band: 'astro', name: 'Astronomical dawn', gloss: 'The first hint of light', at: sun.astroDawn },
    { band: 'nautical', name: 'Nautical dawn', gloss: 'The horizon shows', at: sun.nauticalDawn },
    { band: 'civil', name: 'Civil dawn', gloss: 'Light enough to see without a flashlight', at: sun.civilDawn },
    { band: 'day', name: 'Sunrise', at: sun.rise },
    { band: 'day', name: 'Solar noon', gloss: top ? (details ? `Sun ${top.alt.toFixed(1)}° up` : `Sun at its highest, ${where(top.alt, top.az).toLowerCase()}`) : null, at: top?.time },
    { band: 'day', name: 'Sunset', at: sun.set },
    { band: 'civil', name: 'Civil dusk', gloss: 'Bright stars and planets come out', at: sun.civilDusk },
    { band: 'nautical', name: 'Nautical dusk', gloss: 'The horizon fades away', at: sun.nauticalDusk },
    { band: 'astro', name: 'Astronomical dusk', gloss: 'Fully dark', at: sun.astroDusk },
  ]

  return (
    <div className="card">
      <div className="card-head"><h2>Sun and twilight</h2></div>

      <dl className="rows">
        {rows.map(row => (
          <div key={row.name}>
            <dt>
              <i className="swatch" style={{ background: BAND_COLOR[row.band] }} />
              <span>
                {row.name}
                {row.gloss && <small>{row.gloss}</small>}
              </span>
            </dt>
            <dd>{row.at ? time(row.at) : 'None today'}</dd>
          </div>
        ))}
      </dl>

      <dl className="rows">
        <div>
          <dt><span>Day length<small>{sun.length && yesterday.length ? `${changeWords(sun.length - yesterday.length, details)} than yesterday` : null}</small></span></dt>
          <dd>{sun.length ? lengthWords(sun.length, details) : '—'}</dd>
        </div>
      </dl>

      <h3>Photo light</h3>
      <dl className="rows">
        <div>
          <dt><span>Golden hour<small>Soft, warm light, about</small></span></dt>
          <dd>{sun.blueDawn && sun.goldenEnds ? span(sun.blueDawn, sun.goldenEnds) : '—'}<br />{sun.goldenBegins && sun.blueDusk ? span(sun.goldenBegins, sun.blueDusk) : '—'}</dd>
        </div>
        <div>
          <dt><span>Blue hour<small>Deep blue sky, about</small></span></dt>
          <dd>{sun.civilDawn && sun.blueDawn ? span(sun.civilDawn, sun.blueDawn) : '—'}<br />{sun.blueDusk && sun.civilDusk ? span(sun.blueDusk, sun.civilDusk) : '—'}</dd>
        </div>
      </dl>
    </div>
  )
}

function NightCard({ d, isSoon }) {
  const { night, dark, moonless, moonlessTotal } = nightOf(d)
  const next = addDays(d, 1)
  const label = `${fmt(noonOf(d), { month: 'short', day: 'numeric' })} → ${fmt(noonOf(next), { day: 'numeric' })}`

  return (
    <div className="card">
      <div className="card-head">
        <h2>The night of {label}</h2>
      </div>

      <dl className="rows">
        <div>
          <dt><span>Night<small>Sunset to sunrise</small></span></dt>
          <dd>{night.sunset && night.sunrise ? hoursWords(night.sunrise - night.sunset) : '—'}</dd>
        </div>
        <div>
          <dt><span>Fully dark<small>Sun more than 18° down</small></span></dt>
          <dd>{dark ? span(dark.from, dark.to) : 'Not tonight'}</dd>
        </div>
        <div>
          <dt><span>Moonless<small>Fully dark with the Moon down</small></span></dt>
          <dd>{moonless.length ? moonless.map(w => <span key={w.from} className="line">{span(w.from, w.to)}</span>) : 'None tonight'}</dd>
        </div>
        <div>
          <dt><span>Best for faint things</span></dt>
          <dd>{moonlessTotal ? hoursWords(moonlessTotal) : 'No moonless time'}</dd>
        </div>
      </dl>

      {isSoon && <a className="card-link" href="#tonight">See the forecast on Tonight</a>}
    </div>
  )
}

function ComingCard({ d }) {
  const { start } = bounds(d)
  const full = Astronomy.SearchMoonPhase(180, start, 40).date
  const fresh = Astronomy.SearchMoonPhase(0, start, 40).date
  const seasons = [d.year, d.year + 1].flatMap(year => {
    const s = Astronomy.Seasons(year)

    return [
      { name: 'Spring equinox', date: s.mar_equinox.date },
      { name: 'Summer solstice', date: s.jun_solstice.date },
      { name: 'Fall equinox', date: s.sep_equinox.date },
      { name: 'Winter solstice', date: s.dec_solstice.date },
    ]
  })
  const season = seasons.find(s => s.date >= start)
  const rows = [
    { name: 'Full Moon', date: full },
    { name: 'New Moon', date: fresh },
    season,
  ].sort((a, b) => a.date - b.date)

  return (
    <div className="card">
      <div className="card-head">
        <h2>Coming up</h2>
        <a className="card-link" href="#calendar">Calendar</a>
      </div>

      <dl className="rows">
        {rows.map(row => (
          <div key={row.name}>
            <dt><span>{row.name}</span></dt>
            <dd>{fmt(row.date, { month: 'short', day: 'numeric' })}, {time(row.date)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function DayView({ d, details }) {
  const isToday = keyOf(d) === todayKey()
  const gap = (noonOf(d) - noonOf(fromKey(todayKey()))) / DAY
  const angle = moonAt(noonOf(d)).angle

  return (
    <>
      <div className="card strip-card">
        <div className="card-head">
          <h2>Who’s up when</h2>
        </div>
        <DayStrip d={d} angle={angle} isToday={isToday} />
        <BandKey />
      </div>

      <div className="day-grid">
        <div className="card">
          <div className="card-head"><h2>Rise and set</h2></div>
          <p className="table-note">Every time below happens on this date, so a planet can set in the morning and rise again in the evening.</p>
          <RiseSetTable d={d} details={details} />
        </div>

        <TwilightCard d={d} details={details} />
      </div>

      <div className="pair">
        <NightCard d={d} isSoon={gap >= 0 && gap < 7} />
        <ComingCard d={d} />
      </div>
    </>
  )
}



// MONTH VIEW

const TOPICS = [
  { id: 'sun', name: 'Sun' },
  { id: 'twilight', name: 'Twilight' },
  { id: 'night', name: 'Night' },
  { id: 'moon', name: 'Moon' },
  { id: 'planets', name: 'Planets' },
]

function monthTable(topic, planet, d, details) {
  const days = Array.from({ length: daysIn(d.year, d.month) }, (_, i) => ({ year: d.year, month: d.month, day: i + 1 }))
  const az = a => (details && a !== null ? `${Math.round(a)}°` : null)
  const cell = (main, sub) => ({ main: main ?? '—', sub })

  if (topic === 'sun') {
    return {
      columns: ['Sunrise', 'Sunset', 'Day length', 'Change', 'Solar noon'],
      rows: days.map(day => {
        const sun = sunDay(day)
        const before = sunDay(addDays(day, -1))

        return [
          cell(time(sun.rise), az(sun.riseAz)),
          cell(time(sun.set), az(sun.setAz)),
          cell(sun.length && lengthWords(sun.length, details)),
          cell(sun.length && before.length && changeWords(sun.length - before.length, details)),
          cell(sun.top && time(sun.top.time), details && sun.top ? `${sun.top.alt.toFixed(1)}° up` : null),
        ]
      }),
    }
  }

  if (topic === 'twilight') {
    return {
      groups: [{ name: 'Morning', span: 3 }, { name: 'Evening', span: 3 }],
      columns: ['Astronomical', 'Nautical', 'Civil', 'Civil', 'Nautical', 'Astronomical'],
      rows: days.map(day => {
        const sun = sunDay(day)

        return [sun.astroDawn, sun.nauticalDawn, sun.civilDawn, sun.civilDusk, sun.nauticalDusk, sun.astroDusk].map(t => cell(time(t)))
      }),
    }
  }

  if (topic === 'night') {
    return {
      columns: ['Fully dark', 'Moonless', 'Moonless hours'],
      rows: days.map(day => {
        const { dark, moonless, moonlessTotal } = nightOf(day)

        return [
          cell(dark && span(dark.from, dark.to)),
          cell(moonless.length ? moonless.map(w => span(w.from, w.to)).join(', ') : 'None'),
          cell(moonlessTotal ? hoursWords(moonlessTotal) : 'None'),
        ]
      }),
    }
  }

  if (topic === 'moon') {
    return {
      columns: ['Phase', 'Rises', 'Highest', 'Sets'],
      rows: days.map(day => {
        const info = bodyDay('Moon', day)
        const moon = moonAt(noonOf(day))

        return [
          { main: `${Math.round(moon.lit * 100)}%`, sub: phaseName(moon.angle), angle: moon.angle },
          cell(time(info.rise) ?? 'None', az(info.riseAz)),
          cell(info.top && time(info.top.time), details && info.top ? `${info.top.alt.toFixed(1)}° up` : null),
          cell(time(info.set) ?? 'None', az(info.setAz)),
        ]
      }),
    }
  }

  return {
    columns: ['Rises', 'Highest', 'Sets', 'Brightness', 'Sky'],
    rows: days.map(day => {
      const info = bodyDay(planet, day)
      const facts = planetFacts(planet, noonOf(day))

      return [
        cell(time(info.rise) ?? 'None', az(info.riseAz)),
        cell(info.top && time(info.top.time), details && info.top ? `${info.top.alt.toFixed(1)}° up` : null),
        cell(time(info.set) ?? 'None', az(info.setAz)),
        cell(details ? `Mag ${facts.mag.toFixed(1)}` : brightness(facts.mag)),
        cell(facts.note),
      ]
    }),
  }
}

function MonthView({ d, details, onOpenDay }) {
  const [topic, setTopic] = useState(params.get('topic') ?? 'sun')
  const [planet, setPlanet] = useState('Jupiter')
  const table = useMemo(() => monthTable(topic, planet, d, details), [topic, planet, d.year, d.month, details])
  const today = todayKey()
  const monthName = fmt(noonOf(d), { month: 'long', year: 'numeric' })
  const title = topic === 'planets' ? planet : TOPICS.find(t => t.id === topic).name

  return (
    <div className="card">
      <div className="month-head">
        <div className="chips" role="group" aria-label="Show in the table">
          {TOPICS.map(t => (
            <button key={t.id} type="button" className="chip soft-button" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)}>{t.name}</button>
          ))}
        </div>

        <div className="actions">
          <button type="button" className="soft-button small-button">Download CSV</button>
          <button type="button" className="soft-button small-button" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      {topic === 'planets' && (
        <div className="chips planet-chips" role="group" aria-label="Planet">
          {PLANETS.map(name => (
            <button key={name} type="button" className="chip soft-button" aria-pressed={planet === name} onClick={() => setPlanet(name)}>
              <BodyIcon body={name} />
              {name}
            </button>
          ))}
        </div>
      )}

      <div className="table-scroll">
        <table className="month-table">
          <caption>{title} in {monthName}</caption>
          <thead>
            {table.groups && (
              <tr className="group-row">
                <td />
                {table.groups.map(g => <th key={g.name} scope="colgroup" colSpan={g.span}>{g.name}</th>)}
              </tr>
            )}
            <tr>
              <th scope="col">Date</th>
              {table.columns.map((c, i) => <th key={i} scope="col">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((cells, i) => {
              const day = { year: d.year, month: d.month, day: i + 1 }
              const { start, end } = bounds(day)
              const isToday = keyOf(day) === today
              const shift = end - start !== DAY

              return (
                <tr key={i} className={isToday ? 'today' : ''}>
                  <th scope="row">
                    <button type="button" className="date-link" onClick={() => onOpenDay(day)}>
                      <span>{fmt(noonOf(day), { weekday: 'short' })}</span> {i + 1}
                    </button>
                    {shift && <small>Clocks {end - start > DAY ? 'go back' : 'go forward'}</small>}
                  </th>
                  {cells.map((c, j) => (
                    <td key={j}>
                      {c.angle !== undefined && <BodyIcon body="Moon" angle={c.angle} />}
                      <strong>{c.main}</strong>
                      {c.sub && <small>{c.sub}</small>}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}



// YEAR VIEW

function yearData(year) {
  return remember(`year ${year}`, () => {
    const days = []

    for (let d = { year, month: 1, day: 1 }; d.year === year; d = addDays(d, 1)) {
      const sun = sunDay(d)

      days.push({ d, sun })
    }

    return days
  })
}

const STAGES = [
  ['astroDawn', 'astro'],
  ['nauticalDawn', 'nautical'],
  ['civilDawn', 'civil'],
  ['rise', 'day'],
  ['set', 'civil'],
  ['civilDusk', 'nautical'],
  ['nauticalDusk', 'astro'],
  ['astroDusk', 'night'],
]

function segments(sun) {
  const out = []
  let from = 0
  let id = 'night'

  for (const [key, next] of STAGES) {
    if (!sun[key]) continue

    const at = minutesOf(sun[key])

    out.push({ id, from, to: at })
    from = at
    id = next
  }

  out.push({ id, from, to: 1440 })

  return out
}

function YearPicture({ year, chosen, onPick, onOpen }) {
  const days = yearData(year)
  const index = days.findIndex(day => keyOf(day.d) === keyOf(chosen))
  const col = 2

  function key(event) {
    const moves = { ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30 }

    if (event.key in moves) {
      event.preventDefault()
      const next = Math.min(days.length - 1, Math.max(0, index + moves[event.key]))

      onPick(days[next].d)
    }

    if (event.key === 'Enter') onOpen(chosen)
  }

  function click(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const i = Math.floor(((event.clientX - box.left) / box.width) * days.length)

    onOpen(days[Math.min(days.length - 1, Math.max(0, i))].d)
  }

  return (
    <div className="year-picture">
      <div className="year-hours" aria-hidden="true">
        {['12am', '6am', 'noon', '6pm', '12am'].map((h, i) => <span key={i} style={{ top: `${i * 25}%` }}>{h}</span>)}
      </div>

      <svg viewBox={`0 0 ${days.length * col} 288`} preserveAspectRatio="none" role="img" aria-label={`Day, twilight and night across ${year}. Use the arrow keys to pick a day and Enter to open it.`} tabIndex={0} onKeyDown={key} onClick={click} shapeRendering="crispEdges">
        {days.map((day, i) => segments(day.sun).map(s => (
          <rect key={`${i}-${s.from}`} x={i * col} y={s.from / 5} width={col + 0.4} height={Math.max(0, (s.to - s.from) / 5)} fill={BAND_COLOR[s.id]} />
        )))}
        {index !== -1 && <rect x={index * col - 1} y="0" width="3" height="288" fill="var(--beak)" />}
      </svg>

      <div className="year-months" aria-hidden="true">
        {Array.from({ length: 12 }, (_, m) => {
          const first = days.findIndex(day => day.d.month === m + 1)

          return <span key={m} style={{ left: `${(first / days.length) * 100}%` }}>{fmt(noonOf({ year, month: m + 1, day: 15 }), { month: 'short' })}</span>
        })}
      </div>
    </div>
  )
}

function YearView({ d, details, onPick, onOpenDay }) {
  const days = yearData(d.year)
  const withLength = days.filter(day => day.sun.length)
  const longest = withLength.reduce((a, b) => (b.sun.length > a.sun.length ? b : a))
  const shortest = withLength.reduce((a, b) => (b.sun.length < a.sun.length ? b : a))
  const dayWord = day => fmt(noonOf(day.d), { month: 'short', day: 'numeric' })

  const months = Array.from({ length: 12 }, (_, m) => {
    const list = days.filter(day => day.d.month === m + 1 && day.sun.rise && day.sun.set)
    const pick = (field, better) => list.reduce((a, b) => (better(minutesOf(b.sun[field]), minutesOf(a.sun[field])) ? b : a))
    const earlyRise = pick('rise', (x, y) => x < y)
    const lateSet = pick('set', (x, y) => x > y)
    const lengths = list.map(day => day.sun.length)
    const full = Astronomy.SearchMoonPhase(180, localMidnight({ year: d.year, month: m + 1, day: 1 }), 31).date

    return {
      name: fmt(noonOf({ year: d.year, month: m + 1, day: 15 }), { month: 'long' }),
      rise: `${time(earlyRise.sun.rise)} on ${earlyRise.d.day}`,
      set: `${time(lateSet.sun.set)} on ${lateSet.d.day}`,
      length: `${lengthWords(Math.min(...lengths), false)} to ${lengthWords(Math.max(...lengths), false)}`,
      full: full.getTime() < localMidnight({ year: d.year, month: m + 1, day: daysIn(d.year, m + 1) }).getTime() + DAY ? fmt(full, { month: 'short', day: 'numeric' }) : '—',
    }
  })

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h2>Daylight through {d.year}</h2>
          <div className="actions">
            <button type="button" className="soft-button small-button">Download CSV</button>
          </div>
        </div>

        <p className="year-line">Longest day {dayWord(longest)} ({lengthWords(longest.sun.length, details)}). Shortest day {dayWord(shortest)} ({lengthWords(shortest.sun.length, details)}).</p>

        <YearPicture year={d.year} chosen={d} onPick={onPick} onOpen={onOpenDay} />
        <BandKey />
        <p className="hint">Tap any day to see it in full. The steps are the clock changes.</p>
      </div>

      <div className="card">
        <div className="card-head"><h2>Month by month</h2></div>
        <div className="table-scroll">
          <table className="month-table year-table">
            <caption className="visually-hidden">Sun and full Moon for each month of {d.year}</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Earliest sunrise</th>
                <th scope="col">Latest sunset</th>
                <th scope="col">Day length</th>
                <th scope="col">Full Moon</th>
              </tr>
            </thead>
            <tbody>
              {months.map(m => (
                <tr key={m.name}>
                  <th scope="row"><strong>{m.name}</strong></th>
                  <td><strong>{m.rise}</strong></td>
                  <td><strong>{m.set}</strong></td>
                  <td><strong>{m.length}</strong></td>
                  <td><strong>{m.full}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}



// CONTROLS

const VIEWS = [
  { id: 'day', name: 'Day' },
  { id: 'month', name: 'Month' },
  { id: 'year', name: 'Year' },
]

function Arrow({ flip }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : null}>
      <path d="M6 3 L11 8 L6 13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Controls({ d, view, details, onDate, onView, onDetails }) {
  const noon = noonOf(d)
  const { start, end } = bounds(d)
  const step = n => onDate(view === 'day' ? addDays(d, n) : view === 'month' ? addMonths(d, n) : { ...d, year: d.year + n, day: Math.min(d.day, daysIn(d.year + n, d.month)) })
  const title = view === 'day'
    ? <><span className="wide-only">{fmt(noon, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span><span className="phone-only">{fmt(noon, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span></>
    : view === 'month' ? fmt(noon, { month: 'long', year: 'numeric' }) : String(d.year)
  const unit = { day: 'day', month: 'month', year: 'year' }[view]
  const shift = view === 'day' && end - start !== DAY

  return (
    <div className="controls card">
      <div className="control-row">
        <p className="place">
          <strong>Kansas City, Missouri</strong>
          <button type="button" className="soft-button small-button">Change place</button>
        </p>

        <button type="button" className="switch" role="switch" aria-checked={details} onClick={() => onDetails(!details)}>
          <span className="switch-track"><i /></span>
          Show details
        </button>
      </div>

      <div className="control-row">
        <div className="stepper">
          <button type="button" className="soft-button small-button" onClick={() => onDate(fromKey(todayKey()))}>Today</button>
          <button type="button" className="round soft-button" aria-label={`Previous ${unit}`} onClick={() => step(-1)}><Arrow flip /></button>
          <button type="button" className="round soft-button" aria-label={`Next ${unit}`} onClick={() => step(1)}><Arrow /></button>
          <h2 aria-live="polite">{title}</h2>
        </div>

        <div className="picks">
          <label className="date-pick">
            <span className="visually-hidden">Pick a date</span>
            <input type="date" min="1900-01-01" max="2100-12-31" value={keyOf(d)} onChange={event => event.target.value && onDate(fromKey(event.target.value))} />
          </label>

          <div className="views" role="group" aria-label="View">
            {VIEWS.map(v => <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => onView(v.id)}>{v.name}</button>)}
          </div>
        </div>
      </div>

      <p className="zone">
        Times in {zoneName(noon)}.
        {shift && ` Clocks ${end - start > DAY ? 'go back' : 'go forward'} an hour today.`}
      </p>
    </div>
  )
}



// PAGE

function Almanac() {
  const [d, setD] = useState(fromKey(params.get('date') ?? todayKey()))
  const [view, setView] = useState(variant === 'month' || variant === 'year' ? variant : 'day')
  const [details, setDetails] = useState(params.get('details') === '1')

  function openDay(day) {
    setD(day)
    setView('day')
    window.scrollTo({ top: 0 })
  }

  return (
    <main className="almanac">
      <div className="inner">
        <h1>Almanac</h1>
        <p className="lede">Every rise, set and twilight time, for any date and any place.</p>

        <Controls d={d} view={view} details={details} onDate={setD} onView={setView} onDetails={setDetails} />

        {view === 'day' && <DayView d={d} details={details} />}
        {view === 'month' && <MonthView d={d} details={details} onOpenDay={openDay} />}
        {view === 'year' && <YearView d={d} details={details} onPick={setD} onOpenDay={openDay} />}
      </div>
    </main>
  )
}

function Page() {
  return (
    <MemoryRouter initialEntries={['/tools/almanac']}>
      <PlaceProvider>
        <SettingsProvider>
          <Header />
          <Almanac />
          <Footer />
        </SettingsProvider>
      </PlaceProvider>
    </MemoryRouter>
  )
}



// TILE SCENES

function Hills() {
  return (
    <>
      <path d="M0 150 C50 128 90 132 140 146 C190 160 240 126 320 138 V200 H0 Z" fill="var(--far-hills)" />
      <path d="M0 172 C70 156 130 160 190 172 C240 182 280 166 320 168 V200 H0 Z" fill="var(--horizon)" />
    </>
  )
}

function ScenePaths() {
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <rect width="320" height="200" fill="var(--high)" />
      <path d="M30 160 Q160 20 290 160" fill="none" stroke="var(--beak)" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
      <path d="M60 170 Q170 70 290 150" fill="none" stroke="var(--moon)" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" opacity="0.8" />
      <circle cx="160" cy="90" r="14" fill="var(--beak)" />
      <g transform="translate(244 118) scale(1.3)"><MoonIcon angle={70} /></g>
      <Hills />
    </svg>
  )
}

const SCENES = [
  { id: 'B', name: 'Sun and Moon paths', note: 'Your pick as the placeholder: dotted arcs of the Sun’s and Moon’s paths across the sky.', Scene: ScenePaths },
]



// SHEET

const STATES = [
  { id: 'day', name: 'Day view', note: 'Today in Kansas City with real astronomy-engine times. The strip shows the day’s sky colors with each body’s time above the horizon; the table carries the same facts in words.' },
  { id: 'day&details=1', name: 'Day view with "Show details" on', note: 'Compass words become degrees, and planets add brightness, constellation and distance from the Sun.' },
  { id: 'month', name: 'Month view', note: 'One topic at a time. Try Twilight, Night, Moon and Planets inside the frame. The Nov 1 row shows the clock change.' },
  { id: 'year', name: 'Year view', note: 'The year picture and the month-by-month summary. Click a day to open it.' },
]

function Sheet() {
  return (
    <main className="sheet">
      <h1>Almanac mockup</h1>
      <p>The real header and footer around the Almanac. Everything inside each frame works: step dates, switch views, change the month topic, turn on details. Wide screens on the left (shrunk to fit), phones on the right.</p>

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
      <small>Option B, kept as the placeholder picture for now.</small>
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
