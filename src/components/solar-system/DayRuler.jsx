import { useRef } from 'react'
import { MAX_TIME, MIN_TIME, UNITS, fromWallClock, longDate, stepTime, wallClock } from '../../sky/solarWords.js'
import useSize from './useSize.js'



// TICKS

const SPACING = 14

export function ticksAround(time, unit, width, timeZone) {
  const ms = UNITS[unit].ms
  const half = width / 2
  const reach = (half / SPACING + 2) * ms
  const ticks = []
  const cursor = new Date(wallClock(time - reach, timeZone))

  if (unit === 'months') cursor.setUTCDate(1)
  if (unit === 'years') cursor.setUTCMonth(0, 1)
  cursor.setUTCHours(0, 0, 0, 0)

  while (fromWallClock(cursor.getTime(), timeZone) < time + reach && ticks.length < 400) {
    const t = fromWallClock(cursor.getTime(), timeZone)
    const major = unit === 'days' ? cursor.getUTCDate() === 1 : unit === 'months' ? cursor.getUTCMonth() === 0 : cursor.getUTCFullYear() % 10 === 0
    const text = unit === 'days'
      ? cursor.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' })
      : unit === 'months'
        ? String(cursor.getUTCFullYear())
        : `${cursor.getUTCFullYear()}s`

    ticks.push({ t, x: half + ((t - time) / ms) * SPACING, major, text })

    if (unit === 'days') cursor.setUTCDate(cursor.getUTCDate() + 1)
    if (unit === 'months') cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    if (unit === 'years') cursor.setUTCFullYear(cursor.getUTCFullYear() + 1)
  }

  return ticks
}



// KEYS

const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -10, PageUp: 10 }

export function rulerKey(key, time, unit, timeZone) {
  if (key === 'Home') return MIN_TIME
  if (key === 'End') return MAX_TIME
  if (STEPS[key]) return stepTime(time, unit, STEPS[key], timeZone)

  return null
}



// DAY RULER

function DayRuler({ time, unit, onTime, timeZone }) {
  const strip = useRef(null)
  const { width } = useSize(strip)
  const drag = useRef(null)
  const ticks = ticksAround(time, unit, width, timeZone)
  const half = width / 2

  function down(event) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, time }
  }

  function move(event) {
    if (!drag.current) return

    const dx = event.clientX - drag.current.x
    onTime(drag.current.time - (dx / SPACING) * UNITS[unit].ms)
  }

  function stop() {
    drag.current = null
  }

  function key(event) {
    const next = rulerKey(event.key, time, unit, timeZone)
    if (next === null) return

    event.preventDefault()
    onTime(next)
  }

  return (
    <div
      ref={strip}
      className="ruler"
      tabIndex="0"
      role="slider"
      aria-label="Date"
      aria-valuemin={MIN_TIME}
      aria-valuemax={MAX_TIME}
      aria-valuenow={Math.round(time)}
      aria-valuetext={longDate(time, timeZone)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={key}
    >
      <svg width={width} height="64" aria-hidden="true">
        {ticks.map(tick => (
          <g key={tick.t}>
            <line x1={tick.x} x2={tick.x} y1={tick.major ? 14 : 22} y2="44" className={tick.major ? 'tick major' : 'tick'} />
            {tick.major && <text x={tick.x} y="60" textAnchor="middle">{tick.text}</text>}
          </g>
        ))}

        <rect x={half - 2} y="6" width="4" height="44" rx="2" fill="var(--beak)" />
      </svg>
    </div>
  )
}

export default DayRuler
