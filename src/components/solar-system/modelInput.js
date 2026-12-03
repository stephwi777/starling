// SETTINGS

export const TAP = 8
const REACH = 24
const REACH_EXTRA = 12
const LINE = 16
const WHEEL = 0.0025



// TAP

export function tapAction(target, moved) {
  if (!target || moved > TAP) return null
  if (target === 'knot') return { zoom: 5 }

  return { pick: target }
}



export function nearestPlanet(spots, point) {
  let best = null
  let bestGap = Infinity

  spots.forEach(spot => {
    const distance = Math.hypot(spot.x - point.x, spot.y - point.y)
    if (distance > Math.max(REACH, spot.size + REACH_EXTRA)) return
    if (distance - spot.size < bestGap) {
      best = spot.name
      bestGap = distance - spot.size
    }
  })

  return best
}



// WHEEL

export function wheelZoom(zoom, deltaY, deltaMode) {
  if (!deltaY) return zoom

  const pixels = deltaMode === 1 ? deltaY * LINE : deltaY

  return Math.min(60, Math.max(0.6, zoom * Math.exp(-pixels * WHEEL)))
}
