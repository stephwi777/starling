// SETTINGS

const CHAR = 7.4
const PILL = 18
const HEIGHT = 24
const RING = 17
const GAP = 23
const SPARE = 28



// HELPERS

function overlaps(box, others) {
  return others.some(other => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h)
}



// MARKER SIDES

export function markerSides(items, size, spare = SPARE) {
  const rings = items.map(item => ({ region: item.region, x: item.left * size - RING, y: item.top * size - RING, w: RING * 2, h: RING * 2 }))
  const placed = []
  const sides = {}

  for (const item of items) {
    const x = item.left * size
    const y = item.top * size - HEIGHT / 2
    const w = String(item.region).length * CHAR + PILL
    const right = { x: x + GAP, y, w, h: HEIGHT }
    const left = { x: x - GAP - w, y, w, h: HEIGHT }
    const others = [...rings.filter(ring => ring.region !== item.region), ...placed]
    const below = { x: x - w / 2, y: item.top * size + RING + 2, w, h: HEIGHT }
    const above = { x: x - w / 2, y: item.top * size - RING - 2 - HEIGHT, w, h: HEIGHT }
    const inside = box => box.x >= -spare && box.x + box.w <= size + spare
    const boxes = { right, left, below, above }
    const fits = Object.keys(boxes).find(side => inside(boxes[side]) && !overlaps(boxes[side], others))

    sides[item.region] = fits ?? (inside(right) ? 'right' : 'left')

    placed.push(boxes[sides[item.region]])
  }

  return sides
}



// TOUCHING RINGS

export function touchingRings(items, size) {
  const centers = items.map(item => ({ region: item.region, x: item.left * size, y: item.top * size }))
  const touching = centers.filter(one => centers.some(other => other !== one && Math.hypot(one.x - other.x, one.y - other.y) < RING * 2 + 2))

  return new Set(touching.map(one => one.region))
}
