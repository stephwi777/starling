import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { STEPS_MAX_ZOOM, TILE, grayForStep, skyStep } from '../src/map/lightSteps.js'
import { allowedOut } from './light/allowedOut.mjs'
import { atlasPath, openAtlas } from './light/atlas.mjs'
import { parentTile, tileRowBrightness } from './light/atlasSteps.mjs'
import { writeGrayPng } from './light/grayPng.mjs'



// SETTINGS

const OUT = 'public/light'
const MAX_TOTAL = 150 * 1024 * 1024
const MB = 1024 * 1024
const PROGRESS_EVERY = 8



// FLAGS

function option(name) {
  const at = process.argv.indexOf(`--${name}`)

  return at < 0 ? null : process.argv[at + 1]
}

const maxZoom = option('max-zoom') === null ? STEPS_MAX_ZOOM : Number(option('max-zoom'))
const out = option('out') ?? OUT

if (!Number.isInteger(maxZoom) || maxZoom < 0) throw new Error(`--max-zoom must be a whole number from 0 up, not ${option('max-zoom')}`)

if (!allowedOut(out, process.cwd())) {
  console.error(`Refusing to empty ${out}: --out must be public/light or a folder inside .cache.`)
  process.exit(1)
}



// HELPERS

const written = Array.from({ length: maxZoom + 1 }, () => ({ count: 0, bytes: 0 }))
const waiting = Array.from({ length: maxZoom + 1 }, () => null)
const folders = new Set()

function grayOf(brightness) {
  const gray = new Uint8Array(TILE * TILE)

  for (let i = 0; i < gray.length; i++) gray[i] = grayForStep(skyStep(brightness[i]))

  return gray
}

function writeTile(z, x, y, brightness) {
  const folder = join(out, String(z), String(x))
  const png = writeGrayPng(TILE, TILE, grayOf(brightness))

  if (!folders.has(folder)) {
    mkdirSync(folder, { recursive: true })
    folders.add(folder)
  }

  writeFileSync(join(folder, `${y}.png`), png)
  written[z].count++
  written[z].bytes += png.length
}

function parentRow(upper, lower) {
  return Array.from({ length: upper.length / 2 }, (_, x) => parentTile(upper[2 * x], upper[2 * x + 1], lower[2 * x], lower[2 * x + 1]))
}

function handDown(z, y, row) {
  row.forEach((brightness, x) => writeTile(z, x, y, brightness))

  if (z === 0) return

  if (y % 2 === 0) {
    waiting[z] = row
    return
  }

  const upper = waiting[z]

  waiting[z] = null
  handDown(z - 1, (y - 1) / 2, parentRow(upper, row))
}

function megabytes(bytes) {
  return (bytes / MB).toFixed(1)
}



// RUN

const started = Date.now()
const atlas = openAtlas(atlasPath(process.argv))
const rows = 2 ** maxZoom

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

try {
  for (let y = 0; y < rows; y++) {
    handDown(maxZoom, y, tileRowBrightness(atlas, maxZoom, y))

    if ((y + 1) % PROGRESS_EVERY === 0 || y + 1 === rows) console.log(`row ${y + 1} of ${rows}, ${Math.round((Date.now() - started) / 1000)} s`)
  }
} finally {
  atlas.close()
}

written.forEach(({ count, bytes }, z) => console.log(`zoom ${z}: ${count} tiles, ${megabytes(bytes)} MB`))

const total = written.reduce((sum, { bytes }) => sum + bytes, 0)

console.log(`total: ${written.reduce((sum, { count }) => sum + count, 0)} tiles, ${megabytes(total)} MB in ${Math.round((Date.now() - started) / 1000)} s`)

if (total > MAX_TOTAL) {
  console.error('Too big: over 150 MB. Rebuild with --max-zoom 6 and set STEPS_MAX_ZOOM to 6.')
  process.exit(1)
}
