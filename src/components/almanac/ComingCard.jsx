import * as Astronomy from 'astronomy-engine'
import { Link } from 'react-router'
import { bounds } from '../../sky/almanac/days.js'
import { fmt } from '../../sky/almanac/words.js'
import { clock } from '../../sky/words.js'



// SETTINGS

const SEARCH_DAYS = 40



// EVENTS

function nextSeason(start, year) {
  const seasons = [year, year + 1].flatMap(y => {
    const s = Astronomy.Seasons(y)

    return [
      { name: 'Spring equinox', date: s.mar_equinox.date },
      { name: 'Summer solstice', date: s.jun_solstice.date },
      { name: 'Fall equinox', date: s.sep_equinox.date },
      { name: 'Winter solstice', date: s.dec_solstice.date },
    ]
  })

  return seasons.find(season => season.date >= start)
}

function comingEvents(place, d) {
  const { start } = bounds(d, place.timeZone)

  return [
    { name: 'Full Moon', date: Astronomy.SearchMoonPhase(180, start, SEARCH_DAYS).date },
    { name: 'New Moon', date: Astronomy.SearchMoonPhase(0, start, SEARCH_DAYS).date },
    nextSeason(start, d.year),
  ].sort((a, b) => a.date - b.date)
}



// COMING CARD

function ComingCard({ place, d }) {
  const tz = place.timeZone

  return (
    <div className="card">
      <div className="card-head">
        <h2>Coming up</h2>
        <Link className="card-link" to="/calendar">Calendar</Link>
      </div>

      <dl className="rows">
        {comingEvents(place, d).map(event => (
          <div key={event.name}>
            <dt><span>{event.name}</span></dt>
            <dd>{fmt(event.date, tz, { month: 'short', day: 'numeric' })}, {clock(event.date, tz)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default ComingCard
