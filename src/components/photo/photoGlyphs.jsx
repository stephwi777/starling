// SETTINGS

const STAR_COLORS = {
  orange: 'var(--star-orange)',
  red: 'var(--star-red)',
  yellow: 'var(--star-cream)',
  blue: 'var(--star-icy)',
}

const PLANET_COLORS = {
  Mars: 'var(--mars)',
  Moon: 'var(--moon)',
}



// KIND GLYPH

export function KindGlyph({ kind, tint }) {
  if (kind === 'con') {
    return (
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <path d="M5 19 L11 7 L19 11 L16 20" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="5" cy="19" r="2.4" fill="var(--frost)" />
        <circle cx="11" cy="7" r="2.8" fill="var(--frost)" />
        <circle cx="19" cy="11" r="2.2" fill="var(--frost)" />
        <circle cx="16" cy="20" r="2" fill="var(--frost)" />
      </svg>
    )
  }

  if (kind === 'planet') {
    return (
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="7" fill={PLANET_COLORS[tint] ?? 'var(--jupiter)'} />
        {tint === 'Jupiter' && <path d="M6.5 11 H19.5 M6.5 15 H19.5" stroke="var(--jupiter-belt)" strokeWidth="1.6" />}
      </svg>
    )
  }

  if (kind === 'deep') {
    return (
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="9" fill="var(--lilac)" opacity="0.35" />
        <circle cx="13" cy="13" r="5" fill="var(--lilac)" opacity="0.7" />
        <circle cx="11" cy="11" r="1.4" fill="var(--frost)" />
        <circle cx="15.5" cy="14" r="1.2" fill="var(--frost)" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 26 26" aria-hidden="true">
      <path d="M13 3 L15.2 10.8 L23 13 L15.2 15.2 L13 23 L10.8 15.2 L3 13 L10.8 10.8 Z" fill={STAR_COLORS[tint] ?? 'var(--frost)'} />
    </svg>
  )
}
