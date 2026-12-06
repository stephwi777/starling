import { copyFileSync, mkdtempSync, rmSync, statSync, truncateSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, test } from 'vitest'
import { ATLAS_FILE, atlasPath, openAtlas, recent } from './atlas.mjs'
import { writeTestTiff } from './testTiff.mjs'



// HELPERS

const folder = mkdtempSync(join(tmpdir(), 'starling-atlas-'))

afterAll(() => rmSync(folder, { recursive: true, force: true }))

const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]

function smallAtlas(name, options = {}) {
  const file = join(folder, name)

  writeTestTiff(file, { width: 5, height: 3, tile: 2, west: -180, north: 80, cell: 1, values: VALUES, ...options })

  return file
}



// READING

test('reads cells from a tiled float TIFF, across tile edges', () => {
  const atlas = openAtlas(smallAtlas('cells.tif', { values: VALUES.map(value => value + 0.5) }))

  expect([atlas.width, atlas.height, atlas.west, atlas.north, atlas.cell]).toEqual([5, 3, -180, 80, 1])

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) expect(atlas.value(col, row)).toBe(VALUES[row * 5 + col] + 0.5)
  }

  atlas.close()
})

test('no-data, negative and outside cells read as 0', () => {
  const values = [...VALUES]

  values[6] = 99
  values[8] = -2

  const atlas = openAtlas(smallAtlas('empty.tif', { values, noData: 99 }))

  expect(atlas.value(-1, 0)).toBe(0)
  expect(atlas.value(0, 99)).toBe(0)
  expect(atlas.value(5, 0)).toBe(0)
  expect(atlas.value(1, 1)).toBe(0)
  expect(atlas.value(3, 1)).toBe(0)
  expect(atlas.value(2, 1)).toBe(8)

  atlas.close()
})

test('a band holds whole rows, rows past the edge as 0', () => {
  const values = [...VALUES]

  values[7] = -2

  const atlas = openAtlas(smallAtlas('band.tif', { values }))
  const band = atlas.band(1, 4)

  expect(band).toBeInstanceOf(Float32Array)
  expect([...band]).toEqual([6, 7, 0, 9, 10, 11, 12, 13, 14, 15, 0, 0, 0, 0, 0])

  atlas.close()
})

test('refuses a TIFF it can’t read instead of guessing', () => {
  const file = smallAtlas('squeezed.tif', { compression: 5 })

  expect(() => openAtlas(file)).toThrow(/Not the atlas file/)
})

test('says where to put the atlas when it is missing', () => {
  expect(() => openAtlas('nope.tif')).toThrow(/Atlas not found at nope.tif/)
})

test('atlasPath takes --atlas or falls back to the home folder', () => {
  expect(atlasPath(['--atlas', 'x.tif'])).toBe('x.tif')
  expect(atlasPath([])).toBe(ATLAS_FILE)
  expect(ATLAS_FILE.endsWith('astronomy-data/gfz-atlas/unpacked/World_Atlas_2015.tif')).toBe(true)
})



// TILE MEMORY

test('only the most recently used tiles stay in memory', () => {
  const made = []
  const keep = recent(2, key => {
    made.push(key)
    return key.toUpperCase()
  })

  expect(keep('a')).toBe('A')
  keep('b')
  keep('a')
  keep('c')
  keep('a')
  keep('b')

  expect(made).toEqual(['a', 'b', 'c', 'b'])
})



// CUT SHORT

test('refuses a file that stops before its last tile ends', () => {
  const whole = smallAtlas('whole.tif')
  const cut = join(folder, 'cut.tif')

  copyFileSync(whole, cut)
  truncateSync(cut, statSync(whole).size - 4)

  expect(() => openAtlas(cut)).toThrow('Not the atlas file Starling expects: the file is cut short')
  openAtlas(whole).close()
})
