// SHAPES

const HOUSE = [[90, 58, 2.8], [69, 78, 2], [111, 78, 2.2], [71, 112, 2], [109, 112, 2], [86, 112, 1.4], [86, 97, 1.4]]
const HOUSE_LINES = 'M69 78 L90 58 L111 78 L109 112 L71 112 Z M86 112 L86 97'

const ROWS = [
  { y: 76, w: 50, color: 'var(--teal)', mark: 'target' },
  { y: 100, w: 38, color: 'var(--mist)', mark: 'var(--star-orange)' },
  { y: 124, w: 44, color: 'var(--mist)', mark: 'var(--star-blue)' },
]



// PARTS

function Print() {
  return (
    <g>
      <rect x="36" y="34" width="108" height="132" rx="6" fill="var(--moon)" />
      <rect x="44" y="42" width="92" height="92" rx="3" fill="var(--zenith)" />
      <circle cx="56" cy="122" r="0.9" fill="var(--frost)" opacity="0.5" />
      <circle cx="126" cy="54" r="1" fill="var(--frost)" opacity="0.6" />
      <path d={HOUSE_LINES} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {HOUSE.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i === 0 ? 'var(--star-warm)' : 'var(--frost)'} />)}
      <path d="M74 150H106" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" opacity="0.22" />
    </g>
  )
}

function List() {
  return (
    <g>
      <rect x="190" y="56" width="102" height="88" rx="18" fill="var(--high)" />

      {ROWS.map((row, i) => (
        <g key={row.y} className="photo-row" style={{ animationDelay: `${i * 0.1}s` }}>
          {row.mark === 'target'
            ? <path d="M204 79L208 73L212 77" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            : <circle cx="208" cy={row.y} r="3.4" fill={row.mark} />}
          <path d={`M220 ${row.y}H${220 + row.w}`} stroke={row.color} strokeWidth="5.6" strokeLinecap="round" opacity={row.mark === 'target' ? 0.6 : 0.4} />
        </g>
      ))}
    </g>
  )
}



// PHOTO SCENE

function PhotoScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Print />
      <path className="photo-arrow" d="M158 100H180 M174 94L181 100L174 106" fill="none" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <List />
    </svg>
  )
}

export default PhotoScene
