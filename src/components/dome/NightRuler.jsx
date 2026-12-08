import { useRef } from 'react'
import DomePanel from './DomePanel.jsx'
import DateInput from '../ui/DateInput.jsx'
import { clock, hourLabel } from '../../sky/words.js'
import { localParts } from '../../sky/night.js'
import './DomeLists.css'



// SETTINGS

const PX_PER_HOUR = 90
const HOUR = 3600e3
const STEP = 15 * 60e3

const MARK_COLORS = {
  sunset: 'var(--bronze)',
  dark: 'var(--lilac)',
  moonrise: 'var(--moon)',
  moonset: 'var(--moon)',
  dawn: 'var(--lilac)',
  sunrise: 'var(--beak)',
}



// HELPERS

function dateValue(time, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(time)
}

function firstTick(start, timeZone) {
  let t = Math.floor(start / STEP) * STEP - 4 * STEP

  while (localParts(new Date(t), timeZone).minute % 15 !== 0) t += 60e3

  return t
}



// RULER

function NightRuler({ open, time: shown, onTime, range: bounds, marks: given, timeZone, dayLine, onDate, onPlay, playing, onNow, onClose }) {
  const drag = useRef(null)
  const time = Number(shown)
  const range = { start: Number(bounds.start), end: Number(bounds.end) }
  const marks = given.map(mark => ({ ...mark, time: Number(mark.time) }))
  const clamp = value => Math.max(range.start, Math.min(range.end, value))
  const offset = (clamp(time) - range.start) / HOUR * PX_PER_HOUR
  const hours = Math.ceil((range.end - range.start) / HOUR)
  const first = firstTick(range.start, timeZone)

  const down = event => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, time }
  }

  const move = event => {
    if (!drag.current) return

    onTime(clamp(drag.current.time - (event.clientX - drag.current.x) / PX_PER_HOUR * HOUR))
  }

  const stop = () => {
    drag.current = null
  }

  const key = event => {
    const moves = { ArrowRight: () => time + STEP, ArrowLeft: () => time - STEP, PageUp: () => time + HOUR, PageDown: () => time - HOUR, Home: () => range.start, End: () => range.end }

    if (!moves[event.key]) return

    event.preventDefault()
    onTime(clamp(moves[event.key]()))
  }

  return (
    <DomePanel open={open} side="right" title="Tonight" subtitle="Drag to move through the night" onClose={onClose}>
      <div className="dome-now">
        <strong>{clock(time, timeZone)}</strong>
        {dayLine && <span>{dayLine}</span>}
      </div>

      {/* RULER */}
      <div
        className="dome-ruler"
        role="slider"
        tabIndex={0}
        aria-label="Time on the dome"
        aria-valuetext={clock(time, timeZone)}
        aria-valuemin={range.start}
        aria-valuemax={range.end}
        aria-valuenow={clamp(time)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onKeyDown={key}
      >
        <svg width={hours * PX_PER_HOUR + 600} height="92" style={{ transform: `translateX(${-offset}px)` }} aria-hidden="true">
          {Array.from({ length: hours * 4 + 8 }, (_, i) => {
            const t = first + i * STEP
            const x = (t - range.start) / HOUR * PX_PER_HOUR
            const whole = localParts(new Date(t), timeZone).minute === 0

            return (
              <g key={t}>
                <rect x={x - 1} y={whole ? 50 : 60} width="2" height={whole ? 22 : 12} rx="1" fill={whole ? 'var(--mist)' : 'var(--raised)'} />
                {whole && <text x={x} y="88" textAnchor="middle" fill="var(--mist)" fontSize="12" fontWeight="800" fontFamily="Nunito, system-ui, sans-serif">{hourLabel(new Date(t), timeZone)}</text>}
              </g>
            )
          })}
          {marks.map((mark, i) => {
            const x = (mark.time - range.start) / HOUR * PX_PER_HOUR
            const y = i % 2 ? 36 : 16

            return (
              <g key={mark.key}>
                <circle cx={x} cy={y} r="6" fill={MARK_COLORS[mark.key]} />
                <text x={x + 11} y={y + 5} fill="var(--frost)" fontSize="13" fontWeight="800" fontFamily="Nunito, system-ui, sans-serif">{mark.label} {clock(mark.time, timeZone)}</text>
              </g>
            )
          })}
        </svg>
        <div className="dome-needle" />
      </div>

      {/* BUTTONS */}
      <div className="dome-ruler-buttons">
        <label className="dome-soft dome-date">
          Pick a date
          <DateInput value={dateValue(range.start, timeZone)} onChange={event => event.target.value && onDate(event.target.value)} />
        </label>
        <button className="dome-soft" type="button" aria-pressed={Boolean(playing)} onClick={onPlay}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
        <button className="dome-soft dome-yellow" type="button" onClick={onNow}>Now</button>
      </div>
    </DomePanel>
  )
}

export default NightRuler
