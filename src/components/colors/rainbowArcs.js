// SETTINGS

const SWING = 800



// ARCS

export function arcPath(cx, cy, r) {
  return `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`
}

export function bands(r, band, count = 6) {
  return Array.from({ length: count }, (_, i) => r - band * i)
}



// SCROLL

export function swing(scrollY) {
  const progress = Math.min(Math.max(scrollY, 0) / SWING, 1)

  return { angle: 45 + 28 * progress, opacity: 1 - 0.75 * progress }
}
