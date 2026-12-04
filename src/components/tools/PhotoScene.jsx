// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'

const ORION = {
  meissa: { x: 14, y: -12, r: 1.4, color: 'var(--frost)' },
  betelgeuse: { x: 0, y: 0, r: 2.8, color: 'var(--star-orange)' },
  bellatrix: { x: 30, y: 3, r: 2, color: 'var(--frost)' },
  alnitak: { x: 11, y: 30, r: 1.8, color: 'var(--frost)' },
  alnilam: { x: 16, y: 28, r: 1.8, color: 'var(--frost)' },
  mintaka: { x: 21, y: 26, r: 1.8, color: 'var(--frost)' },
  saiph: { x: 6, y: 54, r: 1.8, color: 'var(--frost)' },
  rigel: { x: 34, y: 50, r: 2.8, color: 'var(--star-blue)' },
}

const ORION_LINES = [
  ['betelgeuse', 'meissa', 'bellatrix'],
  ['betelgeuse', 'alnitak', 'alnilam', 'mintaka', 'bellatrix'],
  ['alnitak', 'saiph'],
  ['mintaka', 'rigel'],
]



// PARTS

function Stars({ list }) {
  return list.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="var(--frost)" />)
}

function Orion({ x, y, scale, traced = true }) {
  const at = name => [x + ORION[name].x * scale, y + ORION[name].y * scale]
  const lines = ORION_LINES.map(names => `M${names.map(name => at(name).join(' ')).join(' L')}`).join(' ')

  return (
    <g>
      {traced && <path d={lines} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />}
      {Object.keys(ORION).map(name => <circle key={name} cx={at(name)[0]} cy={at(name)[1]} r={ORION[name].r * Math.min(scale, 1.2)} fill={ORION[name].color} />)}
    </g>
  )
}

function Pine({ x, y, scale }) {
  return <path d={PINE} transform={`translate(${x} ${y}) scale(${scale})`} fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
}



// PHOTO SCENE

function PhotoScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[118, 30, 1.2], [150, 76, 1.2], [268, 26, 1.6], [300, 62, 1.2]]} />
      <path d={TWINKLE} transform="translate(116 92)" fill="var(--star-warm)" />
      <Orion x={44} y={46} scale={0.9} traced={false} />
      <path d="M0 142c46-20 98-24 150-14s104 6 170-14v86H0z" fill="var(--far-hills)" />
      <path d="M0 140c90-14 210-14 320-2v22H0z" fill="var(--snow)" opacity="0.22" />
      <path d="M0 164c60-14 120-14 180-4s100 6 140-6v46H0z" fill="var(--snow)" />
      <Pine x={24} y={118} scale={0.52} />
      <g transform="rotate(8 196 108)">
        <rect x="146" y="40" width="108" height="126" rx="6" fill="var(--snow-shade)" transform="translate(4 5)" />
        <rect x="146" y="40" width="108" height="126" rx="6" fill="var(--moon)" />
        <rect x="154" y="48" width="92" height="88" rx="3" fill="var(--zenith)" />
        <Stars list={[[166, 124, 1], [236, 58, 1.1]]} />
        <Orion x={181} y={64} scale={1.1} />
        <text x="200" y="157" fill="var(--ink)" fontFamily="var(--font-display)" fontSize="15" fontWeight="600" textAnchor="middle">Orion</text>
      </g>
    </svg>
  )
}

export default PhotoScene
