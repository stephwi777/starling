import { altAzOf, direction, project } from './view.js'



// SETTINGS

const RAD = Math.PI / 180

export const FOUND = 4
export const EDGE = { side: 30, top: 90, bottom: 110 }
export const TOP = 85
export const ARROW_TOP = 200



// WORDS

function apart(view, v) {
  const f = direction(view.az, view.alt)
  const dot = f[0] * v[0] + f[1] * v[1] + f[2] * v[2]

  return Math.acos(Math.max(-1, Math.min(1, dot))) / RAD
}

function offsets(view, v) {
  const { alt, az } = altAzOf(v)
  const turn = ((az - view.az + 540) % 360) - 180

  if (alt <= TOP) return { turn, tilt: alt - view.alt }

  return { turn: 0, tilt: alt >= view.alt || Math.abs(turn) > 90 ? apart(view, v) : -apart(view, v) }
}

function amount(degrees, advanced) {
  const fists = Math.round(degrees / 10)
  const words = degrees < 8 ? 'a little' : `about ${fists} fist${fists > 1 ? 's' : ''}`

  return advanced ? `${words} (${Math.round(degrees)}°)` : words
}

export function guideWords(view, v, advanced = false) {
  const { turn, tilt } = offsets(view, v)
  const parts = []

  if (Math.abs(turn) > 150) parts.push('Turn around')
  else if (Math.abs(turn) > 3) parts.push(`Turn ${turn > 0 ? 'right' : 'left'} ${amount(Math.abs(turn), advanced)}`)
  if (Math.abs(tilt) > 3) parts.push(`${parts.length ? 'tilt' : 'Tilt'} ${tilt > 0 ? 'up' : 'down'} ${amount(Math.abs(tilt), advanced)}`)

  return parts.length ? parts.join(' and ') + '.' : 'Almost there.'
}



// FOUND

export function isFound(view, v) {
  return apart(view, v) < FOUND
}



// ARROW

export function arrowSpot(cam, view, v, width, height) {
  const p = project(cam, v)

  if (p && p[2] > 0 && p[0] > EDGE.side && p[0] < width - EDGE.side && p[1] > EDGE.top && p[1] < height - EDGE.bottom) return null

  const { turn, tilt } = offsets(view, v)
  const angle = ((Math.atan2(-tilt, turn * Math.cos(view.alt * RAD)) / RAD + (view.roll ?? 0)) % 360 + 360) % 360
  const rx = width / 2 - 44
  const ry = height / 2 - 130

  return { x: width / 2 + Math.cos(angle * RAD) * rx, y: Math.max(ARROW_TOP, height / 2 + Math.sin(angle * RAD) * ry), angle }
}
