import { UNITS, clampTime, longDate, stepTime } from '../../sky/solarWords.js'
import DayRuler from './DayRuler.jsx'
import { Glyph } from './ViewControls.jsx'



// TIME CONTROLS

function TimeControls({ time, onTime, unit, onUnit, playing, onPlaying, still, announce, timeZone }) {
  const one = unit.slice(0, -1)

  function step(count) {
    const next = stepTime(time, unit, count, timeZone)
    onTime(next)
    announce(longDate(next, timeZone))
  }

  function slide(next) {
    onTime(clampTime(next))
  }

  function roam(event) {
    const ids = Object.keys(UNITS)
    const steps = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
    if (!steps[event.key]) return

    const next = (ids.indexOf(unit) + steps[event.key] + ids.length) % ids.length
    event.preventDefault()
    onUnit(ids[next])
    event.currentTarget.querySelectorAll('[role="radio"]')[next]?.focus()
  }

  function today() {
    const now = Date.now()
    onTime(now)
    announce(`Today, ${longDate(now, timeZone)}`)
  }

  return (
    <section className="solar-time" aria-label="Date">
      <div className="solar-time-head">
        <h2>{longDate(time, timeZone)}</h2>
        <button type="button" className="soft-button text" onClick={today}>Today</button>
      </div>

      <DayRuler time={time} unit={unit} onTime={slide} timeZone={timeZone} />

      <div className="time-row">
        <div className="units" role="radiogroup" aria-label="Each step moves" onKeyDown={roam}>
          {Object.entries(UNITS).map(([id, { label }]) => (
            <button key={id} type="button" role="radio" aria-checked={unit === id} tabIndex={unit === id ? 0 : -1} className="unit" onClick={() => onUnit(id)}>{label}</button>
          ))}
        </div>

        <div className="steps">
          <button type="button" className="soft-button icon" aria-label={`Back one ${one}`} title={`Back one ${one}`} onClick={() => step(-1)}>
            <Glyph d="M15 6l-6 6 6 6" />
          </button>

          {!still && (
            <button type="button" className="press play" onClick={() => onPlaying(!playing)}>
              {playing ? 'Pause' : 'Play'}
            </button>
          )}

          <button type="button" className="soft-button icon" aria-label={`Forward one ${one}`} title={`Forward one ${one}`} onClick={() => step(1)}>
            <Glyph d="M9 6l6 6-6 6" />
          </button>
        </div>
      </div>
    </section>
  )
}

export default TimeControls
