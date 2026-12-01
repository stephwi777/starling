import { stereoScale } from '../print/projections.js'



// SETTINGS

const RAD = Math.PI / 180
const CARD_SPOT = 0.22
const SHEET_TOP = 0.38
const DEEP_PICK_FOV = 50



// CARD LIFT

export function cardLift(alt, fov, width, height) {
  const above = height / 2 - CARD_SPOT * height
  const tilt = 2 * Math.atan(above / (2 * stereoScale(fov, width))) / RAD

  return Math.max(-90, Math.min(90, alt - tilt))
}



// TAP UNDER THE SHEET

export function coveredBySheet(point, height) {
  return !point || point[1] > SHEET_TOP * height
}



// FIND ZOOM

export function pickFov(item, fov) {
  return item.kind === 'deep' ? Math.min(fov, DEEP_PICK_FOV) : fov
}
