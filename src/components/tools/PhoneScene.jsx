import { PlanetIcon } from '../sky-icons/planets.jsx'



// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'
const CORNERS = 'M195 84V77H202 M230 77H237V84 M237 112V119H230 M202 119H195V112'

const SKY = [
  [22, 44, 1.3, 1],
  [58, 28, 0.9, 0.55],
  [96, 22, 1.6, 1],
  [40, 104, 1, 0.6],
  [142, 74, 1.2, 0.85],
  [104, 116, 0.9, 0.5],
  [152, 36, 1, 0.7],
  [20, 136, 0.8, 0.45],
  [128, 138, 0.8, 0.4],
  [204, 30, 1.3, 0.9],
  [252, 46, 0.9, 0.55],
  [288, 24, 1.6, 1],
  [304, 70, 1, 0.65],
  [280, 104, 1.3, 0.85],
  [306, 134, 0.8, 0.45],
]

const SCREEN = [
  [188, 76, 1.2, 0.4],
  [244, 74, 1, 0.3],
  [200, 124, 0.9, 0.25],
  [246, 128, 1.1, 0.35],
]



// STARS

function Stars({ list }) {
  return list.map(([x, y, r, opacity]) => (
    <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="var(--frost)" opacity={opacity} />
  ))
}



// PHONE SCENE

function PhoneScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={SKY} />
      <path d={TWINKLE} transform="translate(116 60)" fill="var(--star-warm)" />

      <circle cx="64" cy="64" r="15.6" fill="var(--jupiter)" opacity="0.12" />
      <circle cx="64" cy="64" r="9.2" fill="var(--jupiter)" opacity="0.24" />
      <circle cx="64" cy="64" r="4.6" fill="var(--jupiter)" />

      <path d="M0 160c46-18 98-22 150-12s104 6 170-14v66H0z" fill="var(--far-hills)" />
      <path d="M0 184c60-12 120-12 180-3s100 6 140-6v25H0z" fill="var(--snow)" />
      <path d={PINE} transform="translate(14 150) scale(0.42)" fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />

      <g transform="rotate(-8 216 208)">
        <rect x="170" y="58" width="92" height="150" rx="13" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
        <rect x="175" y="63" width="82" height="140" rx="9" fill="var(--zenith)" />
        <rect x="207" y="68" width="18" height="5" rx="2.5" fill="var(--high)" />
        <Stars list={SCREEN} />
        <g transform="translate(216 98) scale(1.28)"><PlanetIcon name="Jupiter" /></g>
        <path d={CORNERS} fill="none" stroke="var(--teal)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M200 156H232" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
        <path d="M208 163H224" stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
      </g>
    </svg>
  )
}

export default PhoneScene
