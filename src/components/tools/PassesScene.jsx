import { useEffect, useRef } from 'react'
import { motionAllowed } from '../passes/useMotion.js'



// SETTINGS

const ARC = 'M30 128 Q150 14 270 112'
const STARS = [[30, 40], [70, 20], [260, 50], [230, 22], [120, 70]]

const START_DISTANCE = '3%'
const REST_DISTANCE = '63.68%'
const EXIT_DISTANCE = '114%'

const ENTER_TRANSITION = 'offset-distance 6.5s cubic-bezier(0.1, 0.7, 0.1, 1), opacity 0.2s ease-out'
const EXIT_TRANSITION = 'offset-distance 1.4s ease-in, opacity 0.5s ease-in 0.8s'
const REAPPEAR_TRANSITION = 'opacity 1.1s ease-in'
const REAPPEAR_DELAY = 1300



// FLIGHT
//
// Riding offset-path keeps the station exactly on the dashed arc at every
// point, instead of approximating it with a few hand-picked transforms.
// A plain transition carries each leg, its timing swapped right before the
// target changes, so hovering off always continues from wherever the
// station actually is instead of jumping back to a fixed frame first. A
// short while after it flies off, it quietly fades back in at rest, the
// same spot it first shows up in when the page loads.

function useFlight(hovering) {
  const groupRef = useRef(null)
  const flownRef = useRef(false)
  const reappearRef = useRef(null)

  useEffect(() => {
    const el = groupRef.current

    if (!el || !motionAllowed()) return

    clearTimeout(reappearRef.current)

    if (hovering) {
      flownRef.current = true
      el.style.transition = 'none'
      el.style.offsetDistance = START_DISTANCE
      el.style.opacity = '0'
      void el.getBoundingClientRect()
      el.style.transition = ENTER_TRANSITION
      el.style.offsetDistance = REST_DISTANCE
      el.style.opacity = '1'
    } else if (flownRef.current) {
      flownRef.current = false
      el.style.transition = EXIT_TRANSITION
      el.style.offsetDistance = EXIT_DISTANCE
      el.style.opacity = '0'

      reappearRef.current = setTimeout(() => {
        el.style.transition = 'none'
        el.style.offsetDistance = REST_DISTANCE
        void el.getBoundingClientRect()
        el.style.transition = REAPPEAR_TRANSITION
        el.style.opacity = '1'
      }, REAPPEAR_DELAY)
    }
  }, [hovering])

  useEffect(() => () => clearTimeout(reappearRef.current), [])

  return groupRef
}



// STATION

function Station() {
  return (
    <>
      <rect x="-30" y="-14" width="14" height="30" rx="2.5" fill="var(--bronze)" />
      <rect x="16" y="-14" width="14" height="30" rx="2.5" fill="var(--bronze)" />
      <rect x="-16" y="-1" width="32" height="4" rx="2" fill="var(--frost)" />
      <rect x="-7" y="-6" width="14" height="14" rx="4" fill="var(--frost)" />
    </>
  )
}



// PASSES SCENE

function PassesScene({ hovering }) {
  const stationRef = useFlight(hovering)

  return (
    <svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="170" fill="var(--zenith)" />
      {STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="var(--frost)" opacity="0.7" />)}
      <path d={ARC} stroke="var(--frost)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" fill="none" opacity="0.55" />
      <g ref={stationRef} className="passes-station"><Station /></g>
      <path d="M0 136 C 60 112, 110 150, 170 128 S 260 112, 300 130 V170 H0 Z" fill="var(--far-hills)" />
      <path d="M0 152 C 70 138, 120 160, 190 146 S 270 144, 300 150 V170 H0 Z" fill="var(--snow)" />
    </svg>
  )
}

export default PassesScene
