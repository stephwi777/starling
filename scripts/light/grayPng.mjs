import { crc32, deflateSync } from 'node:zlib'



// SETTINGS

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const DEPTH = 8
const GRAY = 0



// HELPERS

function chunk(type, data) {
  const head = Buffer.alloc(8)
  const tail = Buffer.alloc(4)

  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'latin1')
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0)

  return Buffer.concat([head, data, tail])
}

function header(width, height) {
  const data = Buffer.alloc(13)

  data.writeUInt32BE(width, 0)
  data.writeUInt32BE(height, 4)
  data[8] = DEPTH
  data[9] = GRAY

  return data
}

function filteredRows(width, height, values) {
  const rows = Buffer.alloc((width + 1) * height)

  for (let y = 0; y < height; y++) rows.set(values.subarray(y * width, (y + 1) * width), y * (width + 1) + 1)

  return rows
}



// PNG

export function writeGrayPng(width, height, values) {
  const pixels = deflateSync(filteredRows(width, height, values), { level: 9 })

  return Buffer.concat([SIGNATURE, chunk('IHDR', header(width, height)), chunk('IDAT', pixels), chunk('IEND', Buffer.alloc(0))])
}
