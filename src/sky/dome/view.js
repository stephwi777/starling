import { stereoScale } from '../print/projections.js'



// SETTINGS

const RAD = Math.PI / 180

export const FOV_MIN = 0.05
export const FOV_MAX = 210



// DIRECTIONS

export function direction(az, alt) {
  const a = az * RAD
  const h = alt * RAD

  return [Math.cos(h) * Math.cos(a), Math.cos(h) * Math.sin(a), Math.sin(h)]
}

export function altAzOf(v) {
  return {
    alt: Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD,
    az: (Math.atan2(v[1], v[0]) / RAD + 360) % 360,
  }
}



// CAMERA

export function camera(view, width, height) {
  const az = view.az * RAD
  const alt = view.alt * RAD
  const rho = (view.roll ?? 0) * RAD
  const forward = direction(view.az, view.alt)
  const right0 = [-Math.sin(az), Math.cos(az), 0]
  const up0 = [-Math.sin(alt) * Math.cos(az), -Math.sin(alt) * Math.sin(az), Math.cos(alt)]
  const right = right0.map((v, i) => v * Math.cos(rho) + up0[i] * Math.sin(rho))
  const up = up0.map((v, i) => v * Math.cos(rho) - right0[i] * Math.sin(rho))

  return { forward, right, up, scale: stereoScale(view.fov, width), cx: width / 2, cy: height / 2 }
}

export function project(cam, v) {
  const x = v[0] * cam.right[0] + v[1] * cam.right[1] + v[2] * cam.right[2]
  const y = v[0] * cam.up[0] + v[1] * cam.up[1] + v[2] * cam.up[2]
  const z = v[0] * cam.forward[0] + v[1] * cam.forward[1] + v[2] * cam.forward[2]

  if (z < -0.75) return null

  const s = 2 / (1 + z)

  return [cam.cx + cam.scale * s * x, cam.cy - cam.scale * s * y, z]
}

export function unproject(cam, px, py) {
  const x = (px - cam.cx) / cam.scale
  const y = (cam.cy - py) / cam.scale
  const r2 = x * x + y * y
  const k = 4 / (4 + r2)
  const z = (4 - r2) / (4 + r2)

  return [0, 1, 2].map(i => x * k * cam.right[i] + y * k * cam.up[i] + z * cam.forward[i])
}



// MOVING

export function turn(view, dx, dy, width) {
  const degrees = view.fov / width

  return {
    ...view,
    az: (((view.az - dx * degrees) % 360) + 360) % 360,
    alt: Math.max(-90, Math.min(90, view.alt + dy * degrees)),
  }
}

export function zoom(view, factor) {
  return { ...view, fov: Math.max(FOV_MIN, Math.min(FOV_MAX, view.fov * factor)) }
}

export function startView(latitude, narrow) {
  const az = latitude < 0 ? 0 : 180

  return narrow ? { az, alt: 52, fov: 84 } : { az, alt: 32, fov: 118 }
}
