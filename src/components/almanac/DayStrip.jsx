import { useMemo } from 'react'
import { atHour, bounds } from '../../sky/almanac/days.js'
import { BODIES, sunBands, upRuns } from '../../sky/almanac/events.js'
import BodyIcon from './BodyIcon.jsx'
import { BANDS, BAND_COLOR } from './bands.js'



// SETTINGS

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

const TICKS = [
  [0, 'midnight'],
  [3, '3am'],
  [6, '6am'],
  [9, '9am'],
  [12, 'noon'],
  [15, '3pm'],
  [18, '6pm'],
  [21, '9pm'],
  [24, 'midnight'],
]



// BAND KEY

export function BandKey() {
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



// DAY STRIP

function DayStrip({ place, d, angle, now }) {
  const { start, end } = bounds(d, place.timeZone)
  const total = end - start
  const left = t => `${((t - start) / total) * 100}%`
  const width = run => `${((run.to - run.from) / total) * 100}%`
  const bands = useMemo(() => sunBands(place, d), [place, d])
  const lanes = useMemo(() => BODIES.slice(1).map(body => ({ body, runs: upRuns(place, body, d) })), [place, d])
  const showNow = now && now >= start && now < end

  return (
    <div className="strip" aria-hidden="true">
      <div className="strip-backdrop">
        {bands.map(run => <span key={run.from} style={{ left: left(run.from), width: width(run), background: BAND_COLOR[run.id] }} />)}
        {showNow && <i className="strip-now" style={{ left: left(now) }} />}
      </div>

      <div className="strip-label">
        <BodyIcon body="Sun" />
        Sun
      </div>
      <div className="strip-sun">
        {bands.map(run => <span key={run.from} style={{ left: left(run.from), width: width(run), background: BAND_COLOR[run.id] }} />)}
      </div>

      {lanes.map(({ body, runs }) => (
        <div className="strip-row" key={body}>
          <div className="strip-label">
            <BodyIcon body={body} angle={angle} />
            {body}
          </div>
          <div className="strip-lane">
            {runs.map(run => <span key={run.from} style={{ left: left(run.from), width: width(run), background: LANE_COLOR[body] }} />)}
          </div>
        </div>
      ))}

      <div className="strip-ticks">
        {TICKS.map(([hour, name]) => <span key={hour} className={hour % 12 ? 'minor' : null} style={{ left: left(atHour(d, hour, place.timeZone)) }}>{name}</span>)}
      </div>
    </div>
  )
}

export default DayStrip
