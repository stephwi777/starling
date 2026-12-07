import { geoDistance, geoOrthographic, geoPath } from 'd3-geo'
import { useMemo, useRef, useState } from 'react'
import { auroraShapes, nightCircle } from '../../sky/auroraGrid.js'
import { viewLines } from '../../sky/auroraLines.js'
import { TOWNS } from '../../sky/auroraPlaces.js'
import { STEP_NAMES } from '../../sky/auroraWords.js'
import { globeLabel, homeRotation, readout } from './globeView.js'
import './Aurora.css'



// SETTINGS

const SIZE = 440
const STEP_OPACITY = [0.7, 0.9, 1, 1, 1]



// GLOBE

function AuroraGlobe({ grid, place, land, estimate, mid, advanced, updated, children }) {
  const hemisphere = place.latitude >= 0 ? 1 : -1
  const home = useMemo(() => homeRotation(place), [place])
  const [turn, setTurn] = useState({ from: home, rotate: home })
  const [spot, setSpot] = useState(null)
  const drag = useRef(null)
  const svg = useRef(null)
  const rotate = turn.from === home ? turn.rotate : home
  const setRotate = next => setTurn({ from: home, rotate: typeof next === 'function' ? next(rotate) : next })

  const shapes = useMemo(() => auroraShapes(grid), [grid])
  const lines = useMemo(() => viewLines(grid, hemisphere), [grid, hemisphere])
  const night = useMemo(() => nightCircle(mid), [mid])

  const projection = geoOrthographic().rotate(rotate).fitExtent([[24, 24], [SIZE - 24, SIZE - 24]], { type: 'Sphere' })
  const path = geoPath(projection)
  const center = [-rotate[0], -rotate[1]]
  const facing = point => geoDistance(point, center) < Math.PI / 2
  const here = projection([place.longitude, place.latitude])
  const turned = Math.abs(rotate[0] - home[0]) > 1 || Math.abs(rotate[1] - home[1]) > 1
  const shown = TOWNS.filter(town => facing([town.lon, town.lat]))

  function read(point) {
    if (point && facing(point)) setSpot(point)
  }

  function pointerDown(event) {
    drag.current = { x: event.clientX, y: event.clientY, rotate, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function pointerMove(event) {
    if (!drag.current) return
    const dx = event.clientX - drag.current.x
    const dy = event.clientY - drag.current.y
    if (Math.hypot(dx, dy) > 4) drag.current.moved = true
    if (drag.current.moved) setRotate([drag.current.rotate[0] + dx * 0.4, Math.max(-90, Math.min(90, drag.current.rotate[1] - dy * 0.4))])
  }

  function pointerUp(event) {
    if (drag.current && !drag.current.moved) {
      const box = svg.current.getBoundingClientRect()
      const x = (event.clientX - box.left) * SIZE / box.width
      const y = (event.clientY - box.top) * SIZE / box.height
      if (Math.hypot(x - SIZE / 2, y - SIZE / 2) <= projection.scale()) read(projection.invert([x, y]))
    }
    drag.current = null
  }

  function keyDown(event) {
    const moves = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }
    if (moves[event.key]) setRotate(current => [current[0] + moves[event.key][0], Math.max(-90, Math.min(90, current[1] + moves[event.key][1]))])
    else if (event.key === 'Enter' || event.key === ' ') read(center)
    else return
    event.preventDefault()
  }

  return (
    <div className="globe-box">
      <div className="globe-turn" tabIndex="0" role="group" aria-label="Aurora globe. Arrow keys turn it. Enter reads the middle." onKeyDown={keyDown}>
        <svg ref={svg} className="globe" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={globeLabel({ grid, lines, place, hemisphere, estimate })} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { drag.current = null }}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={projection.scale() + 12} fill="var(--raised)" />
          <path d={path({ type: 'Sphere' })} fill="var(--globe-ocean)" />
          <path d={path(land)} fill="var(--globe-land)" />
          <path d={path(night)} fill="var(--zenith)" opacity="0.5" />
          <g opacity={estimate ? 0.75 : 1}>
            {shapes.map((shape, i) => <path key={i} d={path(shape)} fill={`var(--aurora-${i + 1})`} opacity={STEP_OPACITY[i]} />)}
          </g>
          <path d={path(lines.camera)} fill="none" stroke="var(--meteor-rose)" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
          <path d={path(lines.eyes)} fill="none" stroke="var(--frost)" strokeWidth="2.5" strokeLinecap="round" />
          {shown.map((town, i) => {
            const [x, y] = projection([town.lon, town.lat])
            const crowded = shown.slice(0, i).some(other => geoDistance([other.lon, other.lat], [town.lon, town.lat]) * 6371 < 400)
            return (
              <g key={town.name}>
                <circle cx={x} cy={y} r="3" fill="var(--frost)" />
                {!crowded && <text className="globe-town" x={x + 7} y={y + 4}>{town.name}</text>}
              </g>
            )
          })}
          {facing([place.longitude, place.latitude]) && (
            <g>
              <circle cx={here[0]} cy={here[1]} r="9" fill="var(--zenith)" />
              <circle cx={here[0]} cy={here[1]} r="6" fill="var(--beak)" />
              <text className="globe-town" x={here[0] + 12} y={here[1] + 5}>You</text>
            </g>
          )}
        </svg>
      </div>

      {children && <div className="globe-time">{children}</div>}

      <div className="globe-readout-wrap">
        {estimate && <span className="globe-chip">Estimate</span>}
        <p className="globe-readout" aria-live="polite">{readout(grid, spot, { advanced, estimate })}</p>
      </div>
      <button type="button" className={`soft-button globe-home${turned ? '' : ' away'}`} onClick={() => setRotate(home)}>
        <i aria-hidden="true" />
        Turn back to me
      </button>

      <div className="globe-steps" aria-hidden="true">
        {STEP_NAMES.map((name, i) => (
          <div key={name}>
            <span style={{ background: `var(--aurora-${i + 1})`, opacity: STEP_OPACITY[i] }} />
            <small>{name}</small>
          </div>
        ))}
      </div>

      <ul className="globe-key">
        <li><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="0" y1="5" x2="30" y2="5" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" /></svg><span>Eyes</span></li>
        <li><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="2" y1="5" x2="28" y2="5" stroke="var(--meteor-rose)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" /></svg><span>Phone camera</span></li>
      </ul>

      <p className="globe-note">{estimate ? 'This ring is Starling’s estimate from NOAA’s storm forecast.' : `NOAA’s forecast for ${updated}.`} The two lines are Starling’s estimates.</p>
    </div>
  )
}



// WAITING

export function WaitingGlobe({ place, land, children }) {
  const projection = geoOrthographic().rotate(homeRotation(place)).fitExtent([[24, 24], [SIZE - 24, SIZE - 24]], { type: 'Sphere' })
  const path = geoPath(projection)
  const here = projection([place.longitude, place.latitude])

  return (
    <div className="globe-waiting">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Globe with ${place.name} marked. The aurora appears here when NOAA answers.`}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={projection.scale() + 12} fill="var(--raised)" />
        <path d={path({ type: 'Sphere' })} fill="var(--globe-ocean)" />
        <path d={path(land)} fill="var(--globe-land)" />
        <circle cx={here[0]} cy={here[1]} r="9" fill="var(--zenith)" />
        <circle cx={here[0]} cy={here[1]} r="6" fill="var(--beak)" />
        <text className="globe-town" x={here[0] + 12} y={here[1] + 5}>You</text>
      </svg>
      <p className="aurora-line" role="status">{children}</p>
    </div>
  )
}

export default AuroraGlobe
