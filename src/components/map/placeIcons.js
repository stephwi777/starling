// SETTINGS

const DOT = 'M12 1.5 A10.5 10.5 0 1 1 11.99 1.5 Z'

const GROUPS = {
  park: 'wild',
  reserve: 'wild',
  sanctuary: 'wild',
  community: 'town',
  urban: 'city',
}



// SHAPES

function at([x, y]) {
  return `${+x.toFixed(2)} ${+y.toFixed(2)}`
}

function toward(from, to, distance) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const step = Math.min(distance, length / 2) / length

  return [from[0] + (to[0] - from[0]) * step, from[1] + (to[1] - from[1]) * step]
}

function rounded(corners) {
  const parts = corners.map(([x, y, radius = 0], i) => {
    const here = [x, y]
    const before = corners[(i + corners.length - 1) % corners.length]
    const after = corners[(i + 1) % corners.length]

    if (!radius) return at(here)

    return `${at(toward(here, before, radius))} Q${at(here)} ${at(toward(here, after, radius))}`
  })

  return `M${parts.join(' L')}Z`
}

function star(cx, cy, outer, inner, soft) {
  return rounded(Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? inner : outer
    const angle = (Math.PI / 5) * i - Math.PI / 2

    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), i % 2 ? soft / 2 : soft]
  }))
}

const PICTURES = {
  wild: star(12, 12.45, 7.2, 3.3, 1.1),
  town: rounded([
    [12, 5.3, 1.3],
    [19.2, 11.75, 0.7],
    [18.6, 12.75, 0.5],
    [16.9, 12.75],
    [16.9, 18, 0.8],
    [13.5, 18],
    [13.5, 14, 0.6],
    [10.5, 14, 0.6],
    [10.5, 18],
    [7.1, 18, 0.8],
    [7.1, 12.75],
    [5.4, 12.75, 0.5],
    [4.8, 11.75, 0.7],
  ]),
  city: [
    rounded([[5.6, 17.6], [5.6, 10.8, 0.35], [9, 9.2, 0.35], [9, 17.6]]),
    rounded([[10.1, 17.6], [10.1, 6.8, 0.35], [11, 6.8], [11, 5.2, 0.3], [13.2, 5.2, 0.3], [13.2, 6.8], [14.1, 6.8, 0.35], [14.1, 17.6]]),
    rounded([[15.2, 17.6], [15.2, 9.8, 0.35], [18.6, 9.8, 0.35], [18.6, 17.6]]),
    rounded([[4.8, 18.5, 0.5], [4.8, 17.3, 0.5], [19.4, 17.3, 0.5], [19.4, 18.5, 0.5]]),
  ].join(' '),
}



// ICONS

export function iconGroup(kind) {
  return GROUPS[kind] ?? 'wild'
}

export function placeIcon(kind) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${DOT}" /><path class="cut" d="${PICTURES[iconGroup(kind)]}" /></svg>`
}

export const ICON_KEY = [
  { group: 'wild', name: 'Dark sky park, reserve or sanctuary', icon: placeIcon('park') },
  { group: 'town', name: 'Dark sky community', icon: placeIcon('community') },
  { group: 'city', name: 'Urban night sky place', icon: placeIcon('urban') },
]
