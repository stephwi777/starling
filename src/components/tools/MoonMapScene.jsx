import { MoonShape } from '../tonight/Icons.jsx'



// MOON MAP SCENE

function MoonMapScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />

      <g transform="translate(160 100)">
        <circle className="mm-moon-halo" r="66" fill="var(--moon)" opacity="0.08" />

        <MoonShape angle={130} r={54} shadow="var(--moon-shadow)" />

        <g fill="var(--crater)">
          <circle cx="14" cy="-26" r="10" />
          <circle cx="30" cy="16" r="8" />
          <circle cx="6" cy="34" r="5" />
          <circle cx="36" cy="-12" r="3.5" />
        </g>
      </g>
    </svg>
  )
}

export default MoonMapScene
