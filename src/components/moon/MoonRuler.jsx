import { useEffect, useMemo, useRef, useState } from 'react'
import { rulerLabel } from '../../sky/moonNights.js'
import useTabRing from '../panel/useTabRing.js'
import useNotchWheel from './useNotchWheel.js'



// SETTINGS

const GAP = 10
const NOTCH_GLIDE = 140
const NIGHT_GLIDE = 250
const COAST_MS = 120
const COAST_MAX = 4



// MOTION

function motionOff() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('still')
}



// TICKS

function Ticks({ notches, nights, tonightNight, timeZone, nowWord }) {
  return (
    <>
      {notches.map((notch, i) => {
        const tall = notch.kind === 'noon' ? 28 : notch.kind === 'midnight' ? 22 : 18
        const opacity = notch.kind === 'noon' ? 0.8 : notch.kind === 'midnight' ? 0.5 : 0.32

        return <rect key={i} x={i * GAP - 1} y={(28 - tall) / 2} width="2" height={tall} rx="1" fill={notch.kind === 'noon' ? 'var(--frost)' : 'var(--mist)'} opacity={opacity} />
      })}

      {notches.map((notch, i) => notch.kind === 'midnight' && (
        <text key={`label-${i}`} x={i * GAP} y="46" textAnchor="middle" className={notch.night === tonightNight ? 'tonight' : undefined}>
          {notch.night === tonightNight ? nowWord : rulerLabel(nights[notch.night], false, timeZone)}
        </text>
      ))}
    </>
  )
}



// RULER

function MoonRuler({ ref, notches, nights, tonightNight, index, glide, timeZone, valueText, label = 'Choose a night and time', nowWord = 'Tonight', onMove, onStep, onNight, onHome }) {
  const own = useRef(null)
  const ruler = ref ?? own
  const shown = useRef(index)
  const [position, setPosition] = useState(index)
  const [drag, setDrag] = useState(null)
  const trail = useRef([])
  const ring = useTabRing()
  const last = notches.length - 1
  const ticks = useMemo(() => <Ticks notches={notches} nights={nights} tonightNight={tonightNight} timeZone={timeZone} nowWord={nowWord} />, [notches, nights, tonightNight, timeZone, nowWord])

  useNotchWheel(ruler, onStep)

  useEffect(() => {
    if (drag) return

    const from = shown.current

    if (!glide || from === index || motionOff()) {
      shown.current = index
      setPosition(index)
      return
    }

    const duration = Math.abs(index - from) > 1.5 ? NIGHT_GLIDE : NOTCH_GLIDE
    const began = performance.now()
    let frame

    const step = now => {
      const k = Math.min(1, (now - began) / duration)

      shown.current = from + (index - from) * (1 - (1 - k) ** 3)
      setPosition(shown.current)

      if (k < 1) frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)

    return () => cancelAnimationFrame(frame)
  }, [index, glide, drag])

  function keyDown(event) {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    const week = { PageUp: 7, PageDown: -7 }[event.key]

    if (week) {
      event.preventDefault()
      onNight(week)
    }

    if (event.key === 'Home') {
      event.preventDefault()
      onHome()
    }

    if (!direction) return

    event.preventDefault()

    if (event.shiftKey) onStep(direction)
    else onNight(direction)
  }

  function pointerDown(event) {
    ruler.current.setPointerCapture(event.pointerId)
    setDrag({ x: event.clientX, from: shown.current })
    trail.current = [{ x: event.clientX, t: event.timeStamp }]
  }

  function pointerMove(event) {
    if (!drag) return

    const next = Math.max(0, Math.min(last, drag.from - (event.clientX - drag.x) / GAP))

    trail.current = [...trail.current, { x: event.clientX, t: event.timeStamp }].filter(point => event.timeStamp - point.t < 100)

    shown.current = next
    setPosition(next)

    if (Math.round(next) !== index) onMove(Math.round(next), false)
  }

  function pointerUp() {
    if (!drag) return

    const first = trail.current[0]
    const end = trail.current.at(-1)
    const speed = first && end.t > first.t ? -(end.x - first.x) / GAP / (end.t - first.t) : 0
    const coast = motionOff() ? 0 : Math.max(-COAST_MAX, Math.min(COAST_MAX, speed * COAST_MS))

    setDrag(null)
    onMove(Math.round(Math.max(0, Math.min(last, shown.current + coast))), true)
  }

  return (
    <div
      ref={ruler}
      className={`moon-ruler${drag ? ' dragging' : ''}`}
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={index}
      aria-valuetext={valueText}
      {...ring}
      onKeyDown={keyDown}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={pointerUp}
      onPointerCancel={pointerUp}
    >
      <i className="moon-pointer" aria-hidden="true" />

      <div className="moon-track" aria-hidden="true">
        <svg className="moon-strip" width={notches.length * GAP} height="52" style={{ transform: `translateX(${-position * GAP}px)` }}>
          {ticks}
        </svg>
      </div>
    </div>
  )
}

export default MoonRuler
