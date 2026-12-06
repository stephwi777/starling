import { useId } from 'react'
import { PlanetIcon } from '../sky-icons/planets.jsx'



// SHAPES

const SHAPE = [[95, 67.4, 2], [109.5, 79.3, 1.6], [124, 70, 2], [138.5, 80.6, 1.6], [153, 64.8, 2]]
const SHAPE_LINE = 'M95 67.4L109.5 79.3L124 70L138.5 80.6L153 64.8'
const CORNERS = 'M188 73V66H195 M213 66H220V73 M220 91V98H213 M195 98H188V91'
const STARS = [[92, 52, 1], [236, 50, 1.1], [124, 104, 0.9], [200, 60, 0.9]]



// DOME SCENE

function DomeScene() {
  const screen = useId()

  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />

      <path d="M150 146 L146 166 H174 L170 146 Z" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M126 168 H194" stroke="var(--lilac)" strokeWidth="4" strokeLinecap="round" />
      <rect x="62" y="26" width="196" height="120" rx="12" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <rect x="70" y="34" width="180" height="104" rx="6" fill="var(--zenith)" />

      <defs><clipPath id={screen}><rect x="70" y="34" width="180" height="104" rx="6" /></clipPath></defs>
      <g clipPath={`url(#${screen})`}>
        {STARS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="var(--frost)" opacity="0.5" />)}
        <g className="dome-shape">
          <path d={SHAPE_LINE} fill="none" stroke="var(--teal)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          {SHAPE.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="var(--frost)" />)}
        </g>
        <g transform="translate(204 82) scale(0.96)"><PlanetIcon name="Jupiter" /></g>
        <path className="finder-corners" d={CORNERS} fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M60 140 Q160 104 260 140" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.8" />
      </g>
    </svg>
  )
}

export default DomeScene
