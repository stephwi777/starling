import { Telescope } from '../sky-icons/GearGlyph.jsx'



// FLARE

export function FlareGlyph({ size, scale = 24 }) {
  const rays = { C: 4, M: 6, X: 8 }[size[0]] ?? 4
  const reach = { C: 7, M: 9, X: 11 }[size[0]] ?? 7

  return (
    <svg className="sun-today-flare" viewBox="-12 -12 24 24" width={scale} height={scale} aria-hidden="true">
      <circle r="4" fill="currentColor" />
      {Array.from({ length: rays }, (_, i) => {
        const angle = (i / rays) * Math.PI * 2

        return <line key={i} x1={Math.cos(angle) * 6} y1={Math.sin(angle) * 6} x2={Math.cos(angle) * reach} y2={Math.sin(angle) * reach} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      })}
    </svg>
  )
}



// SUNSPOT

export function SpotGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <g fill="var(--mars-dark)">
        <circle cx="9" cy="10" r="5" />
        <circle cx="16.5" cy="15.5" r="3.2" />
        <circle cx="16" cy="6.5" r="1.8" />
        <circle cx="7.5" cy="18" r="1.6" />
      </g>
    </svg>
  )
}



// SAFE WAYS

export function GlassesGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <rect x="4" y="14" width="14" height="11" rx="5" fill="currentColor" />
      <rect x="22" y="14" width="14" height="11" rx="5" fill="currentColor" />
      <path d="M18 18 Q20 16 22 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function PinholeGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <rect x="5" y="8" width="12" height="24" rx="3" fill="currentColor" />
      <circle cx="11" cy="20" r="1.8" fill="var(--high)" />
      <path d="M13 20 L31 13 M13 20 L31 27" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 3" opacity="0.7" />
      <rect x="31" y="10" width="4" height="20" rx="2" fill="currentColor" />
    </svg>
  )
}

export function SolarScopeGlyph() {
  return (
    <svg className="gear-glyph" viewBox="-12 -12 24 24" aria-hidden="true">
      <Telescope />
      <rect x="-1.6" y="-4.4" width="3.2" height="8.8" rx="1.4" transform="translate(8.4 -5) rotate(-30)" fill="var(--beak)" />
    </svg>
  )
}



// AURORA

export function AuroraGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      <path d="M4 26 C10 12 16 22 21 14 C26 6 31 18 36 10 L36 22 C31 30 26 18 21 26 C16 34 10 24 4 34 Z" fill="currentColor" />
    </svg>
  )
}



// TURNING

export function TurnGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 14 A8 8 0 0 1 19 9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M15 8 L19.5 9 L20 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}



// SUN

export function SunGlyph() {
  return (
    <svg viewBox="-13 -13 26 26" width="26" height="26" aria-hidden="true">
      <g stroke="var(--beak)" strokeWidth="2" strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => {
          const a = (angle * Math.PI) / 180

          return <path key={angle} d={`M${7.5 * Math.cos(a)} ${7.5 * Math.sin(a)} L${10.5 * Math.cos(a)} ${10.5 * Math.sin(a)}`} />
        })}
      </g>
      <circle r="5" fill="var(--beak)" />
    </svg>
  )
}
