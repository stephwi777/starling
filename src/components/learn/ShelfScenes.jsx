// PARTS

const STARS = [[24, 30, 1], [70, 18, 1.4], [112, 52, 0.9], [160, 22, 1], [214, 40, 1.5], [262, 16, 1], [296, 58, 0.9], [40, 84, 0.9], [188, 92, 0.8], [282, 100, 1]]

function Stars() {
  return STARS.map(([x, y, r], index) => <circle key={index} cx={x} cy={y} r={r} fill="var(--frost)" opacity={r > 1.2 ? 0.9 : 0.55} />)
}

function Sparkle({ x, y, r, color }) {
  return <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`} fill={color} />
}



// SCENES

export function ElevatorScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--moonlit-middle)" />
      <Stars />
      <path d="M160 0 V176" stroke="var(--mist)" strokeWidth="3" />
      <path d="M100 128 C100 114 122 110 130 118 C136 104 162 104 168 118 C178 110 200 114 198 128 Z" fill="var(--cloud-front)" />
      <rect x="146" y="70" width="28" height="34" rx="8" fill="var(--beak)" />
      <rect x="152" y="77" width="16" height="12" rx="4" fill="var(--ink)" />
      <path d="M0 176 C80 160 240 160 320 176 V200 H0 Z" fill="var(--snow)" />
    </svg>
  )
}

export function OrbitScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--horizon)" />
      <Stars />

      <g fill="none" stroke="var(--far-hills)" strokeWidth="2.5">
        <ellipse cx="60" cy="110" rx="70" ry="30" />
        <ellipse cx="60" cy="110" rx="140" ry="58" />
        <ellipse cx="60" cy="110" rx="220" ry="90" />
      </g>

      <circle cx="60" cy="110" r="24" fill="var(--beak)" />
      <circle cx="122" cy="96" r="7" fill="var(--teal)" />
      <circle cx="176" cy="148" r="9" fill="var(--mars)" />

      <g transform="translate(262 72) rotate(-18)">
        <ellipse rx="22" ry="6" fill="none" stroke="var(--bronze)" strokeWidth="3" />
        <circle r="11" fill="var(--saturn)" />
      </g>

      <g transform="translate(218 44) rotate(24)">
        <rect x="-16" y="-4" width="10" height="8" rx="2" fill="var(--star-blue)" />
        <rect x="6" y="-4" width="10" height="8" rx="2" fill="var(--star-blue)" />
        <rect x="-6" y="-6" width="12" height="12" rx="3" fill="var(--frost)" />
      </g>
    </svg>
  )
}

export function GalaxyScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--moonlit-middle)" />
      <Stars />

      <g transform="translate(130 96) rotate(-24)">
        <ellipse rx="84" ry="30" fill="var(--lilac)" opacity="0.22" />
        <ellipse rx="58" ry="20" fill="var(--lilac)" opacity="0.4" />
        <g fill="none" stroke="var(--lilac)" strokeWidth="5" strokeLinecap="round">
          <path d="M14 -6 C50 -12 74 4 64 18" />
          <path d="M-14 6 C-50 12 -74 -4 -64 -18" />
        </g>
        <ellipse rx="22" ry="10" fill="var(--star-cream)" />
      </g>

      <circle cx="214" cy="118" r="34" fill="var(--frost)" opacity="0.12" />
      <circle cx="214" cy="118" r="34" fill="none" stroke="var(--beak)" strokeWidth="9" />
      <path d="M238 142 L270 174" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
    </svg>
  )
}

export function BookScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Sparkle x={130} y={58} r={12} color="var(--beak)" />
      <Sparkle x={176} y={44} r={8} color="var(--frost)" />
      <Sparkle x={204} y={70} r={10} color="var(--teal)" />
      <Sparkle x={104} y={84} r={6} color="var(--frost)" />

      <path d="M160 108 C130 94 96 96 72 106 V170 C96 160 130 158 160 172 Z" fill="var(--moon)" />
      <path d="M160 108 C190 94 224 96 248 106 V170 C224 160 190 158 160 172 Z" fill="var(--star-cream)" />

      <g fill="none" stroke="var(--snow-shade)" strokeWidth="3" strokeLinecap="round">
        <path d="M88 122 C106 116 126 116 144 122" />
        <path d="M88 136 C106 130 126 130 144 136" />
        <path d="M88 150 C106 144 120 144 132 148" />
      </g>

      <circle cx="204" cy="136" r="18" fill="var(--teal)" />
      <path d="M198 126 L213 136 L198 146 Z" fill="var(--ink)" />
    </svg>
  )
}
