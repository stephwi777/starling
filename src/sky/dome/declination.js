import { COEFFICIENTS, EPOCH } from './wmm2025.js'



// SETTINGS

const RAD = Math.PI / 180
const EQUATOR_KM = 6378.137
const FLATTENING = 1 / 298.257223563
const ECCENTRICITY_SQUARED = FLATTENING * (2 - FLATTENING)
const REFERENCE_KM = 6371.2
const LAST_YEAR = EPOCH + 5
const DEGREE = 12



// DECIMAL YEAR

function decimalYear(date) {
  const year = date.getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  const value = year + (date.getTime() - start) / (end - start)

  return Math.min(LAST_YEAR, Math.max(EPOCH, value))
}



// GEOCENTRIC

function geocentric(latitude) {
  const phi = latitude * RAD
  const sinPhi = Math.sin(phi)
  const radius = EQUATOR_KM / Math.sqrt(1 - ECCENTRICITY_SQUARED * sinPhi * sinPhi)
  const p = radius * Math.cos(phi)
  const z = radius * (1 - ECCENTRICITY_SQUARED) * sinPhi

  return { phi, radius: Math.hypot(p, z), latitude: Math.asin(z / Math.hypot(p, z)) }
}



// LEGENDRE

function legendre(latitude) {
  const x = Math.sin(latitude)
  const s = Math.cos(latitude)
  const size = DEGREE + 1
  const p = Array.from({ length: size }, () => new Array(size).fill(0))
  const d = Array.from({ length: size }, () => new Array(size).fill(0))

  p[0][0] = 1

  for (let n = 1; n <= DEGREE; n++) {
    for (let m = 0; m <= n; m++) {
      if (n === m) {
        const k = n === 1 ? 1 : Math.sqrt(1 - 1 / (2 * n))
        p[n][n] = k * s * p[n - 1][n - 1]
        d[n][n] = k * (s * d[n - 1][n - 1] - x * p[n - 1][n - 1])
      } else {
        const back = n - 2 >= m ? Math.sqrt((n - 1) * (n - 1) - m * m) : 0
        const below = n - 2 >= m ? p[n - 2][m] : 0
        const belowSlope = n - 2 >= m ? d[n - 2][m] : 0
        const scale = Math.sqrt(n * n - m * m)
        p[n][m] = ((2 * n - 1) * x * p[n - 1][m] - back * below) / scale
        d[n][m] = ((2 * n - 1) * (s * p[n - 1][m] + x * d[n - 1][m]) - back * belowSlope) / scale
      }
    }
  }

  return { p, d }
}



// DECLINATION

export function declination(latitude, longitude, date) {
  const t = decimalYear(date) - EPOCH
  const clamped = Math.max(-89.999, Math.min(89.999, latitude))
  const place = geocentric(clamped)
  const lambda = longitude * RAD
  const { p, d } = legendre(place.latitude)
  const ratio = REFERENCE_KM / place.radius

  let north = 0
  let east = 0
  let down = 0

  for (const [n, m, g, h, gDot, hDot] of COEFFICIENTS) {
    const gt = g + t * gDot
    const ht = h + t * hDot
    const power = Math.pow(ratio, n + 2)
    const cosine = Math.cos(m * lambda)
    const sine = Math.sin(m * lambda)

    north -= power * (gt * cosine + ht * sine) * d[n][m]
    east += power * m * (gt * sine - ht * cosine) * p[n][m]
    down -= power * (n + 1) * (gt * cosine + ht * sine) * p[n][m]
  }

  east /= Math.cos(place.latitude)

  const shift = place.latitude - place.phi
  const x = north * Math.cos(shift) - down * Math.sin(shift)

  return Math.atan2(east, x) / RAD
}
