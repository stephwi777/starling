import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { BLUR, NIGHT_LIGHTS, TILE, allAround, blurSize, lightNear, lightOf, skyLight, stepFor, tilePoint } from '../../src/map/lightSteps.js'
import { readPng } from './png.mjs'



// SETTINGS

const ZOOM = 7
const CACHE = '.cache/night-lights'
const SIDE = TILE * 3

const TILES_KEPT = 64



// TILES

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

async function download(z, x, y) {
  const file = `${CACHE}/${z}/${y}/${x}.png`

  try {
    const saved = await readFile(file)
    return saved.length ? saved : null
  } catch {
    const response = await fetch(`${NIGHT_LIGHTS}/${z}/${y}/${x}.png`)
    const bytes = response.ok ? Buffer.from(await response.arrayBuffer()) : Buffer.alloc(0)

    if (!response.ok && response.status !== 404) throw new Error(`Night lights ${z}/${y}/${x}: HTTP ${response.status}`)

    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, bytes)

    return bytes.length ? bytes : null
  }
}

const tile = recent(TILES_KEPT, key => {
  const [z, x, y] = key.split('/').map(Number)

  return download(z, x, y).then(bytes => (bytes ? readPng(bytes).pixels : null))
})

function nightTile(z, x, y) {
  const n = 2 ** z

  if (y < 0 || y >= n) return Promise.resolve(null)

  const wrapped = ((x % n) + n) % n
  return tile(`${z}/${wrapped}/${y}`)
}



// STEP

export async function nightStep(lon, lat) {
  const { x, y, px, py } = tilePoint(lon, lat, ZOOM)
  const around = await Promise.all([-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => nightTile(ZOOM, x + dx, y + dy))))

  if (!allAround(around, ZOOM, y)) return null

  const red = new Float32Array(SIDE * SIDE)
  const blue = new Float32Array(SIDE * SIDE)

  around.forEach((pixels, i) => {
    if (!pixels) return

    const [left, top] = [(i % 3) * TILE, Math.floor(i / 3) * TILE]

    for (let row = 0; row < TILE; row++) {
      for (let column = 0; column < TILE; column++) {
        const from = (row * TILE + column) * 4
        const to = (top + row) * SIDE + left + column

        red[to] = pixels[from]
        blue[to] = pixels[from + 2]
      }
    }
  })

  const [cx, cy] = [TILE + px, TILE + py]
  const glow = blur => {
    const sigma = blurSize(blur, ZOOM)
    return new Uint8ClampedArray([lightNear(red, SIDE, cx, cy, sigma), 0, lightNear(blue, SIDE, cx, cy, sigma), 255])
  }
  const core = new Uint8ClampedArray([red[cy * SIDE + cx], 0, blue[cy * SIDE + cx], 255])

  return stepFor(skyLight({ local: lightOf(glow(BLUR.local), 0), wide: lightOf(glow(BLUR.wide), 0), core: lightOf(core, 0) }))
}
