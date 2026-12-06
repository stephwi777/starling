// COLORS

const RAD = Math.PI / 180
const TOP_ALT = 70
const MIDDLE_ALT = 25
const GLOW = 14
const DAY_ENDS = 4
const DUSK_FULL = -2
const DUSK_HOLDS = -6
const NIGHT_FULL = -16
const MOON_RISE = 6
const MOON_DIM = 0.3
const MOON_FULL = 0.35

export function hexToRgb(hex) {
  const clean = hex.trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16))
}



// PALETTE

export function skyStops(tokens, palette) {
  const prefix = { night: 'clear', moonlit: 'moonlit', dusk: 'dusk', dawn: 'dawn', day: 'day' }[palette]

  return {
    top: hexToRgb(tokens[`--${prefix}-top`]),
    middle: hexToRgb(tokens[`--${prefix}-middle`]),
    low: hexToRgb(tokens[`--${prefix}-low`]),
  }
}

export function moonGlow(moonAlt, moonLit) {
  return smooth(moonAlt / MOON_RISE) * smooth((moonLit - MOON_DIM) / MOON_FULL)
}

function mixStops(a, b, t) {
  return { top: blend(a.top, b.top, t), middle: blend(a.middle, b.middle, t), low: blend(a.low, b.low, t) }
}

export function skyBlend(tokens, { sunAlt, morning, moon }) {
  const night = mixStops(skyStops(tokens, 'night'), skyStops(tokens, 'moonlit'), moon)
  const twilight = skyStops(tokens, morning ? 'dawn' : 'dusk')
  const evening = mixStops(skyStops(tokens, 'day'), twilight, smooth((DAY_ENDS - sunAlt) / (DAY_ENDS - DUSK_FULL)))

  return mixStops(evening, night, smooth((DUSK_HOLDS - sunAlt) / (DUSK_HOLDS - NIGHT_FULL)))
}



// GRADIENT

function smooth(t) {
  const x = Math.max(0, Math.min(1, t))

  return x * x * (3 - 2 * x)
}

function blend(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round)
}

export function skyGradient(alt, stops) {
  if (alt >= TOP_ALT) return [...stops.top]
  if (alt >= MIDDLE_ALT) return blend(stops.middle, stops.top, smooth((alt - MIDDLE_ALT) / (TOP_ALT - MIDDLE_ALT)))
  if (alt > 0) return blend(stops.low, stops.middle, smooth(alt / MIDDLE_ALT))

  return [...stops.low]
}



// TWILIGHT GLOW

export function glowLift(az, sun) {
  const strength = GLOW * smooth((DAY_ENDS - sun.alt) / (DAY_ENDS - DUSK_FULL)) * smooth((sun.alt - NIGHT_FULL) / (DUSK_HOLDS - NIGHT_FULL))
  const toward = (Math.cos((az - sun.az) * RAD) + 1) / 2

  return strength * toward
}
