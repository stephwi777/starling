import { readHeader } from './fits.js'



// SETTINGS

const RAD = Math.PI / 180



// READING

function termsOf(header, name) {
  const order = header[`${name}_ORDER`]

  if (order === undefined) return []

  const terms = []

  for (let p = 0; p <= order; p += 1) {
    for (let q = 0; p + q <= order; q += 1) {
      const coef = header[`${name}_${p}_${q}`]
      if (coef) terms.push([p, q, coef])
    }
  }

  return terms
}

export function readWcs(bytes) {
  const header = readHeader(bytes)
  const hasSip = header.A_ORDER !== undefined

  return {
    crval: [header.CRVAL1, header.CRVAL2],
    crpix: [header.CRPIX1, header.CRPIX2],
    cd: [
      [header.CD1_1, header.CD1_2],
      [header.CD2_1, header.CD2_2],
    ],
    sip: hasSip
      ? {
          a: termsOf(header, 'A'),
          b: termsOf(header, 'B'),
          ap: termsOf(header, 'AP'),
          bp: termsOf(header, 'BP'),
        }
      : null,
    width: header.IMAGEW,
    height: header.IMAGEH,
  }
}



// DISTORTION

function addTerms(terms, u, v) {
  let sum = 0

  for (const [p, q, coef] of terms) {
    sum += coef * u ** p * v ** q
  }

  return sum
}



// SKY TO PIXEL

export function skyToPixel(wcs, raDeg, decDeg) {
  const [ra0, dec0] = wcs.crval.map((d) => d * RAD)
  const ra = raDeg * RAD
  const dec = decDeg * RAD

  const cosC =
    Math.sin(dec0) * Math.sin(dec) +
    Math.cos(dec0) * Math.cos(dec) * Math.cos(ra - ra0)

  if (cosC <= 0) return null

  const xi = (Math.cos(dec) * Math.sin(ra - ra0)) / cosC / RAD
  const eta =
    (Math.cos(dec0) * Math.sin(dec) -
      Math.sin(dec0) * Math.cos(dec) * Math.cos(ra - ra0)) /
    cosC /
    RAD

  const [[c11, c12], [c21, c22]] = wcs.cd
  const det = c11 * c22 - c12 * c21

  let u = (c22 * xi - c12 * eta) / det
  let v = (-c21 * xi + c11 * eta) / det

  if (wcs.sip) {
    const du = addTerms(wcs.sip.ap, u, v)
    const dv = addTerms(wcs.sip.bp, u, v)
    u += du
    v += dv
  }

  return { x: u + wcs.crpix[0] - 1, y: v + wcs.crpix[1] - 1 }
}



// PIXEL TO SKY

export function pixelToSky(wcs, x, y) {
  let u = x + 1 - wcs.crpix[0]
  let v = y + 1 - wcs.crpix[1]

  if (wcs.sip) {
    const du = addTerms(wcs.sip.a, u, v)
    const dv = addTerms(wcs.sip.b, u, v)
    u += du
    v += dv
  }

  const [[c11, c12], [c21, c22]] = wcs.cd
  const xi = (c11 * u + c12 * v) * RAD
  const eta = (c21 * u + c22 * v) * RAD

  const [ra0, dec0] = wcs.crval.map((d) => d * RAD)

  const dec = Math.asin(
    (Math.sin(dec0) + eta * Math.cos(dec0)) / Math.sqrt(1 + xi * xi + eta * eta),
  )
  const ra = ra0 + Math.atan2(xi, Math.cos(dec0) - eta * Math.sin(dec0))

  return { ra: (((ra / RAD) % 360) + 360) % 360, dec: dec / RAD }
}



// FIELD

function angleBetween(a, b) {
  const p = a.dec * RAD
  const q = b.dec * RAD
  const cos =
    Math.sin(p) * Math.sin(q) +
    Math.cos(p) * Math.cos(q) * Math.cos((a.ra - b.ra) * RAD)

  return Math.acos(Math.min(1, cos)) / RAD
}

export function fieldOf(wcs) {
  const { width, height } = wcs
  const midX = width / 2
  const midY = height / 2

  return {
    width: angleBetween(pixelToSky(wcs, 0, midY), pixelToSky(wcs, width, midY)),
    height: angleBetween(pixelToSky(wcs, midX, 0), pixelToSky(wcs, midX, height)),
    center: pixelToSky(wcs, midX, midY),
  }
}
