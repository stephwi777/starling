import { altAzOf, camera } from './view.js'



// SETTINGS

const RAD = Math.PI / 180

export const SMOOTHING = 0.25



// READING

export function readingOf(event) {
  if (event.beta == null || event.gamma == null) return null

  let heading = null

  if (typeof event.webkitCompassHeading === 'number' && event.webkitCompassHeading >= 0) {
    heading = event.webkitCompassHeading
  } else if ((event.absolute || event.type === 'deviceorientationabsolute') && event.alpha != null) {
    heading = (360 - event.alpha) % 360
  }

  if (heading === null) return null

  return {
    alpha: event.alpha,
    beta: event.beta,
    gamma: event.gamma,
    heading,
    accuracy: typeof event.webkitCompassAccuracy === 'number' ? event.webkitCompassAccuracy : null,
  }
}

export function screenAngle(win) {
  const angle = win.screen?.orientation?.angle ?? win.orientation ?? 0

  return ((Math.round(angle / 90) * 90) % 360 + 360) % 360
}



// AIM

export function aimVectors(reading, screen, declination = 0) {
  const a = (360 - reading.heading - declination) * RAD
  const b = reading.beta * RAD
  const g = reading.gamma * RAD
  const s = screen * RAD
  const cA = Math.cos(a), sA = Math.sin(a)
  const cB = Math.cos(b), sB = Math.sin(b)
  const cG = Math.cos(g), sG = Math.sin(g)

  const m11 = cA * cG - sA * sB * sG, m21 = cG * sA + cA * sB * sG, m31 = -cB * sG
  const m12 = -cB * sA, m22 = cA * cB, m32 = sB
  const m13 = cG * sA * sB + cA * sG, m23 = sA * sG - cA * cG * sB, m33 = cB * cG

  const ux = Math.sin(s)
  const uy = Math.cos(s)

  const forwardEarth = [-m13, -m23, -m33]
  const upEarth = [m11 * ux + m12 * uy, m21 * ux + m22 * uy, m31 * ux + m32 * uy]

  return {
    forward: [forwardEarth[1], forwardEarth[0], forwardEarth[2]],
    up: [upEarth[1], upEarth[0], upEarth[2]],
  }
}

export function viewFromAim(aim, fov) {
  const { forward, up } = aim
  const straight = Math.abs(forward[2]) > Math.cos(0.5 * RAD)

  let { az, alt } = altAzOf(forward)

  if (straight) az = altAzOf([-up[0], -up[1], 0]).az

  const cam = camera({ az, alt, fov, roll: 0 }, 1, 1)
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const roll = Math.atan2(-dot(up, cam.right), dot(up, cam.up)) / RAD

  return { az, alt, roll, fov }
}



// SMOOTHING

function unit(v) {
  const length = Math.hypot(v[0], v[1], v[2]) || 1

  return [v[0] / length, v[1] / length, v[2] / length]
}

export function smoothAim(previous, next, amount) {
  if (!previous) return next

  const mix = (p, q) => unit(p.map((value, i) => value + (q[i] - value) * amount))
  const forward = mix(previous.forward, next.forward)
  const raw = mix(previous.up, next.up)
  const along = raw[0] * forward[0] + raw[1] * forward[1] + raw[2] * forward[2]
  const up = unit(raw.map((value, i) => value - along * forward[i]))

  return { forward, up }
}
