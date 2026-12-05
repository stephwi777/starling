// MAGNITUDE

export function passMagnitude(standard, rangeKm, phaseDeg) {
  const phase = phaseDeg * Math.PI / 180
  const lit = Math.sin(phase) + (Math.PI - phase) * Math.cos(phase)

  return standard + 5 * Math.log10(rangeKm / 1000) - 2.5 * Math.log10(Math.max(lit, 1e-6))
}



// WORDS

export function brightWords(mag) {
  if (mag <= -2) return { word: 'Brighter than any star', short: 'Very bright', size: 4 }
  if (mag <= 0) return { word: 'As bright as the brightest stars', short: 'Bright', size: 3 }
  if (mag <= 2) return { word: 'Like a Big Dipper star', short: 'Easy to miss', size: 2 }
  return { word: 'Faint, easy to miss', short: 'Faint', size: 1 }
}
