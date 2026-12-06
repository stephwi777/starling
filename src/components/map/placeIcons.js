// SETTINGS

const DOT = 'M12 1.5 A10.5 10.5 0 1 1 11.99 1.5 Z'

const GROUPS = {
  park: 'wild',
  reserve: 'wild',
  sanctuary: 'wild',
  community: 'town',
  urban: 'city',
  'national-park': 'outdoors',
  'state-park': 'outdoors',
  'provincial-park': 'outdoors',
  'local-park': 'outdoors',
  'reserve-area': 'outdoors',
  forest: 'outdoors',
  landscape: 'outdoors',
  campground: 'camp',
  viewpoint: 'view',
  observatory: 'dome',
  planetarium: 'dome',
}

const DOME_CENTER = [12, 13.4]
const TUBE = -0.87
const TENT_TOP = 7.2
const TENT_SIDE = Math.hypot(12 - 4.8, TENT_TOP - 18)
const TENT_LEFT = Math.atan2(TENT_TOP - 18, 12 - 4.8)
const TENT_RIGHT = Math.atan2(TENT_TOP - 18, 12 - 19.2)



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

function strip(from, length, angle, start, half, shift = 0) {
  const d = [Math.cos(angle), Math.sin(angle)]
  const n = [-d[1], d[0]]
  const a = [from[0] + d[0] * start + n[0] * shift, from[1] + d[1] * start + n[1] * shift]
  const b = [from[0] + d[0] * length + n[0] * shift, from[1] + d[1] * length + n[1] * shift]

  return `M${at([a[0] - n[0] * half, a[1] - n[1] * half])} L${at([b[0] - n[0] * half, b[1] - n[1] * half])} L${at([b[0] + n[0] * half, b[1] + n[1] * half])} L${at([a[0] + n[0] * half, a[1] + n[1] * half])}Z`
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
  outdoors: rounded([[12, 4.4, 0.6], [16.6, 10.2, 0.4], [14.6, 10.2], [18, 15, 0.4], [13.25, 15], [13.25, 18.6, 0.3], [10.75, 18.6, 0.3], [10.75, 15], [6, 15, 0.4], [9.4, 10.2], [7.4, 10.2, 0.4]]),
  camp: [
    rounded([[12, TENT_TOP], [19.2, 18, 0.6], [4.8, 18, 0.6]]),
    strip([4.8, 18], TENT_SIDE + 2.8, TENT_LEFT, TENT_SIDE - 3, 0.8, 0.8),
    strip([19.2, 18], TENT_SIDE + 2.8, TENT_RIGHT, TENT_SIDE - 3, 0.8, -0.8),
    'M12 13.2 L10.2 18 H13.8 Z',
  ].join(' '),
  view: 'M3.4 4.6 Q3.4 2 5.8 2 Q8.2 2 8.2 4.6 L10.64 13.2 L1.36 13.2 Z M15.8 4.6 Q15.8 2 18.2 2 Q20.6 2 20.6 4.6 L22.64 13.2 L13.36 13.2 Z M8.6 8.4 Q12 6.6 15.4 8.4 L14.2 15 L13.6 18.2 L10.4 18.2 L9.8 15 Z M0 17 A6 6 0 1 1 12 17 A6 6 0 1 1 0 17 Z M2.4 17 A3.6 3.6 0 1 0 9.6 17 A3.6 3.6 0 1 0 2.4 17 Z M12 17 A6 6 0 1 1 24 17 A6 6 0 1 1 12 17 Z M14.4 17 A3.6 3.6 0 1 0 21.6 17 A3.6 3.6 0 1 0 14.4 17 Z',
  dome: [
    'M5.4 19 V13.4 H6.4 A5.6 5.6 0 0 1 17.6 13.4 H18.6 V19 Z',
    'M13.3 19 V15.9 A1.3 1.3 0 0 0 10.7 15.9 V19 Z',
    strip(DOME_CENTER, 9.6, TUBE, 0.8, 1.05),
  ].join(' '),
}

const SQUARE = rounded([[2.4, 2.4, 4], [21.6, 2.4, 4], [21.6, 21.6, 4], [2.4, 21.6, 4]])

const ARCH = 'M2.6 19 V11.4 A9.4 9.4 0 0 1 21.4 11.4 V19 Q21.4 21.6 18.8 21.6 H5.2 Q2.6 21.6 2.6 19 Z'

const SHAPES = {
  outdoors: { outer: SQUARE, scale: 0.92 },
  camp: { outer: SQUARE, scale: 0.92 },
  view: { outer: SQUARE, scale: 0.57 },
  dome: { outer: ARCH, scale: 0.86 },
}



// ICONS

export function iconGroup(kind) {
  return GROUPS[kind] ?? 'wild'
}

function fit(scale) {
  return `translate(12 12) scale(${scale}) translate(-12 -12)`
}

export function placeShape(kind) {
  const group = iconGroup(kind)
  const shape = SHAPES[group]

  return { outer: shape?.outer ?? DOT, cut: PICTURES[group], transform: shape ? fit(shape.scale) : null }
}

export function placeIcon(kind) {
  const group = iconGroup(kind)
  const { outer, cut, transform } = placeShape(kind)

  if (!transform) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${outer}" /><path class="cut" d="${cut}" /></svg>`

  return `<svg class="shape-${group}" viewBox="0 0 24 24" aria-hidden="true"><path d="${outer}" /><path class="cut" d="${cut}" transform="${transform}" /></svg>`
}

export const ICON_KEY = [
  { group: 'wild', layer: 'places', name: 'Dark sky park, reserve or sanctuary', icon: placeIcon('park') },
  { group: 'town', layer: 'places', name: 'Dark sky community', icon: placeIcon('community') },
  { group: 'city', layer: 'places', name: 'Urban night sky place', icon: placeIcon('urban') },
  { group: 'outdoors', layer: 'places', name: 'Park, forest or nature reserve', icon: placeIcon('forest') },
  { group: 'camp', layer: 'places', name: 'Campground', icon: placeIcon('campground') },
  { group: 'view', layer: 'places', name: 'Viewpoint', icon: placeIcon('viewpoint') },
  { group: 'dome', layer: 'observatories', name: 'Observatory or planetarium', icon: placeIcon('observatory') },
]
