import { motionOff } from './view.js'



// SETTINGS

const LINE = 40
const NOTCH = 4.000244140625
const WHEEL_RATE = 1 / 450
const TRACKPAD_RATE = 1 / 100
const MOST_PER_STEP = 2
const PAN_STEP = 100
const TURN_STEP = 15
const TILT_STEP = 10
const NO_COAST = { maxSpeed: 0 }
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const ZOOMS = { '=': 1, '+': 1, '-': -1, '_': -1 }



// WHEEL

export function wheelZoom(deltaY, deltaMode) {
  const delta = deltaMode === 1 ? deltaY * LINE : deltaY
  const rate = Math.abs(delta) > NOTCH ? WHEEL_RATE : TRACKPAD_RATE
  const scale = MOST_PER_STEP / (1 + Math.exp(-Math.abs(delta * rate)))

  return delta < 0 ? Math.log2(scale) : -Math.log2(scale)
}



// KEYS

export function keyMove({ key, shiftKey, altKey, ctrlKey, metaKey }) {
  if (altKey || ctrlKey || metaKey) return null

  if (ZOOMS[key]) return { zoom: ZOOMS[key] * (shiftKey ? 2 : 1) }

  const arrow = ARROWS[key]

  if (!arrow) return null
  if (!shiftKey) return { pan: [arrow[0] * PAN_STEP, arrow[1] * PAN_STEP] }

  return arrow[0] ? { bearing: arrow[0] * TURN_STEP } : { pitch: -arrow[1] * TILT_STEP }
}

function moveAtOnce(map, move) {
  if (move.pan) map.panBy(move.pan, { animate: false })
  else if (move.zoom) map.zoomTo(map.getZoom() + move.zoom, { animate: false })
  else map.jumpTo({ bearing: map.getBearing() + (move.bearing ?? 0), pitch: map.getPitch() + (move.pitch ?? 0) })
}



// HOLD STILL

export function holdStill(map, isOff = motionOff) {
  const box = map.getContainer()
  const inside = map.getCanvasContainer()

  box.addEventListener('wheel', event => {
    if (!isOff()) return

    event.preventDefault()
    event.stopPropagation()

    const { left, top } = box.getBoundingClientRect()
    const around = map.unproject([event.clientX - left, event.clientY - top])

    map.zoomTo(map.getZoom() + wheelZoom(event.deltaY, event.deltaMode), { around, animate: false })
  }, { capture: true, passive: false })

  inside.addEventListener('keydown', event => {
    const move = isOff() ? keyMove(event) : null

    if (!move) return

    event.preventDefault()
    event.stopPropagation()
    moveAtOnce(map, move)
  }, { capture: true })

  inside.addEventListener('pointerdown', () => map.dragPan.enable(isOff() ? NO_COAST : undefined), { capture: true })
}
