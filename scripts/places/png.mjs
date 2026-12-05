import { inflateSync } from 'node:zlib'



// SETTINGS

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]



// HELPERS

function unsupported() {
  return new Error('Unsupported PNG')
}

function paeth(a, b, c) {
  const p = a + b - c
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]

  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}



// READING

export function readPng(bytes) {
  const data = Buffer.from(bytes)

  if (!SIGNATURE.every((value, i) => data[i] === value)) throw unsupported()

  const parts = []
  let width = 0
  let height = 0

  for (let at = 8; at < data.length; ) {
    const length = data.readUInt32BE(at)
    const type = data.toString('ascii', at + 4, at + 8)
    const body = data.subarray(at + 8, at + 8 + length)

    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      if (body[8] !== 8 || body[9] !== 2 || body[12] !== 0) throw unsupported()
    }

    if (type === 'IDAT') parts.push(body)
    if (type === 'IEND') break

    at += 12 + length
  }

  if (!width || !parts.length) throw unsupported()

  const raw = inflateSync(Buffer.concat(parts))
  const stride = width * 3
  const rows = new Uint8Array(stride * height)
  const pixels = new Uint8ClampedArray(width * height * 4)

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const from = y * (stride + 1) + 1

    for (let i = 0; i < stride; i++) {
      const left = i >= 3 ? rows[y * stride + i - 3] : 0
      const up = y > 0 ? rows[(y - 1) * stride + i] : 0
      const corner = i >= 3 && y > 0 ? rows[(y - 1) * stride + i - 3] : 0
      const guess = [0, left, up, (left + up) >> 1, paeth(left, up, corner)][filter]

      if (guess === undefined) throw unsupported()

      rows[y * stride + i] = (raw[from + i] + guess) & 255
    }
  }

  for (let p = 0; p < width * height; p++) {
    pixels.set(rows.subarray(p * 3, p * 3 + 3), p * 4)
    pixels[p * 4 + 3] = 255
  }

  return { width, height, pixels }
}
