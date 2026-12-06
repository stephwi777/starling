import { writeFileSync } from 'node:fs'



// SETTINGS

const SIZES = { 2: 1, 3: 2, 4: 4, 12: 8 }



// HELPERS

function writeValues(out, at, type, values) {
  if (type === 2) {
    out.write(values, at, 'latin1')
    return
  }

  values.forEach((value, i) => {
    if (type === 3) out.writeUInt16LE(value, at + i * 2)
    if (type === 4) out.writeUInt32LE(value, at + i * 4)
    if (type === 12) out.writeDoubleLE(value, at + i * 8)
  })
}



// WRITING

export function writeTestTiff(file, { width, height, tile, west, north, cell, values, noData = -3.4028234663852886e38, compression = 1 }) {
  const across = Math.ceil(width / tile)
  const count = across * Math.ceil(height / tile)
  const tileBytes = tile * tile * 4
  const tags = [
    [256, 4, [width]],
    [257, 4, [height]],
    [258, 3, [32]],
    [259, 3, [compression]],
    [277, 3, [1]],
    [322, 3, [tile]],
    [323, 3, [tile]],
    [324, 4, new Array(count).fill(0)],
    [325, 4, new Array(count).fill(tileBytes)],
    [339, 3, [3]],
    [33550, 12, [cell, cell, 0]],
    [33922, 12, [0, 0, 0, west, north, 0]],
    [42113, 2, `${noData}\0`],
  ]

  let at = 8 + 2 + tags.length * 12 + 4
  const places = tags.map(([, type, data]) => {
    const size = SIZES[type] * data.length

    if (size <= 4) return null

    const place = at
    at += size + (size % 2)

    return place
  })
  const tilesAt = at

  tags[7][2] = tags[7][2].map((_, i) => tilesAt + i * tileBytes)

  const out = Buffer.alloc(tilesAt + count * tileBytes)

  out.write('II', 0, 'latin1')
  out.writeUInt16LE(42, 2)
  out.writeUInt32LE(8, 4)
  out.writeUInt16LE(tags.length, 8)

  tags.forEach(([tag, type, data], i) => {
    const entry = 10 + i * 12

    out.writeUInt16LE(tag, entry)
    out.writeUInt16LE(type, entry + 2)
    out.writeUInt32LE(data.length, entry + 4)
    if (places[i] !== null) out.writeUInt32LE(places[i], entry + 8)
    writeValues(out, places[i] ?? entry + 8, type, data)
  })

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const index = Math.floor(row / tile) * across + Math.floor(col / tile)

      out.writeFloatLE(values[row * width + col], tilesAt + index * tileBytes + ((row % tile) * tile + (col % tile)) * 4)
    }
  }

  writeFileSync(file, out)
}
