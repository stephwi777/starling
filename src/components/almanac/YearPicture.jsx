import { addDays, daysIn, noonOf } from '../../sky/almanac/days.js'
import { moveIndex, segments } from '../../sky/almanac/year.js'
import { sunDay } from '../../sky/almanac/events.js'
import { dayLengthWords, fmt } from '../../sky/almanac/words.js'
import { BAND_COLOR } from './bands.js'



// SETTINGS

const COLUMN = 2
const HEIGHT = 288
const HOURS = ['12am', '6am', 'noon', '6pm', '12am']



// DAYS

function dayIndex(d) {
  return Math.round((Date.UTC(d.year, d.month - 1, d.day) - Date.UTC(d.year, 0, 1)) / 86400000)
}

function chosenWords(place, d) {
  const sun = sunDay(place, d)
  const date = fmt(noonOf(d, place.timeZone), place.timeZone, { weekday: 'long', month: 'long', day: 'numeric' })

  return sun.length ? `${date}: ${dayLengthWords(sun, false)} of daylight` : `${date}: ${dayLengthWords(sun, false)}`
}

function yearLength(year) {
  return daysIn(year, 2) === 29 ? 366 : 365
}



// YEAR PICTURE

function YearPicture({ place, year, days, chosen, onPick, onOpen }) {
  const length = yearLength(year)
  const index = chosen.year === year ? dayIndex(chosen) : -1
  const dayAt = i => addDays({ year, month: 1, day: 1 }, i)
  const words = index === -1 ? '' : chosenWords(place, chosen)

  function key(event) {
    if (event.key === 'Enter') {
      onOpen(chosen)

      return
    }

    const next = moveIndex(Math.max(0, index), event.key, length)

    if (next === null) return

    event.preventDefault()
    onPick(dayAt(next))
  }

  function click(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const i = Math.floor(((event.clientX - box.left) / box.width) * length)

    onOpen(dayAt(Math.min(length - 1, Math.max(0, i))))
  }

  return (
    <>
      <div className="year-picture">
        <div className="year-hours" aria-hidden="true">
          {HOURS.map((hour, i) => <span key={i} style={{ top: `${i * 25}%` }}>{hour}</span>)}
        </div>

        <svg viewBox={`0 0 ${length * COLUMN} ${HEIGHT}`} preserveAspectRatio="none" role="slider" aria-label={`Day in ${year}. Use the arrow keys to pick a day and Enter to open it.`} aria-valuemin={1} aria-valuemax={length} aria-valuenow={index + 1} aria-valuetext={words} tabIndex={0} onKeyDown={key} onClick={click} shapeRendering="crispEdges">
          <rect width={length * COLUMN} height={HEIGHT} fill="var(--panel-raised)" />
          {days.map(day => {
            const x = dayIndex(day.d) * COLUMN

            return segments(day.sun, place.timeZone).map(part => (
              <rect key={`${x}-${part.from}`} x={x} y={part.from / 5} width={COLUMN + 0.4} height={(part.to - part.from) / 5} fill={BAND_COLOR[part.id]} />
            ))
          })}
          {index !== -1 && <rect className="year-marker" x={index * COLUMN - 1} y="0" width="3" height={HEIGHT} fill="var(--beak)" />}
        </svg>

        <div className="year-months" aria-hidden="true">
          {Array.from({ length: 12 }, (_, m) => (
            <span key={m} style={{ left: `${(dayIndex({ year, month: m + 1, day: 1 }) / length) * 100}%` }}>
              {fmt(noonOf({ year, month: m + 1, day: 15 }, place.timeZone), place.timeZone, { month: 'short' })}
            </span>
          ))}
        </div>
      </div>

      <p className="year-chosen" aria-hidden="true">{words}</p>
    </>
  )
}

export default YearPicture
