// SHAPES

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]



// SUN SCENE

function SunScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="30" cy="58" r="1.4" fill="var(--frost)" />
      <circle cx="62" cy="26" r="1.8" fill="var(--frost)" />
      <circle cx="48" cy="150" r="1.2" fill="var(--frost)" />
      <circle cx="298" cy="46" r="1.6" fill="var(--frost)" />
      <circle cx="262" cy="168" r="1.4" fill="var(--frost)" />

      <g transform="translate(160 100)">
        <g stroke="var(--beak)" strokeWidth="7" strokeLinecap="round">
          {RAYS.map(angle => {
            const a = (angle * Math.PI) / 180

            return <path key={angle} d={`M${52 * Math.cos(a)} ${52 * Math.sin(a)} L${66 * Math.cos(a)} ${66 * Math.sin(a)}`} />
          })}
        </g>

        <circle r="40" fill="var(--beak)" />

        <g fill="var(--bronze)" opacity="0.35">
          <circle cx="-12" cy="-12" r="6" />
          <circle cx="-4" cy="-8" r="3" />
          <circle cx="16" cy="14" r="4.5" />
          <circle cx="-14" cy="20" r="2.5" />
        </g>
      </g>
    </svg>
  )
}

export default SunScene
