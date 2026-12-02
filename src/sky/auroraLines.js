import { mean, range } from 'd3-array'
import { valueAt } from './auroraGrid.js'



// EDGE

function edgeAt(grid, lon, hemisphere) {
  for (let lat = 40; lat <= 80; lat++) {
    if (valueAt(grid, lon, hemisphere * lat) >= 8) return lat
  }
  return null
}

function fillGaps(raw) {
  const known = raw.map((lat, i) => [i, lat]).filter(([, lat]) => lat !== null)
  if (known.length === 0) return raw.map(() => 80)

  return raw.map((lat, i) => {
    if (lat !== null) return lat
    const before = [...known].reverse().find(([k]) => k < i) ?? [known.at(-1)[0] - 361, known.at(-1)[1]]
    const after = known.find(([k]) => k > i) ?? [known[0][0] + 361, known[0][1]]
    return before[1] + (after[1] - before[1]) * (i - before[0]) / (after[0] - before[0])
  })
}



// LINES

export function viewLines(grid, hemisphere) {
  const raw = fillGaps(range(-180, 181).map(lon => edgeAt(grid, lon, hemisphere)))
  const edge = raw.map((_, i) => mean(range(-20, 21), k => raw[(i + k + 361) % 361]))
  const line = offset => ({ type: 'LineString', coordinates: edge.map((lat, i) => [i - 180, hemisphere * (lat - offset)]) })
  const at = lon => edge[(((Math.round(lon) + 180) % 360) + 360) % 360]

  return {
    eyes: line(8),
    camera: line(13),
    eyesAt: lon => at(lon) - 8,
    cameraAt: lon => at(lon) - 13,
  }
}
