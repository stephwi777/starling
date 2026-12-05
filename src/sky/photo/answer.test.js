import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { answerOf, properName } from './answer.js'

const bytes = new Uint8Array(fs.readFileSync(new URL('./test-data/orion-dune.wcs.fits', import.meta.url)))
const calibration = { ra: 71.4, dec: 0.5, radius: 43, pixscale: 132.2, orientation: 318.4, parity: 1 }

function item(pixelx, pixely) {
  return { type: 'bright', names: ['x'], pixelx, pixely, radius: 0, vmag: 4 }
}

describe('answerOf', () => {
  const answer = answerOf(bytes, { annotations: [item(2100, 100), item(770.5685, 167.4)] }, calibration)

  it('drops annotations outside the frame', () => {
    expect(answer.annotations).toHaveLength(1)
  })

  it('moves pixels to start at 0', () => {
    expect(answer.annotations[0].x).toBeCloseTo(769.5685, 4)
  })

  it('keeps the calibration astrometry sent', () => {
    expect(answer.calibration).toEqual({ ra: 71.4, dec: 0.5, pixscale: 132.2, orientation: 318.4, parity: 1 })
    expect(answer.wcs.width).toBe(2000)
  })
})

describe('properName', () => {
  it('takes the first name of the second entry', () => {
    expect(properName(['α Ori / 58 Ori', 'Betelgeuse / Al Mankib / Betelgeux'])).toBe('Betelgeuse')
  })

  it('returns null when there is only a catalog entry', () => {
    expect(properName(['18 Tau'])).toBeNull()
  })
})
