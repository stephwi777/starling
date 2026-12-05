// PRINTABLES SCENE

function PrintablesScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />

      <g transform="translate(160 102) rotate(-6)">
        <g className="paper-nudge">
          <path d="M-48 -66h76l20 20v104h-96z" fill="var(--frost)" />
          <path d="M28 -66v20h20z" fill="var(--snow)" />
          <circle cy="-6" r="32" fill="var(--high)" />
          <path d="M-16 -14l10 6 9-8 12 4" fill="none" stroke="var(--lilac)" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="-16" cy="-14" r="1.8" fill="var(--frost)" />
          <circle cx="-6" cy="-8" r="1.4" fill="var(--frost)" />
          <circle cx="3" cy="-16" r="2" fill="var(--beak)" />
          <circle cx="15" cy="-12" r="1.4" fill="var(--frost)" />
          <circle cx="-4" cy="12" r="1.2" fill="var(--frost)" />
          <circle cx="14" cy="8" r="1" fill="var(--frost)" />
          <path d="M-34 38h52M-34 48h38" stroke="var(--mist)" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

export default PrintablesScene
