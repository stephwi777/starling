import domeSky from '../../sky/dome/domeSky.json'



// SETTINGS

const WIDTH = 720
const HEIGHT = 360
const STEP = 51

let grid = null



// RASTER

function unwrapped(ring) {
  let last = ring[0][0] * 2

  return ring.map(([ra, dec]) => {
    let x = ra * 2

    while (x - last > 360) x -= WIDTH
    while (last - x > 360) x += WIDTH
    last = x

    return [x, (90 - dec) * 2]
  })
}

function rasterize() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const parts = [...domeSky.milkyWay].sort((a, b) => a.level - b.level)

  canvas.width = WIDTH
  canvas.height = HEIGHT

  for (const part of parts) {
    const rings = part.rings.map(unwrapped)

    ctx.fillStyle = `rgb(${part.level * STEP} 0 0)`

    for (const shift of [-WIDTH, 0, WIDTH]) {
      ctx.beginPath()

      for (const ring of rings) {
        ring.forEach(([x, y], i) => i ? ctx.lineTo(x + shift, y) : ctx.moveTo(x + shift, y))
        ctx.closePath()
      }

      ctx.fill('evenodd')
    }
  }

  return ctx.getImageData(0, 0, WIDTH, HEIGHT).data
}



// LEVEL

function cell(x, y) {
  return Math.round(grid[(y * WIDTH + ((x % WIDTH) + WIDTH) % WIDTH) * 4] / STEP)
}

export function milkyWayLevel(raDeg, dec) {
  grid ??= rasterize()

  const u = (((raDeg % 360) + 360) % 360) * 2 - 0.5
  const v = Math.min(HEIGHT - 1, Math.max(0, (90 - dec) * 2 - 0.5))
  const x = Math.floor(u)
  const y = Math.min(HEIGHT - 2, Math.floor(v))
  const fx = u - x
  const fy = v - y
  const top = cell(x, y) * (1 - fx) + cell(x + 1, y) * fx
  const bottom = cell(x, y + 1) * (1 - fx) + cell(x + 1, y + 1) * fx

  return top * (1 - fy) + bottom * fy
}
