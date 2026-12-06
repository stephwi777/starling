import { STEPS_MAX_ZOOM, TILE, skyStep, tilePoint } from '../../src/map/lightSteps.js'



// SETTINGS

const HALF = TILE / 2



// HELPERS

function latitudeAt(t) {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * t))) * 180) / Math.PI
}

function lastCenterBefore(offset) {
  return Math.ceil(offset - 0.5) - 1
}

function cellsInside(from, to, middle) {
  const first = lastCenterBefore(from) + 1
  const last = lastCenterBefore(to)

  return last >= first ? [first, last] : [Math.floor(middle), Math.floor(middle)]
}

function columnCells({ west, cell }, side, column) {
  const offset = g => ((g / side) * 360 - 180 - west) / cell

  return cellsInside(offset(column), offset(column + 1), offset(column + 0.5))
}

function rowCells({ north, cell }, side, row) {
  const offset = g => (north - latitudeAt(g / side)) / cell

  return cellsInside(offset(row), offset(row + 1), offset(row + 0.5))
}

function cellMean(read, [firstCol, lastCol], [firstRow, lastRow]) {
  let sum = 0

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) sum += read(col, row)
  }

  return sum / ((lastCol - firstCol + 1) * (lastRow - firstRow + 1))
}



// PIXELS

export function pixelCells(atlas, z, x, y, px, py) {
  const side = 2 ** z * TILE

  return { cols: columnCells(atlas, side, x * TILE + px), rows: rowCells(atlas, side, y * TILE + py) }
}

export function tileRowBrightness(atlas, z, y) {
  const n = 2 ** z
  const side = n * TILE
  const columns = Array.from({ length: side }, (_, column) => columnCells(atlas, side, column))
  const rows = Array.from({ length: TILE }, (_, py) => rowCells(atlas, side, y * TILE + py))
  const top = Math.min(...rows.map(([first]) => first))
  const bottom = Math.max(...rows.map(([, last]) => last)) + 1
  const band = atlas.band(top, bottom)
  const { width } = atlas
  const read = (col, row) => (col >= 0 && col < width ? band[(row - top) * width + col] : 0)
  const tiles = Array.from({ length: n }, () => new Float32Array(TILE * TILE))

  for (let py = 0; py < TILE; py++) {
    for (let column = 0; column < side; column++) {
      tiles[Math.floor(column / TILE)][py * TILE + (column % TILE)] = cellMean(read, columns[column], rows[py])
    }
  }

  return tiles
}

export function parentTile(nw, ne, sw, se) {
  const out = new Float32Array(TILE * TILE)

  for (let py = 0; py < TILE; py++) {
    for (let px = 0; px < TILE; px++) {
      const child = py < HALF ? (px < HALF ? nw : ne) : px < HALF ? sw : se
      const at = (py % HALF) * 2 * TILE + (px % HALF) * 2

      out[py * TILE + px] = (child[at] + child[at + 1] + child[at + TILE] + child[at + TILE + 1]) / 4
    }
  }

  return out
}



// PLACES

export function atlasStepAt(atlas, lon, lat) {
  const { x, y, px, py } = tilePoint(lon, lat, STEPS_MAX_ZOOM)
  const { cols, rows } = pixelCells(atlas, STEPS_MAX_ZOOM, x, y, px, py)

  return skyStep(Math.fround(cellMean(atlas.value, cols, rows)))
}
