import { motionOff } from './view.js'



// SETTINGS

const LINE = 40
const NOTCH = 4.000244140625
const WHEEL_RATE = 1 / 450
const TRACKPAD_RATE = 1 / 100
const MOST_PER_STEP = 2



// WHEEL

export function wheelZoom(deltaY, deltaMode) {
  const delta = deltaMode === 1 ? deltaY * LINE : deltaY
  const rate = Math.abs(delta) > NOTCH ? WHEEL_RATE : TRACKPAD_RATE
  const scale = MOST_PER_STEP / (1 + Math.exp(-Math.abs(delta * rate)))

  return delta < 0 ? Math.log2(scale) : -Math.log2(scale)
}



// HOLD STILL

export function holdStill(map, isOff = motionOff) {
  const ease = map.easeTo.bind(map)
  const box = map.getContainer()

  map.easeTo = (options, data) => ease(isOff() ? { ...options, animate: false } : options, data)

  box.addEventListener('wheel', event => {
    if (!isOff()) return

    event.preventDefault()
    event.stopPropagation()

    const { left, top } = box.getBoundingClientRect()
    const around = map.unproject([event.clientX - left, event.clientY - top])

    map.zoomTo(map.getZoom() + wheelZoom(event.deltaY, event.deltaMode), { around, animate: false })
  }, { capture: true, passive: false })
}
