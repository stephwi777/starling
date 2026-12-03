import { useEffect, useMemo, useRef, useState } from 'react'
import { PlanetIcon } from '../sky-icons/planets.jsx'
import { BODIES, bodiesShown } from '../../sky/solarBodies.js'
import { fitScale, helio, project, sampleOrbit, squeeze } from '../../sky/solarSystem.js'
import { crowd, openZoom } from './modelLayout.js'
import { HOME, flyFrame } from './flight.js'
import { TAP, nearestPlanet, tapAction, wheelZoom } from './modelInput.js'
import useSize from './useSize.js'
import './SolarSystem.css'



// SETTINGS

const STARS = Array.from({ length: 70 }, (_, i) => {
  const seed = Math.sin(i * 91.7) * 10000

  return { x: seed - Math.floor(seed), y: Math.abs(Math.sin(i * 12.9)), r: i % 7 === 0 ? 1.3 : 0.8 }
})

const BELT = Array.from({ length: 240 }, (_, i) => {
  const angle = (Math.abs(Math.sin(i * 47.3) * 10000) % 1) * Math.PI * 2
  const distance = 2.2 + (Math.abs(Math.sin(i * 13.1) * 1000) % 1.1)
  const z = ((Math.abs(Math.sin(i * 7.7) * 1000) % 1) - 0.5) * 0.12

  return { x: distance * Math.cos(angle), y: distance * Math.sin(angle), z, r: i % 5 === 0 ? 1.3 : 0.9 }
})

const WIDE = 520
const COLUMN = 64

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

function zoomBy(factor) {
  return view => ({ ...view, zoom: clamp(view.zoom * factor, 0.6, 60) })
}

const KEYS = {
  ArrowLeft: view => ({ ...view, turn: view.turn - 10 }),
  ArrowRight: view => ({ ...view, turn: view.turn + 10 }),
  ArrowUp: view => ({ ...view, tilt: clamp(view.tilt + 8, 0, 88) }),
  ArrowDown: view => ({ ...view, tilt: clamp(view.tilt - 8, 0, 88) }),
  '+': zoomBy(1.25),
  '=': zoomBy(1.25),
  '-': zoomBy(1 / 1.25),
}



// MODEL

function SolarModel({ time, view, onView, power, real, pick, onPick, label, fly = HOME, children }) {
  const box = useRef(null)
  const picture = useRef(null)
  const { width, height } = useSize(box)
  const pointers = useRef(new Map())
  const moved = useRef(0)
  const pressed = useRef(null)
  const startTime = useRef(time)
  const [hinted, setHinted] = useState(true)
  const orbits = useMemo(() => BODIES.map(body => sampleOrbit(body, startTime.current)), [])

  const bodies = bodiesShown(real)
  const inset = width >= WIDE ? COLUMN : 0
  const frame = flyFrame(fly, name => project(squeeze(helio(name, time), power), view, 1, { x: 0, y: 0 }))
  const scale = fitScale({ width: width - inset, height, tilt: view.tilt, zoom: view.zoom * frame.zoom, power, showPluto: real })
  const center = { x: (width - inset) / 2 - frame.look.x * scale, y: height / 2 - frame.look.y * scale }
  const at = point => project(squeeze(point, power), view, scale, center)
  const sun = at({ x: 0, y: 0, z: 0 })
  const sunSize = Math.max(10, Math.min(width, height) * 0.03) * frame.all

  const places = bodies.map(body => {
    const spot = helio(body.name, time)

    return { ...body, real: spot, ...at(spot) }
  })

  const { kept, knot } = crowd(places, scale, power)

  const paths = bodies.map(body => {
    const points = orbits[BODIES.indexOf(body)].map(at)

    return { name: body.name, color: body.color, d: `M${points.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z` }
  })

  const iconScale = clamp(width / 560, 1, 1.6)
  const spots = kept.map(place => ({ name: place.name, x: place.x, y: place.y, size: 11 * iconScale * frame.grow(place.name) }))
  const behind = kept.filter(place => place.depth < 0).sort((a, b) => a.depth - b.depth)
  const front = kept.filter(place => place.depth >= 0).sort((a, b) => a.depth - b.depth)


  useEffect(() => {
    const svg = picture.current

    function wheel(event) {
      if (document.activeElement !== svg) return
      event.preventDefault()
      setHinted(false)
      onView(view => ({ ...view, zoom: wheelZoom(view.zoom, event.deltaY, event.deltaMode) }))
    }

    svg.addEventListener('wheel', wheel, { passive: false })

    return () => svg.removeEventListener('wheel', wheel)
  }, [onView])


  function down(event) {
    const area = picture.current.getBoundingClientRect()
    pressed.current = event.target.closest('[data-pick="knot"]') ? 'knot' : nearestPlanet(spots, { x: event.clientX - area.left, y: event.clientY - area.top })
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    moved.current = 0
  }

  function move(event) {
    const last = pointers.current.get(event.pointerId)
    if (!last) return

    const dx = event.clientX - last.x
    const dy = event.clientY - last.y
    moved.current += Math.abs(dx) + Math.abs(dy)
    if (moved.current > TAP) setHinted(false)

    if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)[1]
      const before = Math.hypot(last.x - other.x, last.y - other.y)
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y)
      onView(v => ({ ...v, tilt: clamp(v.tilt - dy / 4, 0, 88), zoom: clamp(v.zoom * (after / before), 0.6, 60) }))
    } else if (event.pointerType === 'touch') {
      onView(v => ({ ...v, turn: v.turn + dx / 3 }))
    } else {
      onView(v => ({ ...v, turn: v.turn + dx / 3, tilt: clamp(v.tilt - dy / 3, 0, 88) }))
    }

    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function up(event) {
    pointers.current.delete(event.pointerId)

    const action = tapAction(pressed.current, moved.current)
    pressed.current = null

    if (action?.zoom) onView(zoomBy(Math.max(action.zoom, openZoom(scale, power))))
    if (action?.pick) onPick(action.pick)
  }

  function cancel(event) {
    pointers.current.delete(event.pointerId)
    pressed.current = null
  }

  function key(event) {
    if (!KEYS[event.key]) return
    event.preventDefault()
    onView(KEYS[event.key])
  }


  function planet(place) {
    const grow = frame.grow(place.name)

    return (
      <g key={place.name} transform={`translate(${place.x} ${place.y})`} data-pick={place.name} className="planet">
        <circle r={22 * grow} fill="transparent" />
        {place.name === pick && <circle r={15 * iconScale * grow} className="pick-ring" />}
        <g transform={`scale(${iconScale * grow})`}><PlanetIcon name={place.name} /></g>
      </g>
    )
  }


  return (
    <div className="solar-model" ref={box}>
      <svg
        ref={picture}
        viewBox={`0 0 ${width} ${height}`}
        tabIndex="0"
        role="img"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onKeyDown={key}
      >
        <defs>
          <radialGradient id="sun-glow">
            <stop offset="0" stopColor="var(--beak)" stopOpacity="0.45" />
            <stop offset="0.45" stopColor="var(--bronze)" stopOpacity="0.14" />
            <stop offset="1" stopColor="var(--bronze)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g aria-hidden="true">
          {STARS.map((star, i) => <circle key={i} cx={star.x * width} cy={star.y * height} r={star.r} fill="var(--star-blue)" opacity="0.5" />)}

          {BELT.map((rock, i) => {
            const spot = at(rock)
            return <circle key={i} cx={spot.x} cy={spot.y} r={rock.r} className="rock" />
          })}

          {paths.map(path => <path key={path.name} d={path.d} className={path.name === pick ? 'orbit picked' : 'orbit'} style={{ '--orbit': path.color }} />)}

          {behind.map(planet)}

          <circle cx={sun.x} cy={sun.y} r={sunSize * 4.2} fill="url(#sun-glow)" />
          <circle cx={sun.x} cy={sun.y} r={sunSize} fill="var(--beak)" />

          {front.map(planet)}

          {knot.length > 1 && (
            <g transform={`translate(${sun.x} ${sun.y - sunSize - 26})`} data-pick="knot" className="planet">
              <rect x="-62" y="-20" width="124" height="44" rx="22" fill="transparent" />
              <rect x="-58" y="-15" width="116" height="30" rx="15" className="knot" />
              <text y="5" textAnchor="middle" className="name">Inner planets</text>
            </g>
          )}
        </g>
      </svg>

      <p className={hinted ? 'solar-hint' : 'solar-hint gone'} aria-hidden="true">Drag to turn · Scroll or pinch to zoom</p>

      {children}
    </div>
  )
}

export default SolarModel
