// PRINTABLES SCENE

function PrintablesScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="40" cy="34" r="1.6" fill="var(--frost)" />
      <circle cx="70" cy="70" r="1.2" fill="var(--frost)" />
      <circle cx="276" cy="34" r="1.8" fill="var(--frost)" />
      <circle cx="292" cy="84" r="1.2" fill="var(--frost)" />
      <path d="M0 158c46-24 98-30 150-18s104 6 170-16v76H0z" fill="var(--far-hills)" />
      <path d="M0 176c60-14 120-14 180-4s100 6 140-6v34H0z" fill="var(--snow)" />

      <g transform="translate(160 102) rotate(-6)">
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
    </svg>
  )
}

export default PrintablesScene
