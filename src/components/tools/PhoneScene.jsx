import { PlanetIcon } from '../sky-icons/planets.jsx'



// SHAPES

const SPARKLE = 'M78 52l2 6 6 2-6 2-2 6-2-6-6-2 6-2z'
const CORNERS = 'M141 72V65H148 M172 65H179V72 M179 96V103H172 M148 103H141V96'
const SKY = [[96, 130, 1.4], [236, 46, 1.4], [250, 136, 1.2]]
const SCREEN = [[138, 62, 1], [182, 64, 1], [142, 114, 0.9]]



// PHONE SCENE

function PhoneScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <path d={SPARKLE} fill="var(--star-warm)" />
      {SKY.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="var(--frost)" opacity="0.6" />)}

      <g transform="rotate(-6 160 100)">
        <rect x="122" y="30" width="76" height="140" rx="13" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
        <rect x="127" y="35" width="66" height="130" rx="9" fill="var(--zenith)" />
        <rect x="151" y="40" width="18" height="5" rx="2.5" fill="var(--high)" />
        {SCREEN.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="var(--frost)" opacity="0.35" />)}
        <g transform="translate(160 84) scale(1.17)"><PlanetIcon name="Jupiter" /></g>
        <path className="finder-corners" d={CORNERS} fill="none" stroke="var(--teal)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M144 136H176" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
        <path d="M152 143H168" stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
      </g>
    </svg>
  )
}

export default PhoneScene
