// COLORS

const RAD = Math.PI / 180
const TOP_ALT = 70
const MIDDLE_ALT = 25
const GLOW = 14

export function hexToRgb(hex) {
  const clean = hex.trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16))
}



// PALETTE

export function skyPalette({ sunAlt, morning, moonBright }) {
  if (sunAlt > -0.8) return 'day'
  if (sunAlt > -12) return morning ? 'dawn' : 'dusk'

  return moonBright ? 'moonlit' : 'night'
}

export function skyStops(tokens, palette) {
  const prefix = { night: 'clear', moonlit: 'moonlit', dusk: 'dusk', dawn: 'dawn', day: 'day' }[palette]

  return {
    top: hexToRgb(tokens[`--${prefix}-top`]),
    middle: hexToRgb(tokens[`--${prefix}-middle`]),
    low: hexToRgb(tokens[`--${prefix}-low`]),
  }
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
  if (sun.alt <= -12 || sun.alt >= -0.8) return 0

  const strength = GLOW * Math.min(1, (sun.alt + 12) / 8 + 0.3)
  const toward = (Math.cos((az - sun.az) * RAD) + 1) / 2

  return strength * toward
}
