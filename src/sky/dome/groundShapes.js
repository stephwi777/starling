import { project } from './view.js'
import { farHeight, nearHeight, PINES } from './horizon.js'



// SETTINGS

const RAD = Math.PI / 180
const BOTTOM = -2
const BEHIND = -0.6
const FLAT = 1e-3

const PINE_OUTLINE = [
  [30, 0], [42, 22], [36, 22], [48, 44], [40, 44], [54, 70], [34, 70], [34, 84],
  [26, 84], [26, 70], [6, 70], [20, 44], [12, 44], [24, 22], [18, 22],
].map(([x, y]) => [(x - 30) / 24, (84 - y) / 84])



// HELPERS

function point(cam, az, alt) {
  const a = az * RAD
  const e = alt * RAD
  const p = project(cam, [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)])

  return p && p[2] > BEHIND ? p : null
}

function reach(view) {
  if (view.fov >= 60) return 180

  return Math.min(180, view.fov * 1.5 / Math.max(0.05, Math.cos(view.alt * RAD)) + 5)
}

function shortGap(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}



// HORIZON CAP

export function horizonCap(cam) {
  const nx = cam.right[2]
  const ny = cam.up[2]
  const raw = cam.forward[2]
  const nz = Math.abs(raw) < FLAT ? (raw < 0 ? -FLAT : FLAT) : raw

  return {
    x: cam.cx + cam.scale * 2 * nx / nz,
    y: cam.cy - cam.scale * 2 * ny / nz,
    r: cam.scale * 2 / Math.abs(nz),
    inside: raw < 0,
  }
}



// HILL BANDS

export function hillBands(cam, view, heightOf) {
  const step = Math.min(0.5, Math.max(0.02, view.fov / 240))
  const wide = reach(view)
  const polygons = []
  let tops = []
  let bottoms = []

  const finish = () => {
    if (tops.length > 1) polygons.push([...tops, ...bottoms.reverse()])

    tops = []
    bottoms = []
  }

  for (let az = 0; az <= 360 + step / 2; az += step) {
    const top = shortGap(az, view.az) <= wide ? point(cam, az, heightOf(az)) : null
    const bottom = top && point(cam, az, BOTTOM)

    if (!top || !bottom) {
      finish()
      continue
    }

    tops.push([top[0], top[1]])
    bottoms.push([bottom[0], bottom[1]])
  }

  finish()

  return polygons
}



// PINES

export function pineShapes(cam) {
  const shapes = []

  for (const pine of PINES) {
    const base = nearHeight(pine.az) - 0.3
    const shape = []

    for (const [u, v] of PINE_OUTLINE) {
      const p = point(cam, pine.az + u * pine.w, base + v * pine.h)

      if (!p) break

      shape.push([p[0], p[1]])
    }

    if (shape.length === PINE_OUTLINE.length) shapes.push(shape)
  }

  return shapes
}



// GROUND

export function groundShapes(cam, view) {
  return {
    cap: horizonCap(cam),
    far: hillBands(cam, view, farHeight),
    near: hillBands(cam, view, nearHeight),
    pines: pineShapes(cam),
  }
}
