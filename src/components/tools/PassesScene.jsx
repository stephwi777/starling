import { useMotion } from '../passes/useMotion.js'



// SETTINGS

const ARC = 'M30 128 Q150 14 270 112'
const STARS = [[30, 40], [70, 20], [260, 50], [230, 22], [120, 70]]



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

function PassesScene() {
  const motion = useMotion()

  return (
    <svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="170" fill="var(--zenith)" />
      {STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="var(--frost)" opacity="0.7" />)}
      <path d={ARC} stroke="var(--frost)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" fill="none" opacity="0.55" />
      {motion
        ? <g><Station /><animateMotion dur="2.4s" path={ARC} rotate="auto" keyPoints="0.08;0.6368" keyTimes="0;1" calcMode="linear" fill="freeze" /></g>
        : <g transform="translate(183.6 67.9) rotate(10.2)"><Station /></g>}
      <path d="M0 136 C 60 112, 110 150, 170 128 S 260 112, 300 130 V170 H0 Z" fill="var(--far-hills)" />
      <path d="M0 152 C 70 138, 120 160, 190 146 S 270 144, 300 150 V170 H0 Z" fill="var(--snow)" />
    </svg>
  )
}

export default PassesScene
