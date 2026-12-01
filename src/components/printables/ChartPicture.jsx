// CHART PICTURES

function ChartPicture({ id }) {
  if (id === 'wheel') return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="var(--frost)" />
      <circle cx="32" cy="32" r="21" fill="var(--snow)" />
      <path d="M14 30c2-14 34-14 36 0c0 12-8 20-18 20s-18-8-18-20z" fill="var(--raised)" />
      <circle cx="26" cy="32" r="1.6" fill="var(--beak)" />
      <circle cx="36" cy="27" r="1.2" fill="var(--frost)" />
      <circle cx="39" cy="38" r="1.4" fill="var(--frost)" />
      <circle cx="30" cy="42" r="1" fill="var(--frost)" />
      <circle cx="32" cy="22" r="2.4" fill="var(--bronze)" />
    </svg>
  )

  if (id === 'finder') return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="13" y="7" width="38" height="50" rx="5" fill="var(--frost)" />
      <circle cx="32" cy="29" r="11" fill="none" stroke="var(--teal)" strokeWidth="2.6" />
      <ellipse cx="32" cy="29" rx="5" ry="2.2" transform="rotate(-30 32 29)" fill="var(--wing)" />
      <circle cx="21" cy="17" r="1.4" fill="var(--ink)" />
      <circle cx="44" cy="40" r="1.6" fill="var(--ink)" />
      <circle cx="22" cy="44" r="1.1" fill="var(--ink)" />
      <path d="M19 50h26" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )

  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="9" y="7" width="46" height="52" rx="5" fill="var(--frost)" />
      <circle cx="32" cy="32" r="18" fill="var(--high)" />
      <path d="M20 26l8 4 7-6 8 5" fill="none" stroke="var(--lilac)" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="20" cy="26" r="1.4" fill="var(--frost)" />
      <circle cx="28" cy="30" r="1.2" fill="var(--frost)" />
      <circle cx="35" cy="24" r="1.6" fill="var(--frost)" />
      <circle cx="43" cy="29" r="1.2" fill="var(--frost)" />
      <circle cx="38" cy="41" r="3" fill="var(--moon)" />
    </svg>
  )
}

export default ChartPicture
