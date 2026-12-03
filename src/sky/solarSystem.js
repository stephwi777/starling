import * as Astronomy from 'astronomy-engine'



// SETTINGS

export const SQUEEZE = 0.4

const DAY = 24 * 60 * 60 * 1000
const STEPS = 180
const ROTATE = Astronomy.Rotation_EQJ_ECL()



// POSITIONS

export function helio(name, time) {
  const { x, y, z } = Astronomy.RotateVector(ROTATE, Astronomy.HelioVector(name, new Date(time)))

  return { x, y, z }
}

export function length({ x, y, z }) {
  return Math.hypot(x, y, z)
}

export function squeeze(point, power) {
  const distance = length(point)
  if (distance === 0) return point
  const scale = distance ** power / distance

  return { x: point.x * scale, y: point.y * scale, z: point.z * scale }
}



// PROJECTION

export function project(point, view, scale, center) {
  const turn = (view.turn * Math.PI) / 180
  const tilt = (view.tilt * Math.PI) / 180
  const x = point.x * Math.cos(turn) - point.y * Math.sin(turn)
  const y = point.x * Math.sin(turn) + point.y * Math.cos(turn)
  const down = -(y * Math.cos(tilt)) - point.z * Math.sin(tilt)
  const depth = -y * Math.sin(tilt) + point.z * Math.cos(tilt)

  return { x: center.x + x * scale, y: center.y + down * scale, depth }
}



// ORBITS

export function sampleOrbit(body, time) {
  const span = body.years * 365.25 * DAY
  const start = body.name === 'Pluto' ? time - span / 2 : time

  return Array.from({ length: STEPS }, (_, i) => helio(body.name, start + (span * i) / STEPS))
}



// FIT

export function fitScale({ width, height, tilt, zoom, power, showPluto }) {
  const edge = Math.max(28, Math.min(40, width * 0.1))
  const fit = Math.min(width / 2 - edge, (height / 2 - 28) / Math.max(Math.cos((tilt * Math.PI) / 180), 0.3))
  const reach = (showPluto ? 49.5 : 30.5) ** power

  return (fit / reach) * zoom
}



// EASING

export function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
}
