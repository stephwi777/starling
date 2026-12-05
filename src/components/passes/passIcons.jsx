import { Dot, Spark } from '../sky-icons/parts.jsx'



// STATIONS

export function Station({ id, size = 28 }) {
  if (id === 'hubble') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="3" y="7" width="6" height="14" rx="1.5" fill="var(--bronze)" />
        <rect x="19" y="7" width="6" height="14" rx="1.5" fill="var(--bronze)" />
        <rect x="10" y="5" width="8" height="18" rx="3" fill="var(--frost)" />
        <rect x="10" y="5" width="8" height="4" rx="2" fill="var(--mist)" />
      </svg>
    )
  }

  if (id === 'tiangong') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="2" y="10" width="7" height="8" rx="1.5" fill="var(--bronze)" />
        <rect x="19" y="10" width="7" height="8" rx="1.5" fill="var(--bronze)" />
        <rect x="9" y="12" width="10" height="4" rx="2" fill="var(--frost)" />
        <rect x="12" y="4" width="4" height="20" rx="2" fill="var(--frost)" />
      </svg>
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="2" y="5" width="5" height="18" rx="1.2" fill="var(--bronze)" />
      <rect x="21" y="5" width="5" height="18" rx="1.2" fill="var(--bronze)" />
      <rect x="7" y="13" width="14" height="2.4" rx="1.2" fill="var(--frost)" />
      <rect x="11" y="10" width="6" height="8" rx="2" fill="var(--frost)" />
    </svg>
  )
}



// BRIGHTNESS

export function Brightness({ size, big = false }) {
  const spark = [0.5, 0.62, 0.8, 1][size - 1]
  const px = big ? 34 : 24

  return (
    <svg width={px} height={px} viewBox="-13 -13 26 26" aria-hidden="true">
      {size === 4 && <Dot r={10.5} fill="var(--frost)" opacity={0.16} />}
      {size >= 3 && <Dot r={6.5} fill="var(--frost)" opacity={0.22} />}
      {size === 2 && <Dot r={6} fill="var(--frost)" opacity={0.18} />}
      <Spark s={spark} fill={size === 1 ? 'var(--mist)' : 'var(--frost)'} />
    </svg>
  )
}



// FACTS

export function Fist() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M3 18 Q11 2 19 18" fill="none" stroke="var(--teal)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="11" cy="10" r="2.6" fill="var(--teal)" />
    </svg>
  )
}

export function Clock() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r="8" fill="none" stroke="var(--lilac)" strokeWidth="2.2" />
      <path d="M11 6.5 V11 L14 13" fill="none" stroke="var(--lilac)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function Cloud({ clear }) {
  if (clear) {
    return (
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <path d="M11 3 L12.8 9.2 L19 11 L12.8 12.8 L11 19 L9.2 12.8 L3 11 L9.2 9.2 Z" fill="var(--beak)" />
      </svg>
    )
  }

  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M6 17 H16.5 A3.5 3.5 0 0 0 16 10 A5 5 0 0 0 6.5 9.5 A3.8 3.8 0 0 0 6 17 Z" fill="var(--cloud-2)" />
    </svg>
  )
}



// STEPS

export function StepDot({ kind }) {
  if (kind === 'appear') return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="var(--frost)" strokeWidth="2.4" /></svg>
  if (kind === 'peak') return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="var(--bronze)" /></svg>
  if (kind === 'fades') return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4.5" fill="var(--frost)" opacity="0.55" /><circle cx="8" cy="8" r="7" fill="none" stroke="var(--frost)" strokeWidth="1.3" strokeDasharray="2 2.5" opacity="0.6" /></svg>
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="var(--frost)" /></svg>
}

