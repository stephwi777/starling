import { noonOf } from '../../sky/almanac/days.js'
import { moonAt } from '../../sky/moonFacts.js'
import DayStrip, { BandKey } from './DayStrip.jsx'
import RiseSetTable from './RiseSetTable.jsx'
import TwilightCard from './TwilightCard.jsx'
import NightCard from './NightCard.jsx'
import ComingCard from './ComingCard.jsx'



// DAY VIEW

function DayView({ place, d, details, now, isHome, soon }) {
  const angle = moonAt(noonOf(d, place.timeZone)).angle

  return (
    <>
      <div className="card">
        <div className="card-head"><h2>Above the horizon, hour by hour</h2></div>
        <DayStrip place={place} d={d} angle={angle} now={now} />
        <BandKey />
      </div>

      <div className="day-grid">
        <div className="card">
          <div className="card-head"><h2>Rise and set</h2></div>
          <p className="table-note">Every time below happens on this date, so a planet can set in the morning and rise again in the evening.</p>
          <RiseSetTable place={place} d={d} details={details} />
        </div>

        <TwilightCard place={place} d={d} details={details} />
      </div>

      <div className="pair">
        <NightCard place={place} d={d} showForecast={isHome && soon} />
        <ComingCard place={place} d={d} />
      </div>
    </>
  )
}

export default DayView
