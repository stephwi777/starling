// SETTINGS

const EDGE = 4
const GAP = 16

export const LABEL_KINDS = {
  con: { size: 14, weight: 700, color: '#55bcab' },
  named: { size: 13, weight: 700, color: '#b4b6dc' },
  planet: { size: 15, weight: 900, color: '#eef0fb' },
  deep: { size: 13, weight: 700, color: '#8f86d6' },
}



// LABEL FIT

export function fitLabels(labels, shownWidth, imageWidth, imageHeight) {
  const ratio = shownWidth / imageWidth
  const shownHeight = imageHeight * ratio
  const placed = []
  const kept = new Map()

  for (const label of [...labels].sort((a, b) => a.rank - b.rank)) {
    const { size } = LABEL_KINDS[label.kind]
    const textWidth = label.text.length * size * 0.46 + 4
    const height = size * 1.4
    const x = label.point.x * ratio
    const y = label.point.y * ratio
    const spots = label.kind === 'con'
      ? [[x - textWidth / 2, y, x, 'center'], [x - textWidth / 2, y + height, x, 'center'], [x - textWidth / 2, y - height, x, 'center']]
      : [[x + GAP, y, x + GAP, 'left'], [x - GAP - textWidth, y, x - GAP, 'right']]

    for (const [left, middle, anchor, align] of spots) {
      const box = { left, right: left + textWidth, top: middle - height / 2, bottom: middle + height / 2 }

      if (box.left < EDGE || box.right > shownWidth - EDGE || box.top < EDGE || box.bottom > shownHeight - EDGE) continue
      if (box.right > shownWidth - 140 && box.top < 64) continue
      if (placed.some((other) => box.left < other.right + 4 && box.right > other.left - 4 && box.top < other.bottom + 2 && box.bottom > other.top - 2)) continue

      placed.push(box)
      kept.set(label.id, {
        left: (left / shownWidth) * 100,
        top: (middle / shownHeight) * 100,
        size,
        x: (anchor / shownWidth) * 100,
        align,
      })
      break
    }
  }

  return kept
}



// SAVED PICTURE

export function savedSpot(spot, width, height, shownWidth) {
  return {
    x: (spot.x / 100) * width,
    y: (spot.top / 100) * height,
    size: spot.size * (width / shownWidth),
    align: spot.align,
  }
}
