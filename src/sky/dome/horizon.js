// HILLS

const RAD = Math.PI / 180

function hillHeights() {
  const far = new Float32Array(720)
  const near = new Float32Array(720)

  for (let i = 0; i < 720; i++) {
    const a = (i / 2) * RAD
    far[i] = Math.max(0.5, 2.4 + 1.5 * Math.sin(a * 3 + 0.4) + 0.9 * Math.sin(a * 7 + 1.1) + 0.45 * Math.sin(a * 13 + 2.2))
    near[i] = Math.max(0.2, 0.9 + 0.6 * Math.sin(a * 2 + 0.5) + 0.35 * Math.sin(a * 5 + 1.3))
  }

  return { far, near }
}

const HILLS = hillHeights()

export const PINES = [
  { az: 12, h: 6, w: 2.1 }, { az: 16.5, h: 4.2, w: 1.5 }, { az: 96, h: 5, w: 1.8 },
  { az: 150, h: 6.6, w: 2.3 }, { az: 155, h: 4.4, w: 1.6 }, { az: 208, h: 4, w: 1.4 },
  { az: 262, h: 6.2, w: 2.2 }, { az: 267, h: 4.6, w: 1.6 }, { az: 271, h: 3.6, w: 1.3 }, { az: 318, h: 5.4, w: 1.9 },
]



// HEIGHTS

function heightAt(table, az) {
  const x = ((az % 360) + 360) % 360 * 2
  const i = Math.floor(x) % 720
  const f = x - Math.floor(x)

  return table[i] * (1 - f) + table[(i + 1) % 720] * f
}

export function nearHeight(az) {
  return heightAt(HILLS.near, az)
}

export function farHeight(az) {
  return heightAt(HILLS.far, az)
}



// GROUND

export function groundAt(az, alt) {
  if (alt > 9) return null
  if (alt < nearHeight(az)) return 'near'

  for (const pine of PINES) {
    let d = Math.abs(az - pine.az)
    if (d > 180) d = 360 - d
    const base = HILLS.near[Math.floor(pine.az * 2) % 720] - 0.3
    const rel = (alt - base) / pine.h

    if (rel >= 0 && rel <= 1) {
      const top = 1 - rel
      const tier = rel < 0.12 ? -1 : ((rel - 0.12) / 0.88 * 3) % 1
      const width = tier < 0 ? pine.w * 0.14 : pine.w * (0.35 + 0.65 * top) * (1 - tier * 0.55)
      if (d < width) return 'pine'
    }
  }

  if (alt < farHeight(az)) return 'far'

  return null
}
