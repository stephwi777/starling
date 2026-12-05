import { readingOf } from '../../sky/dome/phoneAim.js'



// SETTINGS

export const NO_SENSOR_WAIT = 1500



// SUPPORT

export function canFollow(win) {
  return 'DeviceOrientationEvent' in win && win.matchMedia('(pointer: coarse)').matches
}



// PERMISSION

export function askForMotion(win) {
  const request = win.DeviceOrientationEvent?.requestPermission

  if (typeof request !== 'function') return Promise.resolve('granted')

  let asked

  try {
    asked = Promise.resolve(request.call(win.DeviceOrientationEvent))
  } catch {
    return Promise.resolve('denied')
  }

  return asked.then(answer => answer === 'granted' ? 'granted' : 'denied', () => 'denied')
}



// LISTENING

export function listenToMotion(win, onReading) {
  const type = 'ondeviceorientationabsolute' in win ? 'deviceorientationabsolute' : 'deviceorientation'

  function handle(event) {
    const reading = readingOf(event)

    if (reading) onReading(reading)
  }

  win.addEventListener(type, handle)

  return () => win.removeEventListener(type, handle)
}

export function waitForReading(win, ms) {
  return new Promise(resolve => {
    let stop = () => {}

    const timer = setTimeout(() => {
      stop()
      resolve(false)
    }, ms)

    stop = listenToMotion(win, () => {
      clearTimeout(timer)
      stop()
      resolve(true)
    })
  })
}



// WAKE LOCK

export function keepAwake(nav, doc) {
  let lock = null
  let stopped = false

  async function ask() {
    try {
      const next = await nav.wakeLock?.request('screen')

      if (!next) return

      if (stopped) next.release?.().catch(() => {})
      else lock = next
    } catch {
      lock = null
    }
  }

  function back() {
    if (doc.visibilityState === 'visible') ask()
  }

  doc.addEventListener('visibilitychange', back)
  ask()

  return () => {
    stopped = true
    doc.removeEventListener('visibilitychange', back)
    lock?.release?.().catch(() => {})
    lock = null
  }
}
