import { deflateSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { readPng } from './png.mjs'



// HELPERS

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length)

  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, 'ascii')
  Buffer.from(data).copy(out, 8)

  return out
}

function paeth(a, b, c) {
  const p = a + b - c
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]

  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

function makePng(width, height, filters, { colorType = 2 } = {}) {
  const head = Buffer.alloc(13)
  const rows = []
  let above = new Array(width * 3).fill(0)

  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  head[9] = colorType

  for (let y = 0; y < height; y++) {
    const raw = Array.from({ length: width }, (_, x) => [10 + x + 4 * y, 20 + x + 4 * y, 30 + x + 4 * y]).flat()
    const filter = filters[y]
    const row = raw.map((value, i) => {
      const left = i >= 3 ? raw[i - 3] : 0
      const up = above[i]
      const corner = i >= 3 ? above[i - 3] : 0
      const guess = [0, left, up, Math.floor((left + up) / 2), paeth(left, up, corner)][filter]

      return (value - guess + 256) % 256
    })

    rows.push(filter, ...row)
    above = raw
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  return new Uint8Array(Buffer.concat([signature, chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(rows))), chunk('IEND', [])]))
}



// READING

test('reads an 8-bit RGB PNG with every row filter', () => {
  const png = makePng(3, 5, [0, 1, 2, 3, 4])
  const { width, height, pixels } = readPng(png)

  expect([width, height]).toEqual([3, 5])
  expect([...pixels.slice(0, 4)]).toEqual([10, 20, 30, 255])
  expect([...pixels.slice(-4)]).toEqual([28, 38, 48, 255])
})

test('refuses PNGs it can’t read instead of guessing', () => {
  expect(() => readPng(makePng(2, 2, [0, 0], { colorType: 3 }))).toThrow('Unsupported PNG')
})
