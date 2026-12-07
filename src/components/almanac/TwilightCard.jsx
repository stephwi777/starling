import { addDays } from '../../sky/almanac/days.js'
import { sunDay } from '../../sky/almanac/events.js'
import { changeWords, dayLengthWords, span, time } from '../../sky/almanac/words.js'
import { compass, where } from '../../sky/words.js'
import { BAND_COLOR } from './bands.js'



// ROWS

function twilightRows(sun, details) {
  const top = sun.top
  const position = top && (top.alt < 0 ? `still below the horizon in the ${compass(top.az)}` : where(top.alt, top.az).toLowerCase())
  const noonGloss = top && (details ? `Sun ${top.alt.toFixed(1)}° up` : `Sun at its highest, ${position}`)

  return [
    { band: 'astro', name: 'Astronomical dawn', gloss: 'The first hint of light', at: sun.astroDawn },
    { band: 'nautical', name: 'Nautical dawn', gloss: 'The horizon shows', at: sun.nauticalDawn },
    { band: 'civil', name: 'Civil dawn', gloss: 'Light enough to see without a flashlight', at: sun.civilDawn },
    { band: 'day', name: 'Sunrise', at: sun.rise },
    { band: 'day', name: 'Solar noon', gloss: noonGloss, at: top?.time },
    { band: 'day', name: 'Sunset', at: sun.set },
    { band: 'civil', name: 'Civil dusk', gloss: 'Bright stars and planets come out', at: sun.civilDusk },
    { band: 'nautical', name: 'Nautical dusk', gloss: 'The horizon fades away', at: sun.nauticalDusk },
    { band: 'astro', name: 'Astronomical dusk', gloss: 'Fully dark', at: sun.astroDusk },
  ]
}

function spanOrDash(from, to, timeZone) {
  return from && to ? span(from, to, timeZone) : '—'
}



// TWILIGHT CARD

function TwilightCard({ place, d, details }) {
  const tz = place.timeZone
  const sun = sunDay(place, d)
  const yesterday = sunDay(place, addDays(d, -1))
  const change = sun.length && yesterday.length ? `${changeWords(sun.length - yesterday.length, details)} than yesterday` : null
  const lengthText = dayLengthWords(sun, details)

  return (
    <div className="card">
      <div className="card-head"><h2>Sun and twilight</h2></div>

      <dl className="rows">
        {twilightRows(sun, details).map(row => (
          <div key={row.name}>
            <dt>
              <i className="swatch" style={{ background: BAND_COLOR[row.band] }} />
              <span>
                {row.name}
                {row.gloss && <small>{row.gloss}</small>}
              </span>
            </dt>
            <dd>{time(row.at, tz) ?? 'None today'}</dd>
          </div>
        ))}
      </dl>

      <dl className="rows">
        <div>
          <dt><span>Day length{change && <small>{change}</small>}</span></dt>
          <dd>{lengthText}</dd>
        </div>
      </dl>

      <h3>Photo light</h3>
      <dl className="rows">
        <div>
          <dt><span>Golden hour<small>Soft, warm light near sunrise and sunset</small></span></dt>
          <dd>
            <span className="line">{spanOrDash(sun.blueDawn, sun.goldenEnds, tz)}</span>
            <span className="line">{spanOrDash(sun.goldenBegins, sun.blueDusk, tz)}</span>
          </dd>
        </div>
        <div>
          <dt><span>Blue hour<small>Deep blue sky just before sunrise and after sunset</small></span></dt>
          <dd>
            <span className="line">{spanOrDash(sun.civilDawn, sun.blueDawn, tz)}</span>
            <span className="line">{spanOrDash(sun.blueDusk, sun.civilDusk, tz)}</span>
          </dd>
        </div>
      </dl>
    </div>
  )
}

export default TwilightCard
