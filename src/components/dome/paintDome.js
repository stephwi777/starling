import { project } from '../../sky/dome/view.js'
import { hexToRgb } from '../../sky/dome/skyColors.js'
import { iconSize, zoomsIn } from './iconImages.js'



// SETTINGS

const RAD = Math.PI / 180
const FULL = Math.PI * 2
const CORNER = 0.45
const SHORTEST_CORNER = 5
const FONT = 'Nunito, system-ui, sans-serif'

const TINTS = { icy: '--star-icy', blue: '--star-blue', white: '--frost', cream: '--star-cream', warm: '--star-warm', orange: '--star-orange', red: '--star-red' }

const LABELS = {
  planet: { font: `800 15px ${FONT}`, color: '--frost' },
  star: { font: `700 12.5px ${FONT}`, color: '--mist' },
  shape: { font: `600 13.5px ${FONT}`, color: '--teal' },
  deep: { font: `700 12px ${FONT}`, color: '--lilac' },
  moon: { font: `700 11px ${FONT}`, color: '--frost' },
}

let layer = null



// HELPERS

export function labelFont(style) {
  return LABELS[style].font
}

function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex)

  return `rgb(${r} ${g} ${b} / ${alpha})`
}

function strokeAll(ctx, strokes) {
  ctx.beginPath()

  for (const { points } of strokes) {
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  }

  ctx.stroke()
}

function disc(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, FULL)
  ctx.fill()
}

function drawIcon(ctx, image, x, y, half) {
  if (image && image.complete && image.naturalWidth) ctx.drawImage(image, x - half, y - half, half * 2, half * 2)
}

function drawPixels(ctx, pixels, background) {
  layer ??= document.createElement('canvas')

  if (layer.width !== background.w || layer.height !== background.h) {
    layer.width = background.w
    layer.height = background.h
  }

  layer.getContext('2d').putImageData(new ImageData(pixels, background.w, background.h), 0, 0)
  ctx.drawImage(layer, 0, 0, background.w * background.step, background.h * background.step)
}

export function horizonLine(cam) {
  const strokes = []
  let points = []

  for (let az = 0; az <= 360; az++) {
    const p = project(cam, [Math.cos(az * RAD), Math.sin(az * RAD), 0])

    if (!p || p[2] < -0.6) {
      if (points.length) strokes.push({ points })
      points = []
      continue
    }

    points.push([p[0], p[1]])
  }

  if (points.length) strokes.push({ points })

  return strokes
}



// GROUND

function fillShapes(ctx, shapes) {
  ctx.beginPath()

  for (const shape of shapes) {
    shape.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.closePath()
  }

  ctx.fill()
}

function paintGround(ctx, ground, tokens) {
  const { cap } = ground

  ctx.globalAlpha = ground.faint ? 0.35 : 1
  ctx.fillStyle = tokens['--far-hills']
  fillShapes(ctx, ground.far)
  ctx.fillStyle = tokens['--snow-shade']
  fillShapes(ctx, ground.near)
  ctx.beginPath()

  if (cap.inside) {
    ctx.arc(cap.x, cap.y, cap.r, 0, FULL)
  } else {
    ctx.rect(-1, -1, ctx.canvas.width + 2, ctx.canvas.height + 2)
    ctx.arc(cap.x, cap.y, cap.r, 0, FULL, true)
  }

  ctx.fill('evenodd')
  ctx.fillStyle = tokens['--ink']
  fillShapes(ctx, ground.pines)
  ctx.globalAlpha = 1
}



// STARS

function paintStars(ctx, stars, tokens) {
  for (const star of stars) {
    const color = tokens[TINTS[star.tint]]

    if (star.halo) {
      const halo = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.r * 4.5)

      halo.addColorStop(0, rgba(color, 0.33))
      halo.addColorStop(1, rgba(color, 0))
      ctx.fillStyle = halo
      disc(ctx, star.x, star.y, star.r * 4.5)
    }

    ctx.globalAlpha = star.alpha
    ctx.fillStyle = color
    disc(ctx, star.x, star.y, star.r)
    ctx.globalAlpha = 1
  }
}



// DEEP SKY

function paintDeep(ctx, deep, tokens, images) {
  const lilac = tokens['--lilac']

  for (const { x, y, item, rx, ry, half } of deep) {
    if (rx > half) {
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)

      glow.addColorStop(0, rgba(lilac, 0.5))
      glow.addColorStop(0.6, rgba(lilac, 0.22))
      glow.addColorStop(1, rgba(lilac, 0))
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(item.object.kind === 'galaxy' ? -0.6 : 0)
      ctx.scale(rx, Math.max(1, ry))
      ctx.fillStyle = glow
      disc(ctx, 0, 0, 1)
      ctx.restore()
    }

    drawIcon(ctx, images(item.object), x, y, half)
  }
}



// BODIES

function paintBodies(ctx, bodies, tokens, images) {
  for (const { x, y, item, radiusPx, least = 8 } of bodies) {
    const { object } = item

    if (zoomsIn(item, radiusPx)) continue

    if (object.kind === 'sun') {
      ctx.fillStyle = tokens['--beak']
      disc(ctx, x, y, Math.max(8, radiusPx))
      continue
    }

    const half = Math.max(least, iconSize(object, radiusPx))

    if (object.kind === 'moon') {
      const r = half * 10 / 13
      const halo = ctx.createRadialGradient(x, y, r, x, y, r * 3.2)

      halo.addColorStop(0, rgba(tokens['--moon'], 0.25))
      halo.addColorStop(1, rgba(tokens['--moon'], 0))
      ctx.fillStyle = halo
      disc(ctx, x, y, r * 3.2)
    }

    drawIcon(ctx, images(object), x, y, half)
  }
}

function paintMoons(ctx, moons, tokens) {
  ctx.fillStyle = tokens['--frost']

  for (const { x, y } of moons) disc(ctx, x, y, 1.8)
}



// SELECTION

function paintMarker(ctx, { x, y, size }, tokens) {
  const arm = Math.max(SHORTEST_CORNER, size * CORNER)

  ctx.strokeStyle = rgba(tokens['--frost'], 0.9)
  ctx.lineWidth = 2.5
  ctx.beginPath()

  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const cx = x + sx * size
    const cy = y + sy * size

    ctx.moveTo(cx, cy - sy * arm)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx - sx * arm, cy)
  }

  ctx.stroke()
}



// COMPASS AND LABELS

function paintCompass(ctx, compass, tokens) {
  ctx.textAlign = 'center'

  for (const { x, y, letter, main } of compass) {
    if (main) {
      ctx.fillStyle = tokens['--ink']
      disc(ctx, x, y - 7, 17)
      ctx.font = `900 22px ${FONT}`
      ctx.fillStyle = tokens['--beak']
    } else {
      ctx.font = `800 14px ${FONT}`
      ctx.fillStyle = tokens['--ink']
    }

    ctx.fillText(letter, x, y + 1)
  }

  ctx.textAlign = 'left'
}

function paintLabels(ctx, labels, tokens) {
  for (const label of labels) {
    ctx.font = LABELS[label.style].font
    ctx.fillStyle = tokens[LABELS[label.style].color]
    ctx.fillText(label.text, label.x, label.y)
  }
}



// PAINT

export function paintDome(ctx, list, background, tokens, images, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  drawPixels(ctx, background.sky, background)

  ctx.strokeStyle = rgba(tokens['--bronze'], 0.4)
  ctx.lineWidth = 1
  strokeAll(ctx, list.grid)

  ctx.strokeStyle = rgba(tokens['--mist'], 0.3)
  ctx.setLineDash([4, 4])
  strokeAll(ctx, list.borders)
  ctx.setLineDash([])

  ctx.strokeStyle = rgba(tokens['--teal'], 0.55)
  ctx.lineWidth = 1.3
  strokeAll(ctx, list.lines)

  paintStars(ctx, list.stars, tokens)
  paintDeep(ctx, list.deep, tokens, images)
  paintBodies(ctx, list.bodies, tokens, images)
  paintMoons(ctx, list.moons, tokens)

  paintGround(ctx, list.ground, tokens)

  if (list.horizon?.length) {
    ctx.strokeStyle = tokens['--snow']
    ctx.lineWidth = 2
    strokeAll(ctx, list.horizon)
  }

  paintCompass(ctx, list.compass, tokens)
  paintLabels(ctx, list.labels, tokens)

  if (list.ring) paintMarker(ctx, list.ring, tokens)
}
