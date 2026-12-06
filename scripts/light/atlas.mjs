import { closeSync, fstatSync, openSync, readSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'



// SETTINGS

export const ATLAS_FILE = join(homedir(), 'astronomy-data/gfz-atlas/unpacked/World_Atlas_2015.tif')

const TILES_KEPT = 256
const SIZES = { 2: 1, 3: 2, 4: 4, 12: 8 }

const TAGS = {
  width: 256,
  height: 257,
  bits: 258,
  compression: 259,
  samples: 277,
  tileWidth: 322,
  tileHeight: 323,
  tileOffsets: 324,
  sampleFormat: 339,
  scale: 33550,
  tiepoint: 33922,
  noData: 42113,
}



// TILE MEMORY

export function recent(limit, make) {
  const kept = new Map()

  return key => {
    const value = kept.has(key) ? kept.get(key) : make(key)

    kept.delete(key)
    kept.set(key, value)
    if (kept.size > limit) kept.delete(kept.keys().next().value)

    return value
  }
}



// PATHS

export function atlasPath(argv) {
  const at = argv.indexOf('--atlas')

  return at >= 0 && argv[at + 1] ? argv[at + 1] : ATLAS_FILE
}



// HELPERS

function refuse(what) {
  return new Error(`Not the atlas file Starling expects: ${what}`)
}

function reader(fd) {
  return (at, length) => {
    const bytes = Buffer.alloc(length)

    readSync(fd, bytes, 0, length, at)

    return bytes
  }
}

function readTags(read) {
  const head = read(0, 8)

  if (head.toString('latin1', 0, 2) !== 'II' || head.readUInt16LE(2) !== 42) throw refuse('not a little-endian TIFF')

  const start = head.readUInt32LE(4)
  const count = read(start, 2).readUInt16LE(0)
  const entries = read(start + 2, count * 12)
  const tags = new Map()

  for (let i = 0; i < count; i++) {
    const entry = entries.subarray(i * 12, i * 12 + 12)
    const type = entry.readUInt16LE(2)
    const length = entry.readUInt32LE(4)
    const size = (SIZES[type] ?? 0) * length

    if (!size) continue

    const data = size <= 4 ? entry.subarray(8, 8 + size) : read(entry.readUInt32LE(8), size)
    const values = type === 2 ? data.toString('latin1').replace(/\0+$/, '') : Array.from({ length }, (_, k) => valueOf(data, type, k))

    tags.set(entry.readUInt16LE(0), values)
  }

  return tags
}

function valueOf(data, type, k) {
  if (type === 3) return data.readUInt16LE(k * 2)
  if (type === 4) return data.readUInt32LE(k * 4)

  return data.readDoubleLE(k * 8)
}

function layout(tags) {
  const one = name => tags.get(TAGS[name])?.[0]

  if (!tags.has(TAGS.tileWidth) || !tags.has(TAGS.tileOffsets)) throw refuse('not tiled')
  if ((one('compression') ?? 1) !== 1) throw refuse(`compressed (method ${one('compression')})`)
  if ((one('samples') ?? 1) !== 1) throw refuse(`${one('samples')} samples per pixel`)
  if (one('bits') !== 32 || one('sampleFormat') !== 3) throw refuse('not 32-bit float')

  const scale = tags.get(TAGS.scale)
  const tiepoint = tags.get(TAGS.tiepoint)

  if (!scale || !tiepoint) throw refuse('no map position')
  if (scale[0] !== scale[1]) throw refuse('cells are not square')

  return {
    width: one('width'),
    height: one('height'),
    tileWidth: one('tileWidth'),
    tileHeight: one('tileHeight'),
    offsets: tags.get(TAGS.tileOffsets),
    cell: scale[0],
    west: tiepoint[3] - tiepoint[0] * scale[0],
    north: tiepoint[4] + tiepoint[1] * scale[1],
    noData: Math.fround(Number(tags.get(TAGS.noData) ?? NaN)),
  }
}



// READING

export function openAtlas(path) {
  let fd

  try {
    fd = openSync(path, 'r')
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Atlas not found at ${path}. Unzip World_Atlas_2015.tif there or pass --atlas <path>.`)
    throw error
  }

  let grid

  try {
    grid = layout(readTags(reader(fd)))

    if (Math.max(...grid.offsets) + grid.tileWidth * grid.tileHeight * 4 > fstatSync(fd).size) throw refuse('the file is cut short')
  } catch (error) {
    closeSync(fd)
    throw error
  }

  const { width, height, tileWidth, tileHeight, offsets, cell, west, north, noData } = grid
  const across = Math.ceil(width / tileWidth)

  const readTile = index => {
    const cells = new Float32Array(tileWidth * tileHeight)

    if (offsets[index]) readSync(fd, new Uint8Array(cells.buffer), 0, cells.byteLength, offsets[index])

    for (let i = 0; i < cells.length; i++) {
      const v = cells[i]

      if (!(Number.isFinite(v) && v > 0) || v === noData) cells[i] = 0
    }

    return cells
  }

  const tile = recent(TILES_KEPT, readTile)

  const value = (col, row) => {
    if (!(col >= 0 && col < width && row >= 0 && row < height)) return 0

    const cells = tile(Math.floor(row / tileHeight) * across + Math.floor(col / tileWidth))

    return cells[(row % tileHeight) * tileWidth + (col % tileWidth)]
  }

  const band = (top, bottom) => {
    const out = new Float32Array(Math.max(0, bottom - top) * width)
    const [from, to] = [Math.max(top, 0), Math.min(bottom, height)]

    for (let tileRow = Math.floor(from / tileHeight); tileRow * tileHeight < to; tileRow++) {
      for (let tileCol = 0; tileCol < across; tileCol++) {
        const cells = readTile(tileRow * across + tileCol)
        const cols = Math.min(tileWidth, width - tileCol * tileWidth)

        for (let row = Math.max(from, tileRow * tileHeight); row < Math.min(to, (tileRow + 1) * tileHeight); row++) {
          const inTile = (row - tileRow * tileHeight) * tileWidth

          out.set(cells.subarray(inTile, inTile + cols), (row - top) * width + tileCol * tileWidth)
        }
      }
    }

    return out
  }

  return { width, height, west, north, cell, value, band, close: () => closeSync(fd) }
}
