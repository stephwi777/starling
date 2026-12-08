import { fitClosed, toPath } from './fit.mjs'
export let W = 512, H = 512
export function setSize(w, h) { W = w; H = h }
export const dilate = (m, r) => { let a = m; for (let k = 0; k < r; k++) { const b = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; b[i] = a[i] || a[i - 1] || a[i + 1] || a[i - W] || a[i + W] } a = b } return a }
export const erode = (m, r) => { let a = m; for (let k = 0; k < r; k++) { const b = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; b[i] = a[i] && a[i - 1] && a[i + 1] && a[i - W] && a[i + W] } a = b } return a }
export const close = (m, r) => erode(dilate(m, r), r)
export const open = (m, r) => dilate(erode(m, r), r)
export const and = (a, b) => a.map((v, i) => v && b[i])
export const or = (a, b) => a.map((v, i) => v || b[i])

export function components(m) {
  const lab = new Int32Array(W * H).fill(-1), out = []
  for (let i = 0; i < W * H; i++) {
    if (!m[i] || lab[i] >= 0) continue
    const stack = [i], px = []; lab[i] = out.length
    while (stack.length) { const j = stack.pop(); px.push(j); const x = j % W; for (const k of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (k >= 0 && k < W * H && m[k] && lab[k] < 0) { lab[k] = out.length; stack.push(k) } }
    let sx = 0, sy = 0; for (const j of px) { sx += j % W; sy += Math.floor(j / W) }
    const c = new Uint8Array(W * H); for (const j of px) c[j] = 1
    out.push({ mask: c, size: px.length, cx: sx / px.length, cy: sy / px.length })
  }
  return out
}

export function blur(m, s = 1.1) {
  const r = Math.ceil(s * 3), k = []; let t = 0
  for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); t += v }
  const kk = k.map(v => v / t), a = new Float32Array(W * H), b = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) v += m[y * W + Math.min(W - 1, Math.max(0, x + i))] * kk[i + r]; a[y * W + x] = v }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) v += a[Math.min(H - 1, Math.max(0, y + i)) * W + x] * kk[i + r]; b[y * W + x] = v }
  return b
}

export function contours(f, iso = 0.5) {
  const key = p => `${p[0].toFixed(4)},${p[1].toFixed(4)}`
  const v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : f[y * W + x]
  const lerp = (x1, y1, a, x2, y2, b) => { const t = (iso - a) / (b - a); return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t] }
  const edges = []
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1)
    const idx = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0)
    if (idx === 0 || idx === 15) continue
    const T = () => lerp(x, y, a, x + 1, y, b), R = () => lerp(x + 1, y, b, x + 1, y + 1, c), B = () => lerp(x, y + 1, d, x + 1, y + 1, c), L = () => lerp(x, y, a, x, y + 1, d)
    const table = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[R, T]], 5: [[L, T], [R, B]], 6: [[B, T]], 7: [[L, T]], 8: [[T, L]], 9: [[T, B]], 10: [[T, R], [B, L]], 11: [[T, R]], 12: [[R, L]], 13: [[R, B]], 14: [[B, L]] }
    for (const [p, q] of table[idx]) edges.push([p(), q()])
  }
  const next = new Map()
  for (const [p, q] of edges) next.set(key(p), q)
  const seen = new Set(), loops = []
  for (const [p] of edges) {
    const k0 = key(p); if (seen.has(k0)) continue
    const loop = []; let k = k0, pt = p
    while (!seen.has(k)) { seen.add(k); loop.push(pt); pt = next.get(k); if (!pt) break; k = key(pt) }
    if (loop.length > 8) loops.push(loop)
  }
  return loops
}

export function area(l) { let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1] } return a / 2 }

export function shape(m, opts = {}) {
  const loops = contours(blur(m, opts.sigma ?? 1.1)).filter(l => Math.abs(area(l)) > (opts.minArea ?? 30))
  return loops.map(l => toPath(fitClosed(l.filter((_, i) => i % (opts.step ?? 2) === 0), opts).curves)).join('')
}
