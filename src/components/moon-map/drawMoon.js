// SETTINGS

const RELIEF = 5
const SLOPE = 0.0036



// HELPERS

function smooth(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))

  return t * t * (3 - 2 * t)
}



// LIGHT

function heightAt(height, x, y) {
  return height.data[(y * height.width + ((x + height.width) % height.width)) * 4]
}

function lightAt(lat, lon, nx, ny, nz, u, v, maps, sun) {
  const { color, height } = maps
  const mu0 = nx * sun[0] + ny * sun[1] + nz * sun[2]
  const hx = Math.floor(u * height.width / color.width)
  const hy = Math.min(height.height - 2, Math.max(1, Math.floor(v * height.height / color.height)))
  const slopeEast = (heightAt(height, hx + 1, hy) - heightAt(height, hx - 1, hy)) * SLOPE * RELIEF / Math.max(0.2, Math.cos(lat))
  const slopeNorth = (heightAt(height, hx, hy - 1) - heightAt(height, hx, hy + 1)) * SLOPE * RELIEF
  const sinLat = Math.sin(lat)
  const sinLon = Math.sin(lon)
  const cosLon = Math.cos(lon)
  const tx = nx + slopeEast * sinLon + slopeNorth * sinLat * cosLon
  const ty = ny - slopeEast * cosLon + slopeNorth * sinLat * sinLon
  const tz = nz - slopeNorth * Math.cos(lat)
  const mu = (tx * sun[0] + ty * sun[1] + tz * sun[2]) / Math.hypot(tx, ty, tz)

  return Math.min(1.4, Math.max(0, mu) / Math.max(mu0, 0.14)) * smooth(-0.03, 0.05, mu0)
}



// DRAW MOON

export function drawMoon(out, size, maps, view, { zoom, pan, lightAll, night }) {
  const { color } = maps
  const { right, up, forward, sun } = view
  const half = size / 2

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sx = ((px + 0.5) / half - 1) / zoom + pan.x
      const sy = -((py + 0.5) / half - 1) / zoom + pan.y
      const r2 = sx * sx + sy * sy
      const rim = (1 - Math.sqrt(r2)) * half * zoom + 0.5
      const o = (py * size + px) * 4

      if (rim <= 0) {
        out[o + 3] = 0
        continue
      }

      const sz = Math.sqrt(Math.max(0, 1 - r2))
      const nx = sx * right[0] + sy * up[0] - sz * forward[0]
      const ny = sx * right[1] + sy * up[1] - sz * forward[1]
      const nz = sx * right[2] + sy * up[2] - sz * forward[2]
      const lat = Math.asin(Math.max(-1, Math.min(1, nz)))
      const lon = Math.atan2(ny, nx)
      const u = (lon / (2 * Math.PI) + 0.5) * color.width
      const v = (0.5 - lat / Math.PI) * color.height
      const cx = Math.min(color.width - 1, Math.max(0, Math.floor(u)))
      const cy = Math.min(color.height - 1, Math.max(0, Math.floor(v)))
      const ci = (cy * color.width + cx) * 4
      const light = lightAll ? 1 : lightAt(lat, lon, nx, ny, nz, u, v, maps, sun)
      const k = Math.min(1.25, light * 1.15)
      const dark = 1 - Math.min(1, light)

      out[o] = night[0] * dark + color.data[ci] * k
      out[o + 1] = night[1] * dark + color.data[ci + 1] * k
      out[o + 2] = night[2] * dark + color.data[ci + 2] * k
      out[o + 3] = Math.min(1, rim) * 255
    }
  }
}
