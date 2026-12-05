import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fieldOf, pixelToSky, readWcs, skyToPixel } from './wcs.js'

const wcs = readWcs(new Uint8Array(fs.readFileSync(new URL('./test-data/orion-dune.wcs.fits', import.meta.url))))
const betelgeuse = { ra: 88.7929, dec: 7.4071 }
const rigel = { ra: 78.6345, dec: -8.2016 }

function expectNear(point, x, y) {
  expect(Math.abs(point.x - x)).toBeLessThan(0.5)
  expect(Math.abs(point.y - y)).toBeLessThan(0.5)
}

describe('skyToPixel', () => {
  it('puts Betelgeuse and Rigel where astrometry.net does', () => {
    expectNear(skyToPixel(wcs, betelgeuse.ra, betelgeuse.dec), 769.57, 166.41)
    expectNear(skyToPixel(wcs, rigel.ra, rigel.dec), 683.14, 684.54)
  })

  it('returns null behind the camera', () => {
    expect(skyToPixel(wcs, 259.71, -10.16)).toBeNull()
  })
})

describe('pixelToSky', () => {
  it('undoes skyToPixel', () => {
    for (const star of [betelgeuse, rigel]) {
      const { x, y } = skyToPixel(wcs, star.ra, star.dec)
      const back = pixelToSky(wcs, x, y)
      expect(Math.abs(back.ra - star.ra)).toBeLessThan(0.01)
      expect(Math.abs(back.dec - star.dec)).toBeLessThan(0.01)
    }
  })

  it('undoes skyToPixel without distortion terms', () => {
    const plain = { ...wcs, sip: null }

    for (const star of [betelgeuse, rigel]) {
      const { x, y } = skyToPixel(plain, star.ra, star.dec)
      const back = pixelToSky(plain, x, y)
      expect(Math.abs(back.ra - star.ra)).toBeLessThan(0.01)
      expect(Math.abs(back.dec - star.dec)).toBeLessThan(0.01)
    }
  })
})

describe('fieldOf', () => {
  it('measures the width and finds the center', () => {
    const field = fieldOf(wcs)
    expect(Math.abs(field.width - 64.3)).toBeLessThan(0.3)
    expect(Math.abs(field.center.ra - 71.33)).toBeLessThan(0.2)
    expect(Math.abs(field.center.dec - 0.49)).toBeLessThan(0.2)
  })
})
