// UNWRAP

function unwrap(points) {
  const out = []

  for (const point of points) {
    let az = point.az
    const last = out.at(-1)

    while (last && az - last.az > 180) az -= 360
    while (last && az - last.az < -180) az += 360
    out.push({ az, alt: point.alt })
  }
  return out
}



// FRAME

export function frame(pass, measured) {
  const width = Math.round(Math.max(330, Math.min(680, measured)))
  const height = Math.round(width * 0.6)
  const ground = height - 64
  const left = 46
  const all = unwrap([...pass.track, ...pass.tail])
  const points = all.slice(0, pass.track.length)
  const tail = all.slice(pass.track.length)
  const azs = all.map(point => point.az)
  let lo = Math.min(...azs) - 22
  let hi = Math.max(...azs) + 22

  if (hi - lo < 130) {
    const middle = (hi + lo) / 2

    lo = middle - 65
    hi = middle + 65
  }

  if (hi - lo >= 360) {
    const middle = (hi + lo) / 2

    lo = middle - 179
    hi = middle + 179
  }

  const peak = Math.max(...points.map(point => point.alt))
  const top = Math.min(90, Math.max(40, Math.ceil((peak + 14) / 10) * 10))
  const x = az => left + (az - lo) / (hi - lo) * (width - left - 10)
  const y = alt => ground - Math.min(alt, top) / top * (ground - 26)
  const place = point => ({ x: x(point.az), y: y(point.alt) })
  const drawn = points.map(place)
  const step = width < 480 ? 45 : 22.5
  const letters = []

  for (let az = Math.ceil(lo / step) * step; az <= hi; az += step) letters.push(az)

  return {
    width,
    height,
    ground,
    left,
    lo,
    hi,
    top,
    x,
    y,
    letters,
    drawn,
    shadow: tail.length ? [drawn.at(-1), ...tail.map(place)] : [],
    rise: { x: Math.max(left, Math.min(width - 10, x(points[0].az - (points[1].az - points[0].az) * 3))), y: y(0) },
  }
}
