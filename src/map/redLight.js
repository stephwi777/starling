

// RED LIGHT

export function toRed(hex) {
  const n = parseInt(hex.slice(1), 16)
  const l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
  const k = Math.pow(l, 0.85)
  const c = v => Math.round(v * k).toString(16).padStart(2, '0')

  return `#${c(255)}${c(143)}${c(112)}`
}
