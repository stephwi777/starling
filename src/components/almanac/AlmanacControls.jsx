import { useState } from 'react'
import { MAX, MIN, fromKey, keyOf, noonOf } from '../../sky/almanac/days.js'
import { clockWords, fmt, zoneWords } from '../../sky/almanac/words.js'
import DateInput from '../ui/DateInput.jsx'



// SETTINGS

const VIEWS = [
  { id: 'day', name: 'Day' },
  { id: 'month', name: 'Month' },
  { id: 'year', name: 'Year' },
]

const LONG = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
const SHORT = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }



// PARTS

function Arrow({ flip }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : null}>
      <path d="M6 3 L11 8 L6 13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Title({ d, view, timeZone }) {
  const noon = noonOf(d, timeZone)

  if (view === 'year') return String(d.year)
  if (view === 'month') return fmt(noon, timeZone, { month: 'long', year: 'numeric' })

  return (
    <>
      <span className="wide-only">{fmt(noon, timeZone, LONG)}</span>
      <span className="phone-only">{fmt(noon, timeZone, SHORT)}</span>
    </>
  )
}

function DatePick({ d, onDate }) {
  const key = keyOf(d)
  const [draft, setDraft] = useState({ key, value: key })
  const value = draft.key === key ? draft.value : key

  function change(event) {
    const next = fromKey(event.target.value)

    setDraft({ key, value: event.target.value })
    if (next) onDate(next)
  }

  return (
    <label className="date-pick">
      <span className="visually-hidden">Pick a date</span>
      <DateInput min={MIN} max={MAX} value={value} onChange={change} />
    </label>
  )
}

function CopyLink() {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button type="button" className="soft-button small-button" onClick={copy}>
      <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
    </button>
  )
}



// CONTROLS

function AlmanacControls({ place, isHome, isSample, d, view, onDate, onStep, onToday, onView, onChangePlace, onHome }) {
  const timeZone = place.timeZone
  const where = place.region ? `${place.name}, ${place.region}` : place.name
  const shift = view === 'day' ? clockWords(d, timeZone) : null
  const unit = view

  return (
    <div className="controls card">
      <div className="control-row">
        <p className="place">
          <strong>{where}{isSample && ' (sample)'}</strong>
          <button type="button" className="soft-button small-button" onClick={onChangePlace}>Show another place</button>
          {!isHome && <button type="button" className="soft-button small-button" onClick={onHome}>Back to my location</button>}
        </p>
      </div>

      <div className="control-row">
        <div className="stepper">
          <button type="button" className="soft-button small-button" onClick={onToday}>Today</button>
          <button type="button" className="round soft-button" aria-label={`Previous ${unit}`} onClick={() => onStep(-1)}><Arrow flip /></button>
          <button type="button" className="round soft-button" aria-label={`Next ${unit}`} onClick={() => onStep(1)}><Arrow /></button>
          <h2 aria-live="polite"><Title d={d} view={view} timeZone={timeZone} /></h2>
        </div>

        <div className="picks">
          <DatePick d={d} onDate={onDate} />

          <div className="views" role="group" aria-label="View">
            {VIEWS.map(v => <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => onView(v.id)}>{v.name}</button>)}
          </div>
        </div>
      </div>

      <div className="control-row">
        <p className="zone">
          Times in {zoneWords(noonOf(d, timeZone), timeZone)}.
          {shift && ` ${shift}`}
          {d.year < 1970 && ' Time zones before 1970 may be off by an hour in some places.'}
        </p>

        <CopyLink />
      </div>
    </div>
  )
}

export default AlmanacControls
