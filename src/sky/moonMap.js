import * as Astronomy from 'astronomy-engine'
import { observerFor } from './night.js'



// SETTINGS

export const RAD = Math.PI / 180



// VECTORS

const vec = a => [a.x, a.y, a.z]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => scale(a, 1 / Math.hypot(...a))

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]



// MOON AXES

export function moonAxes(date) {
  const axis = Astronomy.RotationAxis('Moon', date)
  const z = vec(axis.north)
  const node = unit(cross([0, 0, 1], z))
  const spin = axis.spin * RAD
  const x = add(scale(node, Math.cos(spin)), scale(cross(z, node), Math.sin(spin)))

  return { x, y: cross(z, x), z }
}

function toMoon(v, axes) {
  return [dot(v, axes.x), dot(v, axes.y), dot(v, axes.z)]
}



// SUN AND VIEW

export function sunOnMoon(date) {
  const moon = vec(Astronomy.GeoVector('Moon', date, true))
  const sun = vec(Astronomy.GeoVector('Sun', date, true))

  return toMoon(unit(sub(sun, moon)), moonAxes(date))
}

function facing(date, observer) {
  return unit(sub(vec(Astronomy.GeoVector('Moon', date, true)), vec(Astronomy.ObserverVector(date, observer, false))))
}

export function moonView(date, tiltDate, place) {
  const observer = observerFor(place)
  const axes = moonAxes(date)
  const moon = vec(Astronomy.GeoVector('Moon', date, true))
  const sun = vec(Astronomy.GeoVector('Sun', date, true))
  const forward = toMoon(facing(date, observer), axes)
  const tiltForward = facing(tiltDate, observer)
  const zenith = unit(vec(Astronomy.ObserverVector(tiltDate, observer, false)))
  const tiltUp = toMoon(unit(sub(zenith, scale(tiltForward, dot(zenith, tiltForward)))), moonAxes(tiltDate))
  const up = unit(sub(tiltUp, scale(forward, dot(tiltUp, forward))))

  return { right: cross(forward, up), up, forward, sun: toMoon(unit(sub(sun, moon)), axes) }
}



// FEATURES

export function spot(feature) {
  const lat = feature.lat * RAD
  const lon = feature.lon * RAD

  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
}

export function sunHeight(feature, sun) {
  return Math.asin(dot(spot(feature), sun)) / RAD
}



// PROJECTION

export function project(feature, view, zoom, pan) {
  const point = spot(feature)
  const left = ((dot(point, view.right) - pan.x) * zoom + 1) / 2
  const top = (1 - (dot(point, view.up) - pan.y) * zoom) / 2

  return { left, top, inside: left > 0.02 && left < 0.98 && top > 0.02 && top < 0.98, facing: -dot(point, view.forward) }
}

export function diskPoint(sx, sy, view) {
  const { right, up, forward } = view
  const sz = Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy))
  const nx = sx * right[0] + sy * up[0] - sz * forward[0]
  const ny = sx * right[1] + sy * up[1] - sz * forward[1]
  const nz = sx * right[2] + sy * up[2] - sz * forward[2]

  return { lat: Math.asin(Math.max(-1, Math.min(1, nz))), lon: Math.atan2(ny, nx) }
}
