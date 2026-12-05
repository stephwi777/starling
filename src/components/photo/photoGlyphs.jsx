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



// START GLYPHS

export function PhotoGlyph() {
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <rect x="4" y="8" width="36" height="28" rx="8" fill="var(--zenith)" />
      <path d="M4 30 Q14 22 22 28 T40 26 V30 Q40 36 34 36 H10 Q4 36 4 30 Z" fill="var(--snow-shade)" />
      <path d="M28 12 L29.6 16.4 L34 18 L29.6 19.6 L28 24 L26.4 19.6 L22 18 L26.4 16.4 Z" fill="var(--beak)" />
      <circle cx="13" cy="15" r="1.8" fill="var(--frost)" />
      <circle cx="17" cy="21" r="1.3" fill="var(--frost)" />
    </svg>
  )
}

export function ManyStarsGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="8" cy="9" r="2.4" fill="var(--frost)" />
      <circle cx="20" cy="7" r="1.6" fill="var(--star-cream)" />
      <circle cx="15" cy="16" r="2" fill="var(--star-blue)" />
      <circle cx="24" cy="20" r="2.4" fill="var(--frost)" />
      <circle cx="7" cy="22" r="1.5" fill="var(--star-cream)" />
    </svg>
  )
}

export function SteadyGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="9" cy="15" r="3.2" fill="var(--frost)" />
      <path d="M17 12 L26 9 M17 18 L26 15" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  )
}

export function TreeGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="9" cy="8" r="1.6" fill="var(--frost)" />
      <circle cx="21" cy="6" r="1.3" fill="var(--frost)" />
      <path d="M15 9 L21 19 H18 L22 25 H8 L12 19 H9 Z" fill="var(--teal)" />
      <rect x="4" y="25" width="22" height="3" rx="1.5" fill="var(--snow-shade)" />
    </svg>
  )
}

export function LockGlyph() {
  return (
    <svg className="ph-lock" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="4" fill="var(--teal)" />
      <path d="M8 10 V8 a4 4 0 0 1 8 0 V10" fill="none" stroke="var(--teal)" strokeWidth="2.4" />
    </svg>
  )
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
