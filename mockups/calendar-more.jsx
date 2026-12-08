import { createRoot } from 'react-dom/client'
import * as Astronomy from 'astronomy-engine'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/components/ui/ui.css'
import '../src/components/panel/Popover.css'
import '../src/components/calendar/Tags.css'
import '../src/pages/Calendar.css'
import { DEFAULT_KINDS } from '../src/sky/calendar/kinds.js'
import { monthEvents, shownEvents } from '../src/sky/calendar/monthEvents.js'
import { SHOWERS } from '../src/sky/catalog/showers.js'
import { DEEP_SKY } from '../src/sky/catalog/deepSky.js'
import { peakTime } from '../src/sky/meteors.js'
import EventRow from '../src/components/calendar/EventRow.jsx'
import EventIcon from '../src/components/calendar/EventIcon.jsx'
import IconWell from '../src/components/ui/IconWell.jsx'
import MonthGrid from '../src/components/calendar/MonthGrid.jsx'
import { useEffect, useRef } from 'react'
import Chevron from '../src/components/ui/Chevron.jsx'
import SkyIcon from '../src/components/sky-icons/SkyIcon.jsx'
import { CometIcon, Earth, SeasonIcon, SunRays } from '../src/components/ui/icons.jsx'
import { Spark } from '../src/components/sky-icons/parts.jsx'
import { PlanetIcon } from '../src/components/sky-icons/planets.jsx'



// PLACE

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const observer = new Astronomy.Observer(KC.latitude, KC.longitude, 0)
const nothing = () => {}



// METEOR RATES

const DAY = 24 * 60 * 60 * 1000
const GEMINIDS = SHOWERS.find(shower => shower.name === 'Geminids')
const SHAPE = { main: 0.8, rise: 0.59, fall: 0.81, back: 0.2, backRise: 0.09, backFall: 0.31 }

function oldRate(days, alt) {
  return Math.round(GEMINIDS.zhr * 10 ** (-0.08 * Math.abs(Math.round(days))) * Math.sin((alt * Math.PI) / 180))
}

function newRate(degrees, alt) {
  const early = degrees < 0
  const apart = Math.abs(degrees)
  const share = SHAPE.main * 10 ** (-(early ? SHAPE.rise : SHAPE.fall) * apart) + SHAPE.back * 10 ** (-(early ? SHAPE.backRise : SHAPE.backFall) * apart)

  return Math.round(GEMINIDS.zhr * share * Math.max(0, Math.sin((alt * Math.PI) / 180)))
}

function radiantAlt(date) {
  Astronomy.DefineStar(Astronomy.Body.Star8, GEMINIDS.ra, GEMINIDS.dec, 1000)

  const { ra, dec } = Astronomy.Equator(Astronomy.Body.Star8, date, observer, true, true)

  return Astronomy.Horizon(date, observer, ra, dec, 'normal').altitude
}

const PEAK = peakTime(GEMINIDS, 2026)

function twoAm(month, day) {
  return new Date(Date.UTC(2026, month - 1, day, 8))
}

function ratesFor(month, day) {
  const when = twoAm(month, day)
  const days = (when - PEAK) / DAY
  const alt = radiantAlt(when)

  return { old: oldRate(days, alt), now: newRate(days * 1.019, alt) }
}

const TONIGHT = ratesFor(12, 8)

const NIGHTS = Array.from({ length: 11 }, (_, i) => {
  const day = 6 + i
  const date = new Date(Date.UTC(2026, 11, day))
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' }).format(date)

  return { day, weekday, rate: ratesFor(12, day + 1).now, peak: day === 13 }
})



// NEW ICONS

const CRESCENT = 'M0 -10 A10 10 0 1 0 8 6 A8 8 0 1 1 0 -10 Z'
const ROCK = 'M-4.6 -2.4 Q-3.6 -5.6 0.2 -5.2 Q4.6 -5.4 5.4 -1.4 Q6.2 2.6 3 4.6 Q-0.6 6.4 -3.8 4.4 Q-6.4 2.2 -4.6 -2.4 Z'

function Icon({ children }) {
  return <svg viewBox="-13 -13 26 26" aria-hidden="true">{children}</svg>
}

function Small({ x, y, s, children }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>
}

function EarthshineIcon() {
  return (
    <Icon>
      <circle r="11.6" fill="var(--star-blue)" opacity="0.14" />
      <circle r="10.2" fill="var(--star-blue)" opacity="0.16" />
      <circle r="9" fill="color-mix(in srgb, var(--star-blue) 34%, var(--moon-shadow))" />
      <circle cx="-2.4" cy="-2" r="1.6" fill="var(--moon-shadow)" opacity="0.5" />
      <circle cx="-3.4" cy="3.4" r="1.1" fill="var(--moon-shadow)" opacity="0.5" />
      <path d="M0 -9 A9 9 0 0 1 0 9 A5 9 0 0 0 0 -9 Z" fill="var(--moon)" />
    </Icon>
  )
}

function EarthshineEarthIcon() {
  return (
    <Icon>
      <circle cx="3" cy="-3" r="9.6" fill="var(--star-blue)" opacity="0.16" />
      <circle cx="3" cy="-3" r="8" fill="color-mix(in srgb, var(--star-blue) 34%, var(--moon-shadow))" />
      <path d="M3 -11 A8 8 0 0 1 3 5 A4.4 8 0 0 0 3 -11 Z" fill="var(--moon)" />
      <Earth x={-7.4} y={7.4} r={4.4} />
      <path d="M-3.6 3.6 L-1.4 1.4" stroke="var(--star-blue)" strokeWidth="1.3" strokeDasharray="0.1 2.2" strokeLinecap="round" />
    </Icon>
  )
}

function HighestIcon() {
  return (
    <Icon>
      <path d="M-12 9 Q0 5 12 9" fill="none" stroke="var(--mist)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M1 5.6 V-3" stroke="var(--frost)" strokeWidth="1.8" strokeDasharray="0.1 3" strokeLinecap="round" />
      <Small x={1} y={-7.4} s={0.42}><PlanetIcon name="Mercury" /></Small>
    </Icon>
  )
}

function AsteroidIcon() {
  return (
    <Icon>
      <path d={ROCK} fill="var(--mist)" transform="scale(1.55)" />
      <circle cx="-2.6" cy="-2" r="1.6" fill="var(--moon-shadow)" opacity="0.6" />
      <circle cx="3.4" cy="2.6" r="1.2" fill="var(--moon-shadow)" opacity="0.6" />
      <circle cx="1.6" cy="-4.6" r="0.9" fill="var(--moon-shadow)" opacity="0.6" />
    </Icon>
  )
}

function FlybyIcon() {
  return (
    <Icon>
      <Earth x={-5} y={5} r={5.6} />
      <path d="M-11 -2 Q-2 -9 9 -9" fill="none" stroke="var(--mist)" strokeWidth="1" strokeDasharray="1.2 1.4" strokeLinecap="round" />
      <path d={ROCK} fill="var(--mist)" transform="translate(8 -8.4) scale(0.62)" />
    </Icon>
  )
}

function AlgolIcon() {
  return (
    <Icon>
      <Spark x={-4} y={-1} s={0.95} fill="var(--star-blue)" />
      <Spark x={6.6} y={5.6} s={0.42} fill="var(--star-blue)" />
      <path d="M3 -8 A3.4 3.4 0 1 1 10 -8" fill="none" stroke="var(--mist)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M10 -8 L11.4 -10 M10 -8 L8 -9" stroke="var(--mist)" strokeWidth="1.2" strokeLinecap="round" />
    </Icon>
  )
}

const COMET_HEAD = [-6, 6]

function cometTail(width, length, bend) {
  const [x, y] = COMET_HEAD
  const along = Math.SQRT1_2
  const f = value => value.toFixed(2)
  const tip = [x + along * length, y - along * length]
  const mid = [x + along * length * 0.5 + along * bend, y - along * length * 0.5 + along * bend]
  const side = along * width

  return `M${f(x + side)} ${f(y + side)} Q${f(mid[0] + side / 2)} ${f(mid[1] + side / 2)} ${f(tip[0])} ${f(tip[1])} Q${f(mid[0] - side / 2)} ${f(mid[1] - side / 2)} ${f(x - side)} ${f(y - side)} A${width} ${width} 0 0 1 ${f(x + side)} ${f(y + side)} Z`
}

function CometSunIcon() {
  const [x, y] = COMET_HEAD

  return (
    <Icon>
      <g transform="translate(-7.4 7.4) scale(0.5)">
        <SunRays inner={7.5} outer={10.5} />
        <circle r="5" fill="var(--beak)" />
      </g>
      <g transform="translate(3.6 -3.6) scale(0.78)">
        <path d={cometTail(4.4, 23, 4)} fill="var(--star-icy)" opacity="0.32" />
        <path d={cometTail(2.9, 19, 3)} fill="var(--star-icy)" opacity="0.6" />
        <path d={cometTail(1.3, 14, 2)} fill="var(--frost)" opacity="0.7" />
        <circle cx={x} cy={y} r="4.4" fill="var(--star-teal)" opacity="0.4" />
        <circle cx={x} cy={y} r="2.7" fill="var(--frost)" />
      </g>
    </Icon>
  )
}

const TREE = { kind: 'cluster', type: 'open', size: [20, 20], mag: 3.9, members: [[0, -6, 4.7], [-2, -2, 5.6], [2.4, -1.5, 5.8], [-3.6, 2, 5.6], [3.6, 2.2, 5.9], [0, 6.6, 4.6]] }

const ICONS = [
  { name: 'Earthshine, A', Icon: EarthshineIcon, note: 'thin bright crescent, the rest of the Moon glowing softly blue' },
  { name: 'Earthshine, B', Icon: EarthshineEarthIcon, note: 'the same, with Earth lighting it' },
  { name: 'Highest after sunset or before dawn', Icon: HighestIcon, note: 'no Sun glow, round dots straight up from the horizon' },
  { name: 'Comet closest to the Sun', Icon: CometSunIcon, note: 'our comet and our rayed sun, tail pointing away from it' },
  { name: 'For comparison', pair: [SeasonIcon, CometIcon], note: 'the existing sun and comet icons' },
  { name: 'Brightest asteroids at their best', Icon: AsteroidIcon, note: 'approved', done: true },
  { name: 'Asteroid flybys', Icon: FlybyIcon, note: 'approved', done: true },
  { name: 'Algol at its dimmest', Icon: AlgolIcon, note: 'approved', done: true },
  { name: 'Famous sights well placed', sky: DEEP_SKY.find(object => object.id === 'M44'), note: 'approved', done: true },
  { name: 'Christmas Tree Cluster', sky: TREE, note: 'approved', done: true },
]



// KIND MENU

const MENU = [
  { id: 'moon', name: 'Moon', kinds: [
    ['Full Moon', true], ['New Moon', true], ['Supermoon', true], ['Blue Moon', true],
    ['Moon covers a planet', true], ['Moon covers a bright star', true, 'more stars, now on'],
    ['Earthshine', true, 'new'],
    ['Moon near a bright star', false], ['First and last quarter', false], ['Micromoon', false], ['Black Moon', false], ['Closest and farthest', false], ['Crossing the Sun’s path', false],
  ] },
  { id: 'eclipse', name: 'Eclipses and transits', kinds: [['Solar eclipses', true], ['Lunar eclipses', true], ['Mercury and Venus transits', true]] },
  { id: 'planet', name: 'Planets', kinds: [
    ['At their best', true], ['Venus at its brightest', true], ['Mars closest to Earth', true], ['Highest after sunset or before dawn', true, 'new'],
    ['Close pairs of planets', true], ['Moon near a planet', true], ['Planets near bright stars', true], ['Planet parades', true],
    ['Pairs with Uranus or Neptune', false, 'new'], ['Turning points', false], ['Behind or in front of the Sun', false], ['Closest and farthest from the Sun', false],
  ] },
  { id: 'meteor', name: 'Meteor showers', kinds: [['Major showers', true], ['Minor showers', true], ['Faint showers', false, 'new']] },
  { id: 'sun', name: 'Sun and seasons', kinds: [['Equinoxes and solstices', true], ['Milky Way season', true], ['Earth closest and farthest', false]] },
  { id: 'comet', name: 'Comets', kinds: [['Eyes and binoculars', true], ['Telescope comets', false]] },
  { id: 'asteroid', name: 'Asteroids', fresh: true, kinds: [['Brightest asteroids at their best', true, 'new'], ['Asteroid flybys', true, 'new']] },
  { id: 'deep', name: 'Stars and star clusters', fresh: true, kinds: [['Famous sights well placed', true, 'new'], ['Algol at its dimmest', false, 'new']] },
]

const TOTAL = MENU.reduce((sum, group) => sum + group.kinds.length, 0)
const ON = MENU.reduce((sum, group) => sum + group.kinds.filter(([, on]) => on).length, 0)

function Box({ checked, mixed = false }) {
  return (
    <>
      <input type="checkbox" checked={checked} readOnly ref={box => { if (box) box.indeterminate = mixed }} />
      <span className="kind-box" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <path className="kind-tick" d="M3.5 8.5 L6.6 11.4 L12.5 4.6" />
          <path className="kind-dash" d="M4 8 H12" />
        </svg>
      </span>
    </>
  )
}

function Option({ kind: [name, on, flag] }) {
  return (
    <label className="kind-option">
      <Box checked={on} />
      {name}
      {flag && <em className="flag">{flag}</em>}
    </label>
  )
}

function Group({ group, open, split }) {
  const shown = group.kinds.filter(([, on]) => on).length
  const usual = group.kinds.filter(([, on]) => on)
  const rarer = group.kinds.filter(([, on]) => !on)

  return (
    <div className={`kind-group${open ? ' open' : ''}`} data-group={group.id}>
      <div className="kind-group-head">
        <label className="kind-option group-box"><Box checked={shown === group.kinds.length} mixed={shown > 0 && shown < group.kinds.length} /></label>
        <button type="button" className="kind-toggle" aria-expanded={open}>
          <span className="kind-name">{group.name}{group.fresh && <em className="flag">new</em>}</span>
          <small>{shown}/{group.kinds.length}</small>
          <Chevron className="kind-chevron" />
        </button>
      </div>

      {open && !split && <div className="kind-items">{group.kinds.map(kind => <Option key={kind[0]} kind={kind} />)}</div>}

      {open && split && (
        <div className="kind-items">
          {usual.map(kind => <Option key={kind[0]} kind={kind} />)}
          {rarer.length > 0 && (
            <details className="kind-more" open={group.id === 'planet'}>
              <summary>Other <small>{rarer.length}</small><Chevron className="kind-chevron" /></summary>
              {rarer.map(kind => <Option key={kind[0]} kind={kind} />)}
            </details>
          )}
        </div>
      )}
    </div>
  )
}

function Menu({ split }) {
  return (
    <div className="calendar-side menu-frame">
      <div className="kind-list">
        <div className="kind-types">
          <div className="kind-head">
            <h2>Show on calendar</h2>
            <button type="button" className="kind-reset soft-button">Suggested</button>
          </div>
          <p className="kind-count">{ON} of {TOTAL} kinds of events</p>
          {MENU.map(group => <Group key={group.id} group={group} open={group.id === 'moon' || group.id === 'planet'} split={split} />)}
        </div>
      </div>
    </div>
  )
}



// YEAR LIST HINT

const NOVEMBER = monthEvents(KC, 2026, 11, { comets: [], version: 'mock', now: new Date() })
const SHOWN = shownEvents(NOVEMBER, { kinds: DEFAULT_KINDS, world: false, query: '' })
const HIDDEN = NOVEMBER.filter(event => event.here && !SHOWN.includes(event))

function YearMonth({ open }) {
  return (
    <div className="year-list year-frame" open>
      <div className="year-month">
        <h3>November 2026</h3>
        <ul className="event-rows">
          {SHOWN.slice(0, 6).map(event => <li key={event.id}><EventRow event={event} dated onPick={nothing} /></li>)}
          <li className="cut"><span>…{SHOWN.length - 6} more rows…</span></li>
        </ul>

        {!open && (
          <p className="hidden-hint">
            {HIDDEN.length} more this month in kinds you’ve turned off.
            <button type="button" className="soft-button">Show them</button>
          </p>
        )}

        {open && (
          <>
            <p className="hidden-hint">
              {HIDDEN.length} more this month in kinds you’ve turned off, shown just here.
              <button type="button" className="soft-button">Hide them</button>
            </p>
            <ul className="event-rows quiet">
              {HIDDEN.slice(0, 5).map(event => <li key={event.id}><EventRow event={event} dated onPick={nothing} /></li>)}
              <li className="cut"><span>…{HIDDEN.length - 5} more…</span></li>
            </ul>
          </>
        )}
      </div>
    </div>
  )
}



// SHADING BY STRENGTH

const DECEMBER = shownEvents(monthEvents(KC, 2026, 12, { comets: [], version: 'mock', now: new Date() }), { kinds: DEFAULT_KINDS, world: false, query: '' })

function key(day) {
  return `2026-12-${String(day).padStart(2, '0')}`
}

const GEM_STRENGTH = Object.fromEntries(Array.from({ length: 17 }, (_, i) => {
  const day = 4 + i
  return [key(day), ratesFor(12, day + 1).now]
}))

function darkHours(day) {
  let dark = 0

  for (let minute = 0; minute < 14 * 60; minute += 10) {
    const time = new Date(Date.UTC(2026, 11, day, 23) + minute * 60000)
    const sun = Astronomy.Horizon(time, observer, ...radec(Astronomy.Body.Sun, time), 'normal').altitude
    const moon = Astronomy.Horizon(time, observer, ...radec(Astronomy.Body.Moon, time), 'normal').altitude

    if (sun < -18 && moon < 0) dark += 10
  }

  return dark / 60
}

function radec(body, time) {
  const { ra, dec } = Astronomy.Equator(body, time, observer, true, true)
  return [ra, dec]
}

const DARK = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [key(i + 1), darkHours(i + 1)]))
const DAYS = Object.keys(DARK)
const NEW_MOON = DAYS.indexOf('2026-12-08')
const DARK_DAYS = DAYS.filter((day, i) => DAYS.slice(Math.min(i, NEW_MOON), Math.max(i, NEW_MOON) + 1).every(each => DARK[each] >= 3))
const DARK_FROM = DARK_DAYS[0]
const DARK_TO = DARK_DAYS.at(-1)
const DARK_STRENGTH = Object.fromEntries(DARK_DAYS.map(day => [day, DARK[day]]))

function Shaded({ strength, group, from, to, day, night = false }) {
  const box = useRef(null)
  const top = Math.max(...Object.values(strength))

  useEffect(() => {
    box.current.querySelectorAll('.month-days li[data-day]').forEach(cell => {
      const date = key(cell.dataset.day)
      const value = strength[date]

      const inside = value !== undefined && date >= from && date <= to

      cell.style.background = !inside ? '' : night ? `color-mix(in srgb, #05061a ${Math.round(20 + (value / top) * 80)}%, var(--high))` : `color-mix(in srgb, var(--c) ${Math.round(4 + (value / top) * 30)}%, var(--high))`
    })
  })

  return (
    <div ref={box} className="grid-frame" data-group={group}>
      <MonthGrid year={2026} month={12} events={DECEMBER} today="2026-12-07" selected="2026-12-07" narrow={false} south={false} range={{ from, to, day, group }} onMonth={nothing} onToday={nothing} onDay={nothing} onPick={nothing} />
    </div>
  )
}



// SWATCHES

const SWATCHES = [
  ['Comets (today)', 'comet', '#a3bfff'],
  ['Asteroids', 'asteroid', '#5b86f5'],
  ['Stars and star clusters', 'deep', '#b39cec'],
]

function Swatches() {
  return (
    <ul className="swatches">
      {SWATCHES.map(([name, group, hex]) => (
        <li key={group} data-group={group}>
          <span className="swatch" />
          <span className="tags"><span className="tag">{name}</span></span>
          <small>{hex}</small>
        </li>
      ))}
    </ul>
  )
}



// SHOWER CARD

function Nights({ bars }) {
  const top = Math.max(...NIGHTS.map(night => night.rate))

  if (!bars) {
    return (
      <ul className="night-list">
        {NIGHTS.map(night => (
          <li key={night.day} className={night.peak ? 'peak' : ''}>
            <span>{night.weekday} {night.day}</span>
            <b>{night.rate < 1 ? 'under 1' : `about ${night.rate}`}</b>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className="night-bars">
      {NIGHTS.map(night => (
        <li key={night.day} className={night.peak ? 'peak' : ''}>
          <b>{night.rate}</b>
          <span className="bar" style={{ '--h': `${Math.max(3, (night.rate / top) * 100)}%` }} aria-hidden="true" />
          <small><span>{night.weekday.slice(0, 2)}</span><span>{night.day}</span></small>
        </li>
      ))}
    </ul>
  )
}

function ShowerCard({ bars }) {
  return (
    <div className="popover event-card static" data-group="meteor">
      <div className="popover-scroll">
        <div className="event-card-top"><p className="event-card-group">Meteor showers</p></div>
        <div className="event-card-head">
          <span className="event-card-icon"><EventIcon icon="shower" /></span>
          <div className="event-card-title"><h2>Geminids peak</h2></div>
        </div>
        <div className="event-card-when"><p>Sun, Dec 13 · <span className="event-card-time">best around 2am</span></p></div>
        <p className="event-card-note">The year’s richest shower, starting mid-evening.</p>

        <div className="night-block">
          <h3>Meteors an hour, night by night</h3>
          <p>From a dark place at the best hour. Towns and moonlight cut this a lot.</p>
          <Nights bars={bars} />
        </div>
      </div>
    </div>
  )
}



// TONIGHT LINE

function TonightRow({ text }) {
  return (
    <div className="tonight-row">
      <IconWell><SkyIcon object={{ kind: 'shower' }} /></IconWell>
      <span className="row-text"><strong>Geminid meteors</strong><small>{text}</small></span>
    </div>
  )
}



// SHEET

function Sheet() {
  return (
    <main className="sheet">
      <h1>Calendar additions</h1>
      <p>Mockups only. Real styles, real icons and real events for Kansas City, so nothing here is built yet. New icons are first drafts.</p>

      <section>
        <h2>1. Meteor rates on Tonight</h2>
        <p>Tonight said about {TONIGHT.old} Geminids an hour on Dec 7, a week before the peak. That came from one slow fade we used for every shower. Published shapes for each shower (Jenniskens, Dutch Meteor Society) show the Geminids build slowly and drop fast, so the real number tonight is about {TONIGHT.now}. The new line also says the number is for a dark place, like the Calendar already does.</p>
        <div className="pair">
          <figure><figcaption>Before</figcaption><TonightRow text={`About ${TONIGHT.old} an hour at 2am`} /></figure>
          <figure><figcaption>After</figcaption><TonightRow text={`About ${TONIGHT.now} an hour at 2am from a dark place`} /></figure>
        </div>
      </section>

      <section>
        <h2>2. Night by night on the shower card</h2>
        <p>Every shower card gets the nights it’s active and how many meteors to expect each night, so you can tell whether a night before or after the peak is worth it. Both are real lists, so screen readers read each night and its number.</p>
        <div className="pair">
          <figure><figcaption>A. Small bars with numbers (my pick)</figcaption><ShowerCard bars /></figure>
          <figure><figcaption>B. Plain list</figcaption><ShowerCard /></figure>
        </div>
        <p>With the card open, the calendar shades each night by strength, so the build-up and drop-off show at a glance. The New Moon card does the same for dark nights: the more dark, moonless hours a night has, the stronger the tint. This replaces the separate “Dark, moonless nights” kind.</p>
        <div className="stack">
          <figure><figcaption>Geminids card open: stronger teal on better nights</figcaption><Shaded strength={GEM_STRENGTH} group="meteor" from="2026-12-04" to="2026-12-20" day="2026-12-13" /></figure>
          <figure><figcaption>New Moon card open, A: stronger Moon tint on darker nights</figcaption><Shaded strength={DARK_STRENGTH} group="moon" from={DARK_FROM} to={DARK_TO} day="2026-12-08" /></figure>
          <figure><figcaption>New Moon card open, B (my pick): darker nights look darker</figcaption><Shaded strength={DARK_STRENGTH} group="moon" from={DARK_FROM} to={DARK_TO} day="2026-12-08" night /></figure>
        </div>
      </section>

      <section>
        <h2>3. Choose events, with the new group colors</h2>
        <p>Approved layout (B), now with “Other”. Asteroids get a deeper blue and Stars and star clusters a purple, next to the comets’ pale blue.</p>
        <div className="pair">
          <figure><figcaption>Choose events</figcaption><Menu split /></figure>
          <figure><figcaption>Group colors</figcaption><Swatches /></figure>
        </div>
      </section>

      <section>
        <h2>4. Icons, round two</h2>
        <p>The three you asked to change first, then the approved ones for reference. Dark, moonless nights no longer needs an icon. Shown at month-grid size and card size.</p>
        <ul className="icon-sheet">
          {ICONS.map(({ name, Icon: Drawn, sky, pair, note, done }) => (
            <li key={name} className={done ? 'done' : ''}>
              <span className="icon-small">{sky ? <SkyIcon object={sky} /> : pair ? null : <Drawn />}</span>
              {pair ? pair.map((Part, i) => <span key={i} className="event-card-icon"><Part /></span>) : <span className="event-card-icon">{sky ? <SkyIcon object={sky} /> : <Drawn />}</span>}
              <span><strong>{name}</strong><small>{note}</small></span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>5. Nothing missing without a hint</h2>
        <p>Each month in “All events by month” ends with a count of what your checklist hides. “Show them” lists them right there, dimmed, without changing your checklist.</p>
        <div className="pair">
          <figure><figcaption>Closed</figcaption><YearMonth /></figure>
          <figure><figcaption>After Show them</figcaption><YearMonth open /></figure>
        </div>
      </section>
    </main>
  )
}

document.documentElement.classList.add('still')
createRoot(document.getElementById('root')).render(<Sheet />)
