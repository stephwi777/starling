import { MoonShape } from '../tonight/Icons.jsx'



// MOON MAP SCENE

function MoonMapScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="24" cy="40" r="1.6" fill="var(--frost)" />
      <circle cx="86" cy="22" r="1.2" fill="var(--frost)" />
      <circle cx="40" cy="128" r="1.4" fill="var(--frost)" />
      <circle cx="290" cy="30" r="1.4" fill="var(--frost)" />
      <circle cx="300" cy="140" r="1.8" fill="var(--frost)" />

      <g transform="translate(160 100)">
        <circle r="66" fill="var(--moon)" opacity="0.08" />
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
