// COLORS

const RAD = Math.PI / 180

export function hexToRgb(hex) {
  const clean = hex.trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16))
}

export function mixHex(a, b, amount) {
  const pa = hexToRgb(a)
  const pb = hexToRgb(b)

  return pa.map((value, i) => Math.round(value + (pb[i] - value) * amount))
}



// PALETTE

export function skyPalette({ sunAlt, morning, moonBright }) {
  if (sunAlt > -0.8) return 'day'
  if (sunAlt > -12) return morning ? 'dawn' : 'dusk'

  return moonBright ? 'moonlit' : 'night'
}

export function bandColors(tokens, palette) {
  const prefix = { night: 'clear', moonlit: 'moonlit', dusk: 'dusk', dawn: 'dawn', day: 'day' }[palette]
  const top = tokens[`--${prefix}-top`]
  const middle = tokens[`--${prefix}-middle`]
  const low = tokens[`--${prefix}-low`]

  return [
    hexToRgb(top),
    mixHex(top, middle, 0.5),
    hexToRgb(middle),
    mixHex(middle, low, 0.5),
    hexToRgb(low),
  ]
}



// BANDS

export function bandIndex(alt, az, sun) {
  let lifted = alt

  if (sun.alt > -12 && sun.alt < -0.8) {
    const glow = 14 * Math.min(1, (sun.alt + 12) / 8 + 0.3)
    const away = Math.cos((az - sun.az) * RAD)

    lifted = alt - glow * (away + 1) / 2
  }

  return lifted > 52 ? 0 : lifted > 30 ? 1 : lifted > 14 ? 2 : lifted > 5 ? 3 : 4
}
