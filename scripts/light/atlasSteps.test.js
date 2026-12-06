import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, test } from 'vitest'
import { TILE, skyStep, tilePoint } from '../../src/map/lightSteps.js'
import { openAtlas } from './atlas.mjs'
import { atlasStepAt, parentTile, pixelCells, tileRowBrightness } from './atlasSteps.mjs'
import { writeTestTiff } from './testTiff.mjs'



// HELPERS

const folder = mkdtempSync(join(tmpdir(), 'starling-atlas-steps-'))

afterAll(() => rmSync(folder, { recursive: true, force: true }))

const OCEAN = [5, 4]
const EMPTY = [6, 4]
const BRIGHT = [7, 4]

function coarseWorld() {
  const file = join(folder, 'coarse.tif')
  const values = Array.from({ length: 36 * 15 }, (_, i) => ((i % 36) * 7 + Math.floor(i / 36) * 3) % 11 - 1)

  values[OCEAN[1] * 36 + OCEAN[0]] = 0
  values[EMPTY[1] * 36 + EMPTY[0]] = -3.4028234663852886e38
  values[BRIGHT[1] * 36 + BRIGHT[0]] = 50

  writeTestTiff(file, { width: 36, height: 15, tile: 4, west: -180, north: 85.0511, cell: 10, values })

  return openAtlas(file)
}

function fineCorner() {
  const file = join(folder, 'fine.tif')

  writeTestTiff(file, { width: 4, height: 4, tile: 2, west: -180, north: 0, cell: 0.5, values: Array.from({ length: 16 }, (_, i) => i + 1) })

  return openAtlas(file)
}

function centerOf(atlas, [col, row]) {
  return [atlas.west + (col + 0.5) * atlas.cell, atlas.north - (row + 0.5) * atlas.cell]
}

function filled(value) {
  return new Float32Array(TILE * TILE).fill(value)
}



// PIXELS

test('a zoom-0 pixel takes the mean of the cells whose centers fall inside it', () => {
  const atlas = fineCorner()
  const tile = tileRowBrightness(atlas, 0, 0)[0]

  expect(pixelCells(atlas, 0, 0, 0, 0, 128)).toEqual({ cols: [0, 2], rows: [0, 2] })
  expect(tile[128 * TILE]).toBeCloseTo((1 + 2 + 3 + 5 + 6 + 7 + 9 + 10 + 11) / 9, 5)

  expect(pixelCells(atlas, 0, 0, 0, 1, 128)).toEqual({ cols: [3, 5], rows: [0, 2] })
  expect(tile[128 * TILE + 1]).toBeCloseTo((4 + 8 + 12) / 9, 5)

  atlas.close()
})

test('a pixel smaller than a cell takes the cell under its center instead of nothing', () => {
  const atlas = coarseWorld()
  const { x, y, px, py } = tilePoint(25.3, 78, 7)

  expect(pixelCells(atlas, 7, x, y, px, py)).toEqual({ cols: [20, 20], rows: [0, 0] })
  expect(tileRowBrightness(atlas, 7, y)[x][py * TILE + px]).toBe(atlas.value(20, 0))
  expect(atlas.value(20, 0)).toBeGreaterThan(0)

  atlas.close()
})

test('a parent pixel is the mean of its four children', () => {
  const parent = parentTile(filled(1), filled(2), filled(3), filled(4))

  expect([parent[0], parent[TILE - 1], parent[(TILE - 1) * TILE], parent[TILE * TILE - 1]]).toEqual([1, 2, 3, 4])
  expect(parent[127 * TILE + 127]).toBe(1)
  expect(parent[127 * TILE + 128]).toBe(2)
  expect(parent[128 * TILE + 127]).toBe(3)
  expect(parent[128 * TILE + 128]).toBe(4)

  const checked = new Float32Array(TILE * TILE).map((_, i) => [0, 8, 8, 0][(Math.floor(i / TILE) % 2) * 2 + (i % 2)])
  const mixed = parentTile(checked, checked, checked, checked)

  expect(mixed.every(value => value === 4)).toBe(true)
})



// PLACES

test('a place gets the same step as the map pixel it sits in', () => {
  const atlas = coarseWorld()
  const rows = new Map()
  const points = [[12.3, 78], [179.999, 10], [-180, -20], [-73.9855, 40.758], [100.05, -55], [0, -70]]

  for (const [lon, lat] of points) {
    const { x, y, px, py } = tilePoint(lon, lat, 7)

    if (!rows.has(y)) rows.set(y, tileRowBrightness(atlas, 7, y))

    expect(atlasStepAt(atlas, lon, lat)).toBe(skyStep(rows.get(y)[x][py * TILE + px]))
  }

  expect(atlasStepAt(atlas, 0, -70)).toBe(1)

  atlas.close()
})

test('places in the ocean or south of the atlas get step 1', () => {
  const atlas = coarseWorld()

  expect(atlasStepAt(atlas, ...centerOf(atlas, OCEAN))).toBe(1)
  expect(atlasStepAt(atlas, ...centerOf(atlas, EMPTY))).toBe(1)
  expect(atlasStepAt(atlas, ...centerOf(atlas, BRIGHT))).toBe(9)
  expect(atlasStepAt(atlas, 20, -70)).toBe(1)
  expect(atlasStepAt(atlas, -150, -84)).toBe(1)

  atlas.close()
})
