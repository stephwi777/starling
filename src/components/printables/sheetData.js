import { useId } from 'react'
import SKY from '../../sky/print/printSky.json'
import { CONSTELLATIONS } from '../../sky/catalog/constellations.js'



// INK

export const INK = '#1a1645'
export const LINE = '#8d8aa8'
export const FAINT = '#c9c7da'
export const WASH = '#f1f0f7'
export const SOFT = '#6f6c92'



// SKY DATA

export const PRINT_STARS = SKY.stars.map(([ra, dec, mag, label = '']) => ({ ra, dec, mag, label }))

export const NAMED_STARS = PRINT_STARS.filter(star => star.label && !/^[α-ω]/.test(star.label))

export const MILKY = SKY.milkyWay

export const BORDERS = SKY.borders

export const LINES = CONSTELLATIONS.flatMap(item => item.lines.map(line => line.map(([ra, dec]) => [ra * 15, dec])))

export const NAMES = CONSTELLATIONS.map(item => ({ name: item.id, ra: item.ra * 15, dec: item.dec, rank: item.rank }))

export const ECLIPTIC = Array.from({ length: 181 }, (_, i) => {
  const lambda = (i * 2 * Math.PI) / 180
  const tilt = (23.44 * Math.PI) / 180
  const ra = (Math.atan2(Math.sin(lambda) * Math.cos(tilt), Math.cos(lambda)) * 180) / Math.PI
  const dec = (Math.asin(Math.sin(lambda) * Math.sin(tilt)) * 180) / Math.PI

  return [(ra + 360) % 360, dec]
})



// HELPERS

export function useClip() {
  return `clip${useId().replace(/[^a-zA-Z0-9]/g, '')}`
}

export function starRadius(mag, large = false) {
  return Math.max(0.5, 2.7 - 0.44 * mag) * (large ? 1.25 : 1)
}

export function polyline(points) {
  return points.map((point, i) => `${i ? 'L' : 'M'}${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join(' ')
}

export function upright(angle) {
  const turn = 90 - angle

  return Math.sin((angle * Math.PI) / 180) < -0.05 ? turn + 180 : turn
}

export function insideRings(rings, point) {
  let inside = false

  rings.forEach(ring => {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]

      if ((yi > point[1]) !== (yj > point[1]) && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) inside = !inside
    }
  })

  return inside
}

export const SOFT_TYPE = { fontVariationSettings: "'SOFT' 100" }
