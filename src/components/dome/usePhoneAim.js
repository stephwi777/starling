import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addSample, isSettling, isShaky, steadyBadge } from '../../sky/dome/compassTrust.js'
import { declination } from '../../sky/dome/declination.js'
import { aimVectors, fusedReading, QUICK_SETTLE, screenAngle, settleYaw, smoothAim, SMOOTHING, STEADY_SPEED, viewFromAim, YAW_SETTLE, yawGap } from '../../sky/dome/phoneAim.js'
import { keepAwake, listenToMotion } from './phoneSensors.js'



// SETTINGS

const MOVED = 0.05
const GYRO_STALE = 500
const CAUGHT_UP = 1

const EMPTY = { view: null, shaky: false }



// HELPERS

function angleGap(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}

function turnSpeed(a, b, seconds) {
  if (!a || !seconds) return Infinity

  const dot = a.forward[0] * b.forward[0] + a.forward[1] * b.forward[1] + a.forward[2] * b.forward[2]

  return Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI / seconds
}

function moved(a, b) {
  if (!a) return true

  return angleGap(a.az, b.az) > MOVED || Math.abs(a.alt - b.alt) > MOVED || angleGap(a.roll, b.roll) > MOVED || a.fov !== b.fov
}



// HOOK

export function usePhoneAim({ on, place, fov, offset }) {
  const [state, setState] = useState(EMPTY)
  const reading = useRef(null)
  const gyro = useRef(null)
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
    let yaw = null
    let gaps = []
    let catchUp = false
    let lastAim = null
    let lastTime = 0
    let samples = []
    let shakyUntil = 0
    let shown = null
    let shakyShown = false
    let frame = 0

    const stopListening = listenToMotion(window, next => { reading.current = next }, next => { gyro.current = { ...next, at: performance.now() } })
    const stopAwake = keepAwake(navigator, document)

    function tick(now) {
      frame = requestAnimationFrame(tick)

      const current = reading.current

      if (!current) return

      const { fov: nowFov, offset: nowOffset } = latest.current
      const screen = screenAngle(window)
      const steadying = gyro.current && now - gyro.current.at < GYRO_STALE ? gyro.current : null
      const seconds = lastTime ? (now - lastTime) / 1000 : 0
      let best = current
      let settling = false

      if (steadying) {
        const gyroAim = aimVectors({ ...steadying, heading: 360 - steadying.alpha }, screen)

        const target = yawGap(current, steadying)
        const steady = turnSpeed(lastAim, gyroAim, seconds) < STEADY_SPEED

        gaps = steady ? addSample(gaps, { t: now, az: target, alt: 0 }) : []
        settling = isSettling(gaps)

        if (settling) catchUp = true
        if (yaw != null && Math.abs(((target - yaw + 540) % 360) - 180) < CAUGHT_UP) catchUp = false

        yaw = settleYaw(yaw, target, seconds, steady && !settling, catchUp ? QUICK_SETTLE : YAW_SETTLE)
        lastAim = gyroAim
        best = fusedReading(steadying, yaw, current)
      } else {
        yaw = null
        lastAim = null
        gaps = []
        catchUp = false
      }

      lastTime = now

      const compassView = viewFromAim(aimVectors(current, screen, magnetic), nowFov)
      const aim = aimVectors({ ...best, heading: best.heading + (nowOffset || 0) }, screen, magnetic)
      const unsmoothed = viewFromAim(aim, nowFov)

      raw.current = { az: unsmoothed.az, alt: unsmoothed.alt }
      samples = addSample(samples, { t: now, az: compassView.az, alt: compassView.alt })

      const badge = steadyBadge(isShaky(samples, current.accuracy) || settling, shakyUntil, now)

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
      gyro.current = null
      raw.current = null
      setState(EMPTY)
    }
  }, [on, magnetic])

  const rawNow = useCallback(() => raw.current, [])

  return { view: state.view, shaky: state.shaky, rawNow }
}


export default usePhoneAim
