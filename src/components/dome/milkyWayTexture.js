// SETTINGS

const SOURCE = `${import.meta.env.BASE_URL}dome/milky-way.jpg`
const SOFTEN = 3
const PASSES = 2

let photo = null
let loading = null
const waiting = new Set()



// SOFTENING

function blurRows(from, width, height, radius) {
  const to = new Float32Array(from.length)
  const span = radius * 2 + 1

  for (let y = 0; y < height; y++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0

      for (let k = -radius; k <= radius; k++) sum += from[(y * width + ((k + width) % width)) * 4 + c]

      for (let x = 0; x < width; x++) {
        to[(y * width + x) * 4 + c] = sum / span
        sum += from[(y * width + ((x + radius + 1) % width)) * 4 + c] - from[(y * width + ((x - radius + width) % width)) * 4 + c]
      }
    }
  }

  return to
}

function blurColumns(from, width, height, radius) {
  const to = new Float32Array(from.length)
  const span = radius * 2 + 1
  const row = y => Math.max(0, Math.min(height - 1, y))

  for (let x = 0; x < width; x++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0

      for (let k = -radius; k <= radius; k++) sum += from[(row(k) * width + x) * 4 + c]

      for (let y = 0; y < height; y++) {
        to[(y * width + x) * 4 + c] = sum / span
        sum += from[(row(y + radius + 1) * width + x) * 4 + c] - from[(row(y - radius) * width + x) * 4 + c]
      }
    }
  }

  return to
}

export function softened(data, width, height, radius = SOFTEN) {
  let pixels = Float32Array.from(data)

  for (let pass = 0; pass < PASSES; pass++) pixels = blurColumns(blurRows(pixels, width, height, radius), width, height, radius)

  const out = new Uint8ClampedArray(data.length)

  for (let i = 0; i < out.length; i += 4) {
    out[i] = Math.round(pixels[i])
    out[i + 1] = Math.round(pixels[i + 1])
    out[i + 2] = Math.round(pixels[i + 2])
    out[i + 3] = 255
  }

  return out
}



// LOADING

function unpack(image) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  ctx.drawImage(image, 0, 0)

  return { data: softened(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height), width: canvas.width, height: canvas.height }
}

export function loadMilkyWay(onReady) {
  if (photo) return

  waiting.add(onReady)

  if (loading) return

  loading = new Image()
  loading.decoding = 'async'
  loading.onload = () => {
    photo = unpack(loading)
    waiting.forEach(ready => ready())
    waiting.clear()
  }
  loading.src = SOURCE
}

export function stopWaiting(onReady) {
  waiting.delete(onReady)
}



// COLOR

function texel(x, y, channel) {
  const column = ((x % photo.width) + photo.width) % photo.width
  const row = Math.max(0, Math.min(photo.height - 1, y))

  return photo.data[(row * photo.width + column) * 4 + channel]
}

export function milkyWayColor(l, b) {
  if (!photo) return null

  const centered = l > 180 ? l - 360 : l
  const u = (0.5 - centered / 360) * photo.width - 0.5
  const v = (0.5 - b / 180) * photo.height - 0.5
  const x = Math.floor(u)
  const y = Math.floor(v)
  const fx = u - x
  const fy = v - y
  const color = [0, 0, 0]

  for (let c = 0; c < 3; c++) {
    const top = texel(x, y, c) * (1 - fx) + texel(x + 1, y, c) * fx
    const bottom = texel(x, y + 1, c) * (1 - fx) + texel(x + 1, y + 1, c) * fx

    color[c] = top * (1 - fy) + bottom * fy
  }

  return color
}
