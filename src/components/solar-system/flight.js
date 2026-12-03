import { easeInOut } from '../../sky/solarSystem.js'



// SETTINGS

export const FLY_ZOOM = 2.4
export const FLY_ALL = 1.5
export const FLY_GROW = 2
export const FLY_MS = 900
export const HOME = { from: null, to: null, k: 1, trip: 0 }



// FRAME

function mix(a, b, t) {
  return a + (b - a) * t
}

export function flyFrame(fly, point) {
  const t = easeInOut(fly.k)
  const at = name => (name ? point(name) : { x: 0, y: 0 })
  const from = at(fly.from)
  const to = at(fly.to)
  const share = name => (name === fly.from ? 1 - t : 0) + (name === fly.to ? t : 0)
  const all = mix(fly.from ? FLY_ALL : 1, fly.to ? FLY_ALL : 1, t)

  return {
    look: { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) },
    zoom: mix(fly.from ? FLY_ZOOM : 1, fly.to ? FLY_ZOOM : 1, t),
    all,
    grow: name => all + (FLY_GROW - FLY_ALL) * Math.min(1, share(name)),
  }
}



// NEXT FLIGHT

export function nextFlight(fly, name) {
  if (fly.to === name) return fly

  return { from: fly.k < 0.5 ? fly.from : fly.to, to: name, k: 0, trip: fly.trip + 1 }
}
