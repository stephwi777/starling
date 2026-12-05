import { readWcs } from './wcs.js'



// ANSWER

export function properName(names) {
  if (!names || names.length < 2) return null

  return names[1].split(' / ')[0]
}

export function answerOf(wcsBytes, annotationsJson, calibration) {
  const wcs = readWcs(wcsBytes)

  const annotations = annotationsJson.annotations
    .map((item) => ({
      type: item.type,
      names: item.names,
      x: item.pixelx - 1,
      y: item.pixely - 1,
      radius: item.radius,
      vmag: item.vmag,
    }))
    .filter((item) => item.x >= 0 && item.x < wcs.width && item.y >= 0 && item.y < wcs.height)

  const { ra, dec, pixscale, orientation, parity } = calibration

  return {
    wcs,
    annotations,
    calibration: { ra, dec, pixscale, orientation, parity },
  }
}
