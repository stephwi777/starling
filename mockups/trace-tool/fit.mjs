const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const mul = (a, s) => [a[0] * s, a[1] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const len = a => Math.hypot(a[0], a[1])
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l] }
const dist = (a, b) => len(sub(a, b))
const bez = (c, t) => { const m = 1 - t; return add(add(mul(c[0], m * m * m), mul(c[1], 3 * m * m * t)), add(mul(c[2], 3 * m * t * t), mul(c[3], t * t * t))) }
const d1 = (c, t) => { const m = 1 - t; return add(add(mul(sub(c[1], c[0]), 3 * m * m), mul(sub(c[2], c[1]), 6 * m * t)), mul(sub(c[3], c[2]), 3 * t * t)) }
const d2 = (c, t) => add(mul(add(sub(c[2], mul(c[1], 2)), c[0]), 6 * (1 - t)), mul(add(sub(c[3], mul(c[2], 2)), c[1]), 6 * t))
const chord = pts => { const u = [0]; for (let i = 1; i < pts.length; i++) u.push(u[i - 1] + dist(pts[i], pts[i - 1])); return u.map(v => v / u[u.length - 1]) }

function generate(pts, u, t1, t2) {
  const first = pts[0], last = pts[pts.length - 1], C = [[0, 0], [0, 0]], X = [0, 0]
  for (let i = 0; i < pts.length; i++) {
    const t = u[i], m = 1 - t, a1 = mul(t1, 3 * m * m * t), a2 = mul(t2, 3 * m * t * t)
    C[0][0] += dot(a1, a1); C[0][1] += dot(a1, a2); C[1][0] += dot(a1, a2); C[1][1] += dot(a2, a2)
    const tmp = sub(pts[i], bez([first, first, last, last], t)); X[0] += dot(a1, tmp); X[1] += dot(a2, tmp)
  }
  const det = C[0][0] * C[1][1] - C[1][0] * C[0][1]
  let al = det === 0 ? 0 : (X[0] * C[1][1] - X[1] * C[0][1]) / det, ar = det === 0 ? 0 : (C[0][0] * X[1] - C[1][0] * X[0]) / det
  const seg = dist(first, last)
  if (al < 1e-6 * seg || ar < 1e-6 * seg) al = ar = seg / 3
  return [first, add(first, mul(t1, al)), add(last, mul(t2, ar)), last]
}
const reparam = (c, pts, u) => u.map((t, i) => { const d = sub(bez(c, t), pts[i]), a = d1(c, t), b = d2(c, t), den = dot(a, a) + dot(d, b); return den === 0 ? t : Math.min(1, Math.max(0, t - dot(d, a) / den)) })
const maxErr = (c, pts, u) => { let m = 0, s = Math.floor(pts.length / 2); for (let i = 1; i < pts.length - 1; i++) { const d = dist(bez(c, u[i]), pts[i]); if (d > m) { m = d; s = i } } return [m, s] }

function fitCubic(pts, t1, t2, err) {
  if (pts.length === 2) { const d = dist(pts[0], pts[1]) / 3; return [[pts[0], add(pts[0], mul(t1, d)), add(pts[1], mul(t2, d)), pts[1]]] }
  let u = chord(pts), c = generate(pts, u, t1, t2), [m, s] = maxErr(c, pts, u)
  if (m < err) return [c]
  if (m < err * 4) for (let i = 0; i < 20; i++) { u = reparam(c, pts, u); c = generate(pts, u, t1, t2); [m, s] = maxErr(c, pts, u); if (m < err) return [c] }
  s = Math.max(1, Math.min(pts.length - 2, s))
  const tc = norm(sub(pts[s - 1], pts[s + 1]))
  return [...fitCubic(pts.slice(0, s + 1), t1, tc, err), ...fitCubic(pts.slice(s), mul(tc, -1), t2, err)]
}
const tangent = (pts, i, dir, k = 3) => norm(sub(pts[Math.max(0, Math.min(pts.length - 1, i + dir * k))], pts[i]))

export function fitClosed(poly, { err = 0.8, cornerAngle = 55, win = 4 } = {}) {
  const n = poly.length
  const ang = poly.map((_, i) => { const a = norm(sub(poly[i], poly[(i - win + n) % n])), b = norm(sub(poly[(i + win) % n], poly[i])); return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180 / Math.PI })
  const corners = []
  for (let i = 0; i < n; i++) {
    if (ang[i] < cornerAngle) continue
    let isMax = true
    for (let k = -win; k <= win; k++) if (k && ang[(i + k + n) % n] > ang[i]) isMax = false
    if (isMax && !corners.some(c => Math.min(Math.abs(c - i), n - Math.abs(c - i)) < win)) corners.push(i)
  }
  const curves = []
  if (!corners.length) { const t = norm(sub(poly[1], poly[n - 1])); curves.push(...fitCubic([...poly, poly[0]], t, mul(t, -1), err)) }
  else {
    corners.sort((a, b) => a - b)
    for (let ci = 0; ci < corners.length; ci++) {
      const s = corners[ci], e = corners[(ci + 1) % corners.length], seg = []
      for (let i = s; ; i = (i + 1) % n) { seg.push(poly[i]); if (i === e && seg.length > 1) break; if (seg.length > n + 1) break }
      if (seg.length >= 2) curves.push(...fitCubic(seg, tangent(seg, 0, 1), tangent(seg, seg.length - 1, -1), err))
    }
  }
  return { curves }
}

export function toPath(curves, f = v => +v.toFixed(1)) {
  if (!curves.length) return ''
  let d = `M${f(curves[0][0][0])} ${f(curves[0][0][1])}`
  for (const c of curves) d += `C${f(c[1][0])} ${f(c[1][1])} ${f(c[2][0])} ${f(c[2][1])} ${f(c[3][0])} ${f(c[3][1])}`
  return d + 'Z'
}
