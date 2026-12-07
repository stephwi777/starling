import { Link } from 'react-router'
import { addDays, noonOf } from '../../sky/almanac/days.js'
import { nightOf, sunDay } from '../../sky/almanac/events.js'
import { fmt, span } from '../../sky/almanac/words.js'
import { hoursWords } from '../../sky/darkPanel.js'



// WORDS

function nightWords(night, sun) {
  if (night.sunset && night.sunrise) return hoursWords(night.sunrise - night.sunset)
  if (night.sunset) return 'More than a day'

  return sun.high < 0 ? 'The Sun stays down all day' : 'No sunset'
}



// NIGHT CARD

function NightCard({ place, d, showForecast }) {
  const tz = place.timeZone
  const { night, dark, moonless, moonlessTotal } = nightOf(place, d)
  const label = `${fmt(noonOf(d, tz), tz, { month: 'short', day: 'numeric' })} → ${fmt(noonOf(addDays(d, 1), tz), tz, { day: 'numeric' })}`

  return (
    <div className="card">
      <div className="card-head"><h2>The night of {label}</h2></div>

      <dl className="rows">
        <div>
          <dt><span>Night<small>Sunset to sunrise</small></span></dt>
          <dd>{nightWords(night, sunDay(place, d))}</dd>
        </div>
        <div>
          <dt><span>Fully dark<small>Sun more than 18° down</small></span></dt>
          <dd>{dark ? span(dark.from, dark.to, tz) : 'Not tonight'}</dd>
        </div>
        <div>
          <dt><span>Moonless<small>Fully dark with the Moon down</small></span></dt>
          <dd>{moonless.length ? moonless.map(w => <span key={w.from.getTime()} className="line">{span(w.from, w.to, tz)}</span>) : 'None tonight'}</dd>
        </div>
        <div>
          <dt><span>Best for faint things</span></dt>
          <dd>{moonlessTotal ? hoursWords(moonlessTotal) : 'No moonless time'}</dd>
        </div>
      </dl>

      {showForecast && <Link className="card-link" to="/tonight">See the forecast on Tonight</Link>}
    </div>
  )
}

export default NightCard
