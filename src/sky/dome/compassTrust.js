// SETTINGS

export const WINDOW = 1500

export const BAD_ACCURACY = 25

export const STILL_ALT = 3

export const JUMP = 10

export const TOP = 75

export const EVERY = 100

export const HOLD = 3000



// SAMPLES

export function addSample(samples, { t, az, alt }) {
  return [...samples, { t, az, alt }].filter(s => t - s.t <= WINDOW)
}

function step(from, to) {
  return ((to - from + 540) % 360) - 180
}

function spaced(samples) {
  return samples.reduce((kept, s) => !kept.length || s.t - kept[kept.length - 1].t >= EVERY ? [...kept, s] : kept, [])
}

function jitter(samples) {
  const kept = spaced(samples)
  const steps = kept.slice(1).map((s, i) => step(kept[i].az, s.az))
  const path = steps.reduce((sum, one) => sum + Math.abs(one), 0)
  const net = Math.abs(steps.reduce((sum, one) => sum + one, 0))
  const alt = kept.reduce((sum, s) => sum + s.alt, 0) / kept.length

  return (path - net) * Math.cos(alt * Math.PI / 180)
}



// SHAKE

export function isShaky(samples, accuracy) {
  if (typeof accuracy === 'number' && (accuracy < 0 || accuracy > BAD_ACCURACY)) return true
  if (samples.length < 2) return false

  const alts = samples.map(s => s.alt)
  const still = Math.max(...alts) - Math.min(...alts) < STILL_ALT

  if (Math.max(...alts) > TOP) return false

  return still && jitter(samples) > JUMP
}



// BADGE

export function steadyBadge(shakyNow, shakyUntil, now) {
  if (shakyNow) return { shaky: true, shakyUntil: now + HOLD }

  return { shaky: now < shakyUntil, shakyUntil }
}
