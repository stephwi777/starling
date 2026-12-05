import { Spark } from '../sky-icons/parts.jsx'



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

export function SteadyGlyph() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="9" cy="15" r="3.2" fill="var(--frost)" />
      <path d="M17 12 L26 9 M17 18 L26 15" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  )
}

export function HorizonGlyph() {
  return (
    <svg viewBox="-13 -13 26 26" aria-hidden="true">
      <Spark x={4} y={-4} s={0.6} fill="var(--frost)" />
      <Spark x={-1} y={-9} s={0.34} fill="var(--frost)" />
      <circle cx="9.5" cy="-0.5" r="1.2" fill="var(--frost)" />
      <path d="M-6.5 -3 L-3 2 H-4.4 L-1.8 6 H-11.2 L-8.6 2 H-10 Z" fill="var(--teal)" />
      <path d="M-11 6 H11" stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" />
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
