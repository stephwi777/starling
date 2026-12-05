import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readHeader } from './fits.js'

const bytes = new Uint8Array(fs.readFileSync(new URL('./test-data/orion-dune.wcs.fits', import.meta.url)))

describe('readHeader', () => {
  const header = readHeader(bytes)

  it('reads numbers', () => {
    expect(header.CRVAL1).toBe(79.7129345638)
    expect(header.IMAGEW).toBe(2000)
    expect(header.IMAGEH).toBe(1261)
    expect(header.A_ORDER).toBe(2)
  })

  it('reads trimmed strings', () => {
    expect(header.CTYPE1).toBe('RA---TAN-SIP')
  })
})
