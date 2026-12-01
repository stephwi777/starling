// SETTINGS

const CHAR = 7.4
const PILL = 18
const HEIGHT = 24
const GAP = 10
const REACH = 30



// HELPERS

function overlaps(box, placed) {
  return placed.some(other => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h)
}



// LABEL SIDES

export function labelSides(items, size, showAll) {
  const placed = []
  const sides = {}

  for (const item of items) {
    const x = item.left * size
    const y = item.top * size - HEIGHT / 2
    const w = item.name.length * CHAR + PILL
    const right = { x: x + GAP, y, w, h: HEIGHT }
    const left = { x: x - GAP - w, y, w, h: HEIGHT }

    if (!item.important && !showAll) sides[item.id] = null
    else if (item.chosen || !overlaps(right, placed)) sides[item.id] = 'right'
    else if (!overlaps(left, placed)) sides[item.id] = 'left'
    else sides[item.id] = null

    if (sides[item.id]) placed.push(sides[item.id] === 'right' ? right : left)
  }

  return sides
}



// TAPS

export function nearestDot(dots, x, y, pressed) {
  let best = pressed
  let gap = REACH

  for (const dot of dots) {
    const distance = Math.hypot(dot.x - x, dot.y - y)

    if (distance < gap) {
      gap = distance
      best = dot.id
    }
  }

  return best
}
