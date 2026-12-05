// SHAPES

const HOUSE = [[90, 58, 2.8], [69, 78, 2], [111, 78, 2.2], [71, 112, 2], [109, 112, 2], [86, 112, 1.4], [86, 97, 1.4]]
const HOUSE_LINES = 'M69 78 L90 58 L111 78 L109 112 L71 112 Z M86 112 L86 97'



// PARTS

function Print() {
  return (
    <g>
      <rect x="40" y="39" width="108" height="132" rx="6" fill="var(--snow-shade)" />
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
      <path d="M204 79L208 73L212 77" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M220 76H270" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <circle cx="208" cy="100" r="3.4" fill="var(--star-orange)" />
      <path d="M220 100H258" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
      <circle cx="208" cy="124" r="3.4" fill="var(--star-blue)" />
      <path d="M220 124H264" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
    </g>
  )
}



// PHOTO SCENE

function PhotoScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Print />
      <path d="M158 100H180 M174 94L181 100L174 106" fill="none" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <List />
    </svg>
  )
}

export default PhotoScene
