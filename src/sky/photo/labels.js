// SETTINGS

const EDGE = 4
const GAP = 16
const SIZES = { con: 14, planet: 15, named: 13, deep: 13 }



// LABEL FIT

export function fitLabels(labels, shownWidth, imageWidth, imageHeight) {
  const ratio = shownWidth / imageWidth
  const shownHeight = imageHeight * ratio
  const placed = []
  const kept = new Map()

  for (const label of [...labels].sort((a, b) => a.rank - b.rank)) {
    const size = SIZES[label.kind]
    const textWidth = label.text.length * size * 0.46 + 4
    const height = size * 1.4
    const x = label.point.x * ratio
    const y = label.point.y * ratio
    const spots = label.kind === 'con'
      ? [[x - textWidth / 2, y], [x - textWidth / 2, y + height], [x - textWidth / 2, y - height]]
      : [[x + GAP, y], [x - GAP - textWidth, y]]

    for (const [left, middle] of spots) {
      const box = { left, right: left + textWidth, top: middle - height / 2, bottom: middle + height / 2 }

      if (box.left < EDGE || box.right > shownWidth - EDGE || box.top < EDGE || box.bottom > shownHeight - EDGE) continue
      if (box.right > shownWidth - 140 && box.top < 64) continue
      if (placed.some((other) => box.left < other.right + 4 && box.right > other.left - 4 && box.top < other.bottom + 2 && box.bottom > other.top - 2)) continue

      placed.push(box)
      kept.set(label.id, { left: (left / shownWidth) * 100, top: (middle / shownHeight) * 100, size })
      break
    }
  }

  return kept
}
