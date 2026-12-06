import { altAzOf, camera } from './view.js'



// SETTINGS

const RAD = Math.PI / 180

export const SMOOTHING = 0.25
export const YAW_SETTLE = 6
export const QUICK_SETTLE = 0.8
export const STEADY_SPEED = 30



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

function rotation(alpha, beta, gamma) {
  const a = alpha * RAD
  const b = beta * RAD
  const g = gamma * RAD
  const cA = Math.cos(a), sA = Math.sin(a)
  const cB = Math.cos(b), sB = Math.sin(b)
  const cG = Math.cos(g), sG = Math.sin(g)

  return [
    [cA * cG - sA * sB * sG, -cB * sA, cG * sA * sB + cA * sG],
    [cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB],
    [-cB * sG, sB, cB * cG],
  ]
}

export function aimVectors(reading, screen, declination = 0) {
  const s = screen * RAD
  const [[m11, m12, m13], [m21, m22, m23], [m31, m32, m33]] = rotation(360 - reading.heading - declination, reading.beta, reading.gamma)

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



// COMPASS AND GYRO

export function yawGap(compass, gyro) {
  const c = rotation(compass.alpha, compass.beta, compass.gamma)
  const g = rotation(gyro.alpha, gyro.beta, gyro.gamma)
  let x = 0
  let y = 0

  for (const column of [1, 2]) {
    const cx = c[0][column], cy = c[1][column]
    const gx = g[0][column], gy = g[1][column]

    x += cx * gx + cy * gy
    y += cy * gx - cx * gy
  }

  return Math.atan2(y, x) / RAD
}

export function settleYaw(current, target, seconds, steady, settle = YAW_SETTLE) {
  if (current == null) return target
  if (!steady) return current

  const gap = ((target - current + 540) % 360) - 180

  return current + gap * (1 - Math.exp(-seconds / settle))
}

export function fusedReading(gyro, yaw, compass) {
  return { alpha: gyro.alpha + yaw, beta: gyro.beta, gamma: gyro.gamma, heading: (((360 - gyro.alpha - yaw) % 360) + 360) % 360, accuracy: compass.accuracy }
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
