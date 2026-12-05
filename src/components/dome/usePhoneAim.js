import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addSample, isShaky, steadyBadge } from '../../sky/dome/compassTrust.js'
import { declination } from '../../sky/dome/declination.js'
import { aimVectors, screenAngle, smoothAim, SMOOTHING, viewFromAim } from '../../sky/dome/phoneAim.js'
import { keepAwake, listenToMotion } from './phoneSensors.js'



// SETTINGS

const MOVED = 0.05

const EMPTY = { view: null, shaky: false }



// HELPERS

function angleGap(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}

function moved(a, b) {
  if (!a) return true

  return angleGap(a.az, b.az) > MOVED || Math.abs(a.alt - b.alt) > MOVED || angleGap(a.roll, b.roll) > MOVED || a.fov !== b.fov
}



// HOOK

export function usePhoneAim({ on, place, fov, offset }) {
  const [state, setState] = useState(EMPTY)
  const reading = useRef(null)
  const raw = useRef(null)
  const latest = useRef({ fov, offset })

  latest.current = { fov, offset }

  const magnetic = useMemo(
    () => (place ? declination(place.latitude, place.longitude, new Date()) : 0),
    [place?.latitude, place?.longitude],
  )

  useEffect(() => {
    if (!on) return undefined

    let smoothed = null
    let samples = []
    let shakyUntil = 0
    let shown = null
    let shakyShown = false
    let frame = 0

    const stopListening = listenToMotion(window, next => { reading.current = next })
    const stopAwake = keepAwake(navigator, document)

    function tick(now) {
      frame = requestAnimationFrame(tick)

      const current = reading.current

      if (!current) return

      const { fov: nowFov, offset: nowOffset } = latest.current
      const adjusted = { ...current, heading: current.heading + (nowOffset || 0) }
      const aim = aimVectors(adjusted, screenAngle(window), magnetic)
      const unsmoothed = viewFromAim(aim, nowFov)

      raw.current = { az: unsmoothed.az, alt: unsmoothed.alt }
      samples = addSample(samples, { t: now, az: unsmoothed.az, alt: unsmoothed.alt })

      const badge = steadyBadge(isShaky(samples, current.accuracy), shakyUntil, now)

      shakyUntil = badge.shakyUntil
      smoothed = smoothAim(smoothed, aim, SMOOTHING)

      const view = viewFromAim(smoothed, nowFov)

      if (moved(shown, view) || badge.shaky !== shakyShown) {
        shown = view
        shakyShown = badge.shaky
        setState({ view, shaky: badge.shaky })
      }
    }

    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      stopListening()
      stopAwake()
      reading.current = null
      raw.current = null
      setState(EMPTY)
    }
  }, [on, magnetic])

  const rawNow = useCallback(() => raw.current, [])

  return { view: state.view, shaky: state.shaky, rawNow }
}


export default usePhoneAim
