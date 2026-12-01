import { turn, zoom } from '../../sky/dome/view.js'



// SETTINGS

const TAP = 6
const WHEEL = 0.0012
const KEY_ZOOM = 1.25



// GESTURES

export function dragView(startView, dx, dy, width) {
  return turn(startView, dx, dy, width)
}

export function pinchView(startView, startDistance, distance) {
  return zoom(startView, startDistance / distance)
}

export function wheelView(view, deltaY) {
  return zoom(view, Math.exp(deltaY * WHEEL))
}

export function keyView(view, key) {
  const step = view.fov / 12

  if (key === 'ArrowLeft') return { ...view, az: (((view.az - step) % 360) + 360) % 360 }
  if (key === 'ArrowRight') return { ...view, az: (view.az + step) % 360 }
  if (key === 'ArrowUp') return { ...view, alt: Math.min(90, view.alt + step) }
  if (key === 'ArrowDown') return { ...view, alt: Math.max(-90, view.alt - step) }
  if (key === '+' || key === '=') return zoom(view, 1 / KEY_ZOOM)
  if (key === '-') return zoom(view, KEY_ZOOM)

  return null
}

export function isTap(moved) {
  return moved < TAP
}



// ENTER

export function pickAtCenter(hits, cx, cy, radius) {
  const distance = hit => Math.hypot(hit.x - cx, hit.y - cy)
  const best = hits
    .filter(hit => hit.item.kind !== 'faint' && distance(hit) <= radius)
    .sort((a, b) => distance(a) - distance(b))[0]

  return best ? best.item : null
}
