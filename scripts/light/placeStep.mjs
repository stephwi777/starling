// ROUNDING

export const round4 = value => Math.round(value * 10000) / 10000

export function roundedPlace(longitude, latitude, stepAt) {
  const lon = round4(longitude)
  const lat = round4(latitude)

  return { longitude: lon, latitude: lat, step: stepAt(lon, lat) }
}
