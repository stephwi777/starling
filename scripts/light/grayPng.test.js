import { inflateSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { writeGrayPng } from './grayPng.mjs'



// HELPERS

function chunks(png) {
  const found = []
  let at = 8

  while (at < png.length) {
    const length = png.readUInt32BE(at)

    found.push({ type: png.toString('latin1', at + 4, at + 8), data: png.subarray(at + 8, at + 8 + length) })
    at += 12 + length
  }

  return found
}



// TESTS

test('writes a grayscale PNG with the right header and rows', () => {
  const values = Uint8Array.from([25, 50, 75, 100, 125, 150, 175, 200, 225, 25, 25, 25])
  const png = writeGrayPng(4, 3, values)
  const found = chunks(png)
  const header = found[0].data
  const rows = inflateSync(Buffer.concat(found.filter(chunk => chunk.type === 'IDAT').map(chunk => chunk.data)))

  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  expect(found.map(chunk => chunk.type)).toEqual(['IHDR', 'IDAT', 'IEND'])
  expect(header.readUInt32BE(0)).toBe(4)
  expect(header.readUInt32BE(4)).toBe(3)
  expect([...header.subarray(8)]).toEqual([8, 0, 0, 0, 0])
  expect([...rows]).toEqual([0, 25, 50, 75, 100, 0, 125, 150, 175, 200, 0, 225, 25, 25, 25])
})

test('a flat ocean tile is tiny', () => {
  expect(writeGrayPng(256, 256, new Uint8Array(65536).fill(25)).length).toBeLessThan(400)
})
