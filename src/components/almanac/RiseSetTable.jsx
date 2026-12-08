import { noonOf } from '../../sky/almanac/days.js'
import { BODIES, bodyDay, planetFacts, sunDay } from '../../sky/almanac/events.js'
import { flipNote, fmt, missingWords, time } from '../../sky/almanac/words.js'
import { distanceWords, moonAt, phaseName } from '../../sky/moonFacts.js'
import { shortCompass, where } from '../../sky/words.js'
import BodyIcon from './BodyIcon.jsx'



// SETTINGS

const SYNODIC = 29.53
const GEAR = { Uranus: 'Use binoculars', Neptune: 'Use a telescope' }



// ROWS

function isPlanet(body) {
  return body !== 'Sun' && body !== 'Moon'
}

function minus(value) {
  return value.toFixed(1).replace('-', '−')
}

function bodyRow(place, body, d, moon) {
  const info = body === 'Sun' ? sunDay(place, d) : bodyDay(place, body, d)
  const row = { body, info, note: null, facts: null, flip: flipNote(info, place.timeZone) }

  if (body === 'Moon') {
    row.note = `${phaseName(moon.angle)}, ${Math.round(moon.lit * 100)}% lit`
    row.facts = [`${distanceWords(moon.km, place.country)} away`, `${((moon.angle / 360) * SYNODIC).toFixed(1)} days old`]
  }

  if (isPlanet(body)) {
    const facts = planetFacts(place, body, noonOf(d, place.timeZone))

    row.note = GEAR[body] && facts.note !== 'Too close to the Sun' ? `${facts.note}. ${GEAR[body]}` : facts.note
    row.facts = [`Magnitude ${minus(facts.mag)}`, `In ${facts.constellation}`, `${Math.round(facts.elongation)}° from the Sun`]
  }

  return row
}

// CELLS

function TimeCell({ label, date, az, missing, place, details }) {
  if (!date) return <td className="none" data-label={label}>{missing}</td>

  return (
    <td data-label={label}>
      <strong>{time(date, place.timeZone)}</strong>
      <small>{details ? `${Math.round(az)}°` : shortCompass(az)}</small>
    </td>
  )
}

function TopCell({ top, place, details }) {
  if (!top) return <td className="none" data-label="Highest">Not today</td>

  return (
    <td data-label="Highest">
      <strong>{time(top.time, place.timeZone)}</strong>
      <small>{details ? `${top.alt.toFixed(1)}° up` : top.alt < 0 ? 'Below the horizon' : where(top.alt, top.az)}</small>
    </td>
  )
}



// TABLE

function RiseSetTable({ place, d, details }) {
  const noon = noonOf(d, place.timeZone)
  const moon = moonAt(noon)
  const rows = BODIES.map(body => bodyRow(place, body, d, moon))

  return (
    <table className="rise-table">
      <caption className="visually-hidden">Rise, highest and set times on {fmt(noon, place.timeZone, { month: 'long', day: 'numeric', year: 'numeric' })}</caption>
      <thead>
        <tr>
          <th scope="col"><span className="visually-hidden">Sun, Moon or planet</span></th>
          <th scope="col">Rises</th>
          <th scope="col">Highest</th>
          <th scope="col">Sets</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ body, info, note, facts, flip }) => (
          <tr key={body}>
            <th scope="row">
              <div className="body-name">
                <span className="mini-well"><BodyIcon body={body} angle={moon.angle} /></span>
                <span>
                  <strong>{body}</strong>
                  {note && <small>{note}</small>}
                  {flip && <small className="flip">{flip}</small>}
                  {details && facts && <small className="facts">{facts.map(fact => <span key={fact}>{fact}</span>)}</small>}
                </span>
              </div>
            </th>
            <TimeCell label="Rises" date={info.rise} az={info.riseAz} missing={missingWords('rise', body)} place={place} details={details} />
            <TopCell top={info.top} place={place} details={details} />
            <TimeCell label="Sets" date={info.set} az={info.setAz} missing={missingWords('set', body)} place={place} details={details} />
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default RiseSetTable
