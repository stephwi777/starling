import * as Astronomy from 'astronomy-engine'



// SETTINGS

const RAD = Math.PI / 180



// ANGLES

export function angleBetween(a, b) {
  const cos = Math.sin(a.dec * RAD) * Math.sin(b.dec * RAD) + Math.cos(a.dec * RAD) * Math.cos(b.dec * RAD) * Math.cos((a.ra - b.ra) * RAD)

  return Math.acos(Math.max(-1, Math.min(1, cos))) / RAD
}

export function stereoScale(fov, width) {
  return (width / 2) / (2 * Math.tan((fov / 4) * RAD))
}

export function circleRadius(fov, width, degrees) {
  return 2 * stereoScale(fov, width) * Math.tan((degrees / 4) * RAD)
}



// FINDER VIEW

export function finderView({ center, fov, box, mirror = false, loose = false }) {
  const a0 = center.ra * RAD
  const d0 = center.dec * RAD
  const scale = stereoScale(fov, box.w)
  const flip = mirror ? -1 : 1

  return (ra, dec) => {
    const a = ra * RAD
    const d = dec * RAD
    const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0)

    if (cosc < (loose ? -0.98 : 0.2)) return null

    const k = 2 / (1 + cosc)
    const x = k * Math.cos(d) * Math.sin(a - a0)
    const y = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0))
    const sx = box.x + box.w / 2 - scale * x * flip
    const sy = box.y + box.h / 2 - scale * y

    if (!loose && (sx < box.x - 20 || sx > box.x + box.w + 20 || sy < box.y - 20 || sy > box.y + box.h + 20)) return null

    return [sx, sy]
  }
}



// WHOLE SKY VIEW

export function siderealDegrees(time, longitude) {
  return ((Astronomy.SiderealTime(time) + longitude / 15) * 15 + 720) % 360
}

export function altAz(ra, dec, sidereal, latitude) {
  const hourAngle = (sidereal - ra) * RAD
  const lat = latitude * RAD
  const d = dec * RAD
  const alt = Math.asin(Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(hourAngle))
  const az = Math.atan2(-Math.cos(d) * Math.sin(hourAngle), Math.sin(d) * Math.cos(lat) - Math.cos(d) * Math.sin(lat) * Math.cos(hourAngle))

  return { alt: alt / RAD, az: (az / RAD + 360) % 360 }
}

export function domePoint(cx, cy, radius, alt, az) {
  const r = radius * Math.tan(((90 - alt) / 2) * RAD)

  return [cx - r * Math.sin(az * RAD), cy - r * Math.cos(az * RAD)]
}

export function skyView({ cx, cy, radius, sidereal, latitude, loose = false }) {
  return (ra, dec) => {
    const { alt, az } = altAz(ra, dec, sidereal, latitude)

    if (alt < (loose ? -88 : -12)) return null

    return domePoint(cx, cy, radius, alt, az)
  }
}
