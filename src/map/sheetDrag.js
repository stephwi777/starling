// SETTINGS

const FLICK = 0.4



// SHEET DRAG

export function dragOffset({ expanded, moved, travel }) {
  const start = expanded ? 0 : travel

  return Math.min(Math.max(start + moved, 0), travel)
}

export function settleSheet({ offset, speed, travel }) {
  if (Math.abs(speed) >= FLICK) return speed < 0

  return offset < travel / 2
}
