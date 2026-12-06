import { camera, project, turn, unproject, zoom } from '../../sky/dome/view.js'



// SETTINGS

const TAP = 6
const KEY_ZOOM = 1.25
const FRICTION = 325
const STOP_SPEED = 0.02
const FLING_WINDOW = 100
const STALE = 80



// GESTURES

export function dragView(startView, dx, dy, width) {
  return turn(startView, dx, dy, width)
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

export function zoomAt(view, factor, px, py, width, height) {
  const spot = unproject(camera(view, width, height), px, py)
  let next = zoom(view, factor)

  for (let i = 0; i < 12; i++) {
    const p = project(camera(next, width, height), spot)

    if (!p) break

    next = turn(next, px - p[0], py - p[1], width)
  }

  return next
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



// COASTING

export function flingSpeed(samples, now) {
  const last = samples[samples.length - 1]

  if (!last || last.t < now - STALE) return null

  const recent = samples.filter(sample => sample.t >= now - FLING_WINDOW)
  const first = recent[0]

  if (recent.length < 2 || last.t === first.t) return null

  return { x: (last.x - first.x) / (last.t - first.t), y: (last.y - first.y) / (last.t - first.t) }
}

export function coast(velocity, dt) {
  const dx = velocity.x * dt
  const dy = velocity.y * dt
  const fade = Math.exp(-dt / FRICTION)
  const next = { x: velocity.x * fade, y: velocity.y * fade }

  return { dx, dy, velocity: Math.hypot(next.x, next.y) < STOP_SPEED ? null : next }
}
