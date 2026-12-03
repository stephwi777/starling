import { useState } from 'react'
import { MAX, MIN, clockShift, fromKey, keyOf, noonOf } from '../../sky/almanac/days.js'
import { fmt, zoneWords } from '../../sky/almanac/words.js'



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
      <input type="date" min={MIN} max={MAX} value={value} onChange={change} />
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

function AlmanacControls({ place, isHome, d, view, details, onDate, onStep, onToday, onView, onDetails, onChangePlace, onHome }) {
  const timeZone = place.timeZone
  const where = place.region ? `${place.name}, ${place.region}` : place.name
  const shift = view === 'day' ? clockShift(d, timeZone) : null
  const unit = view

  return (
    <div className="controls card">
      <div className="control-row">
        <p className="place">
          <strong>{where}</strong>
          <button type="button" className="soft-button small-button" onClick={onChangePlace}>Change place</button>
          {!isHome && <button type="button" className="soft-button small-button" onClick={onHome}>Back to my place</button>}
        </p>

        <button type="button" className="detail-switch" role="switch" aria-checked={details} onClick={() => onDetails(!details)}>
          <span className="switch-track"><i /></span>
          Show details
        </button>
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
          {shift && ` Clocks ${shift === 'back' ? 'go back' : 'go forward'} an hour today.`}
          {d.year < 1970 && ' Time zones before 1970 may be off by an hour in some places.'}
        </p>

        <CopyLink />
      </div>
    </div>
  )
}

export default AlmanacControls
