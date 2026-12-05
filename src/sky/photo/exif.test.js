import { describe, it, expect } from 'vitest'
import { readExif, takenAt, widthHint } from './exif.js'



// HELPERS

function ascii(text) {
  return [...text].map((c) => c.charCodeAt(0)).concat(0)
}

function buildJpeg(little) {
  const u16 = (n) => (little ? [n & 255, n >> 8] : [n >> 8, n & 255])
  const u32 = (n) =>
    little
      ? [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >> 24]
      : [n >> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]
  const entry = (tag, type, count, value) => [...u16(tag), ...u16(type), ...u32(count), ...value]

  const taken = ascii('2020:07:20 21:54:13')
  const offset = ascii('-07:00')

  const ifd0Size = 2 + 2 * 12 + 4
  const exifStart = 8 + ifd0Size
  const exifSize = 2 + 3 * 12 + 4
  const takenStart = exifStart + exifSize
  const offsetStart = takenStart + taken.length
  const gpsStart = offsetStart + offset.length

  const tiff = [
    ...(little ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8),
    ...u16(2),
    ...entry(0x8769, 4, 1, u32(exifStart)),
    ...entry(0x8825, 4, 1, u32(gpsStart)),
    ...u32(0),
    ...u16(3),
    ...entry(0x9003, 2, taken.length, u32(takenStart)),
    ...entry(0x9011, 2, offset.length, u32(offsetStart)),
    ...entry(0xa405, 3, 1, [...u16(24), 0, 0]),
    ...u32(0),
    ...taken,
    ...offset,
    ...u16(1),
    ...entry(0x0001, 2, 2, [78, 0, 0, 0]),
    ...u32(0),
  ]

  const app1 = [...ascii('Exif'), 0, ...tiff]
  const length = app1.length + 2

  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, length >> 8, length & 255, ...app1, 0xff, 0xd9]).buffer
}



// READ EXIF

describe('readExif', () => {
  const expected = { taken: '2020:07:20 21:54:13', offset: '-07:00', focal35: 24 }

  it('reads the time, offset and lens from a little-endian photo', () => {
    expect(readExif(buildJpeg(true))).toEqual(expected)
  })

  it('reads the same from a big-endian photo', () => {
    expect(readExif(buildJpeg(false))).toEqual(expected)
  })

  it('returns only the three keys', () => {
    expect(Object.keys(readExif(buildJpeg(true))).sort()).toEqual(['focal35', 'offset', 'taken'])
  })

  it('returns all null for a PNG', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).buffer
    expect(readExif(png)).toEqual({ taken: null, offset: null, focal35: null })
  })

  it('returns all null for a cut-off JPEG without throwing', () => {
    expect(readExif(buildJpeg(true).slice(0, 40))).toEqual({ taken: null, offset: null, focal35: null })
  })
})



// TAKEN AT

describe('takenAt', () => {
  it('uses the place time zone when there is no offset', () => {
    const date = takenAt({ taken: '2020:07:20 21:54:13', offset: null }, 'America/Los_Angeles')
    expect(date.toISOString()).toBe('2020-07-21T04:54:13.000Z')
  })

  it('prefers the offset over the time zone', () => {
    const date = takenAt({ taken: '2020:07:20 21:54:13', offset: '-07:00' }, 'Asia/Tokyo')
    expect(date.toISOString()).toBe('2020-07-21T04:54:13.000Z')
  })

  it('is null when there is no time', () => {
    expect(takenAt({ taken: null })).toBeNull()
  })
})



// WIDTH HINT

describe('widthHint', () => {
  it('gives a range of widths in degrees', () => {
    expect(widthHint(26)).toEqual({ lower: 34, upper: 91 })
    expect(widthHint(18)).toEqual({ lower: 45, upper: 117 })
  })

  it('is null without a lens', () => {
    expect(widthHint(null)).toBeNull()
  })
})
