import { MoonIcon, PlanetIcon } from '../sky-icons/planets.jsx'



// SHAPES

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

const BAR_WIDTHS = [50, 44]

const ROWS = [
  { y: 62, body: 'Sun' },
  { y: 102, body: 'Moon' },
  { y: 142, body: 'Jupiter' },
]



// PARTS

function Sun() {
  return (
    <g>
      <g stroke="var(--beak)" strokeWidth="1.8" strokeLinecap="round">
        {RAYS.map(angle => {
          const a = (angle * Math.PI) / 180

          return <path key={angle} d={`M${13.2 * Math.cos(a)} ${13.2 * Math.sin(a)} L${16.6 * Math.cos(a)} ${16.6 * Math.sin(a)}`} />
        })}
      </g>
      <circle r="10" fill="var(--beak)" />
    </g>
  )
}

function Body({ name }) {
  if (name === 'Sun') return <Sun />

  return <g transform="scale(1.3)">{name === 'Moon' ? <MoonIcon angle={60} /> : <PlanetIcon name={name} />}</g>
}



// ALMANAC SCENE

function AlmanacScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <rect x="56" y="30" width="208" height="140" rx="18" fill="var(--high)" />
      <path d="M76 82 H244 M76 122 H244" stroke="var(--raised)" strokeWidth="3" />
      {ROWS.map((row, i) => (
        <g key={row.body}>
          <g transform={`translate(92 ${row.y})`}><Body name={row.body} /></g>
          <rect className="al-bar" style={{ animationDelay: `${i * 0.12}s` }} x="122" y={row.y - 6} width={BAR_WIDTHS[0]} height="12" rx="6" fill="var(--mist)" />
          <rect className="al-bar" style={{ animationDelay: `${i * 0.12}s` }} x="186" y={row.y - 6} width={BAR_WIDTHS[1]} height="12" rx="6" fill="var(--lilac)" />
        </g>
      ))}
    </svg>
  )
}

export default AlmanacScene
