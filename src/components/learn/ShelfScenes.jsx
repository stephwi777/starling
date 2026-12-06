import { useId } from 'react'
import { SmallPine, TallPine } from '../sky/Ground.jsx'
import { MoonShape } from '../tonight/Icons.jsx'
import { Earth } from '../ui/icons.jsx'



// PARTS

const STARS = [[22, 26, 1], [64, 14, 1.4], [108, 44, 0.9], [150, 18, 1], [206, 34, 1.5], [254, 12, 1], [292, 50, 0.9], [36, 70, 0.9], [184, 80, 0.8], [280, 92, 1]]

function Stars() {
  return STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="var(--frost)" opacity={r > 1.2 ? 0.9 : 0.55} />)
}

function Art({ children, fill }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="180" fill={fill} />
      {children}
    </svg>
  )
}

function Tall({ x, y, height }) {
  const s = height / 86

  return <g transform={`translate(${x - 30 * s} ${y - 84 * s}) scale(${s})`}><TallPine color="var(--wing)" /></g>
}

function Small({ x, y, height }) {
  const s = height / 25

  return <g transform={`translate(${x} ${y - 13.5 * s}) scale(${s})`}><SmallPine color="var(--wing)" /></g>
}



// ELEVATOR

function Cabin({ x, y }) {
  return (
    <g className="shelf-pod" transform={`translate(${x} ${y})`}>
      <path d="M0 -150 V-36" stroke="var(--mist)" strokeWidth="2.5" />
      <rect x="-5" y="-38" width="10" height="6" rx="1.5" fill="var(--bronze)" />
      <path
        d="M-19 -28 H19 A3 3 0 0 1 22 -25 V25 A3 3 0 0 1 19 28 H-19 A3 3 0 0 1 -22 25 V-25 A3 3 0 0 1 -19 -28 Z M-15 -21 V20 H15 V-21 Z"
        fill="var(--beak)"
        fillRule="evenodd"
      />
      <path d="M-15 6 H15" stroke="var(--bronze)" strokeWidth="2.5" />
      <rect x="-26" y="-34" width="52" height="7" rx="2" fill="var(--bronze)" />
      <rect x="-26" y="26" width="52" height="6" rx="2" fill="var(--bronze)" />
    </g>
  )
}

export function ElevatorScene() {
  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      <circle cx="250" cy="48" r="46" fill="var(--moon)" opacity="0.08" />
      <g transform="translate(250 48)">
        <MoonShape angle={150} r={32} />
        <g fill="var(--crater)">
          <circle cx="10" cy="-12" r="5" />
          <circle cx="18" cy="10" r="3.5" />
          <circle cx="2" cy="18" r="2.5" />
        </g>
      </g>

      <g className="shelf-speed" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.45">
        <path d="M102 112 V126" />
        <path d="M122 112 V126" />
        <path d="M112 118 V138" />
      </g>
      <Cabin x={112} y={72} />

      <path d="M0 150 C80 134 240 134 320 150 V180 H0 Z" fill="var(--snow)" />
      <Tall x={42} y={157} height={36} />
      <Small x={66} y={157} height={22} />
      <Tall x={250} y={156} height={40} />
      <Small x={278} y={159} height={24} />
    </Art>
  )
}



// SATURN FLYBY

function Probe({ x, y, angle }) {
  return (
    <g className="shelf-probe" transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d="M6 0 H34" stroke="var(--mist)" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="30" y="-4" width="9" height="8" rx="2" fill="var(--mist)" />
      <path d="M-4 -8 L-4 -22" stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" />
      <rect x="-6" y="-6" width="14" height="12" rx="3" fill="var(--star-blue)" />
      <circle cx="-14" r="14" fill="var(--frost)" />
      <circle cx="-14" r="5" fill="var(--star-blue)" />
    </g>
  )
}

export function OrbitScene() {
  const id = useId().replace(/[^\w-]/g, '')

  return (
    <Art fill="var(--horizon)">
      <Stars />
      <path d="M214 66 C176 84 150 30 96 24" fill="none" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 8" opacity="0.7" />

      <g transform="translate(104 116) rotate(-16)">
        <path d="M-72 0 A72 18 0 0 1 72 0" fill="none" stroke="var(--bronze)" strokeWidth="8" />
        <path d="M-58 0 A58 13 0 0 1 58 0" fill="none" stroke="var(--crater)" strokeWidth="3" opacity="0.8" />
        <clipPath id={id}><circle r="38" /></clipPath>
        <g clipPath={`url(#${id})`}>
          <circle r="38" fill="var(--saturn)" />
          <rect x="-40" y="-20" width="80" height="7" fill="var(--jupiter)" />
          <rect x="-40" y="2" width="80" height="10" fill="var(--bronze)" opacity="0.45" />
        </g>
        <path d="M-72 0 A72 18 0 0 0 72 0" fill="none" stroke="var(--bronze)" strokeWidth="8" />
        <path d="M-58 0 A58 13 0 0 0 58 0" fill="none" stroke="var(--crater)" strokeWidth="3" opacity="0.8" />
      </g>

      <circle cx="196" cy="148" r="6" fill="var(--bronze)" />
      <Probe x={238} y={58} angle={-24} />
    </Art>
  )
}



// GALAXY

const SPIRAL = { size: 6, growth: 0.4, start: 1.6, end: 6.42, width: 6.5, tilt: 0.46 }

function spiralPoint(t, phase) {
  const r = SPIRAL.size * Math.exp(SPIRAL.growth * t)

  return [r * Math.cos(t + phase), r * Math.sin(t + phase) * SPIRAL.tilt]
}

function spiralArm(phase) {
  const left = []
  const right = []

  for (let t = SPIRAL.start; t <= SPIRAL.end; t += 0.08) {
    const [x, y] = spiralPoint(t, phase)
    const [nx, ny] = spiralPoint(t + 0.01, phase)
    const length = Math.hypot(nx - x, ny - y)
    const along = (t - SPIRAL.start) / (SPIRAL.end - SPIRAL.start)
    const half = (SPIRAL.width / 2) * Math.sin(Math.PI * along) ** 0.6
    const ox = (-(ny - y) / length) * half
    const oy = ((nx - x) / length) * half

    left.push(`${(x + ox).toFixed(1)} ${(y + oy).toFixed(1)}`)
    right.unshift(`${(x - ox).toFixed(1)} ${(y - oy).toFixed(1)}`)
  }

  return `M${left.join(' L')} L${right.join(' L')} Z`
}

const ARMS = [spiralArm(0), spiralArm(Math.PI)]

export function GalaxyScene() {
  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />

      <g transform="translate(116 88) rotate(-18)">
        <ellipse rx="79" ry="33" fill="var(--neptune)" opacity="0.4" />
        <ellipse rx="61" ry="25" fill="var(--meteor-lilac)" opacity="0.75" />
        <ellipse rx="38" ry="16" fill="var(--meteor-rose)" />
        <g fill="color-mix(in srgb, var(--snow) 65%, var(--frost))" opacity="0.9">
          {ARMS.map(d => <path key={d} d={d} />)}
        </g>
        <ellipse rx="18" ry="9.6" fill="var(--star-cream)" />
      </g>

      <g className="shelf-lens">
        <path d="M248 132 L272 156" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="222" cy="106" r="31" fill="none" stroke="var(--beak)" strokeWidth="9" />
        <path d="M206 92 A20 20 0 0 1 220 84" fill="none" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
    </Art>
  )
}



// BOOKS AND A SHOW

export function BookScene() {
  return (
    <Art fill="var(--raised)">
      <rect y="146" width="320" height="34" fill="var(--horizon)" />

      <rect x="38" y="122" width="108" height="24" rx="5" fill="var(--teal)" />
      <rect x="134" y="126" width="8" height="16" rx="2" fill="var(--star-cream)" />
      <path d="M62 134 H96" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      <rect x="50" y="98" width="92" height="24" rx="5" fill="var(--lilac)" />
      <rect x="130" y="102" width="8" height="16" rx="2" fill="var(--star-cream)" />
      <rect x="44" y="74" width="98" height="24" rx="5" fill="var(--beak)" />
      <rect x="130" y="78" width="8" height="16" rx="2" fill="var(--star-cream)" />
      <path d="M58 86 H82" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" opacity="0.3" />

      <rect x="226" y="132" width="14" height="16" fill="var(--ink)" />
      <rect x="206" y="144" width="54" height="6" rx="3" fill="var(--ink)" />
      <rect x="170" y="44" width="126" height="92" rx="14" fill="var(--ink)" />
      <rect x="178" y="52" width="110" height="76" rx="8" fill="var(--moonlit-middle)" />
      <g className="shelf-earth"><Earth x={233} y={82} r={20} /></g>

      <path d="M186 110 L196 116 L186 122 Z" fill="var(--teal)" />
      <rect x="204" y="114" width="74" height="4" rx="2" fill="var(--far-hills)" />
      <rect className="shelf-progress" x="204" y="114" width="28" height="4" rx="2" fill="var(--teal)" />
      <circle className="shelf-scrub" cx="232" cy="116" r="4.5" fill="var(--frost)" />
    </Art>
  )
}
