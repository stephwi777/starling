import { CLOUDY, REACH_MILES, milesBetween } from './cloudMath.js'
import { ringBounds } from './cloudStyle.js'
import { nextFrame } from './cloudTimes.js'



// SETTINGS

export const FRESH_MS = 10 * 60 * 1000
export const RETRY_MS = 2 * 60 * 1000
export const SLEEP_GAP_MS = 2 * 60 * 1000
export const FRAME_WAIT_MS = 4000
export const TIMELINE_ROOM = { phone: 70, wide: 120 }



// SCENE

export function cloudScene({ on, frames, wanted, shown, preload, home, reach, light }) {
  if (!on || frames.length === 0) return null

  const shownFrame = shown ?? frames[Math.min(wanted, frames.length - 1)]

  return {
    frames,
    loading: preload ? frames.map((_, i) => i) : [wanted],
    shown: frames.findIndex(frame => frame.time === shownFrame.time),
    shownFrame,
    near: reach === 'near' && home ? home : null,
    light,
  }
}



// PHOTOS

export function photosFor(photos, key) {
  return photos.key === key ? photos : { list: [], loadedAt: null, key, failed: false }
}

export function photosFailed(photos, key) {
  return { ...photosFor(photos, key), failed: true }
}

export function photosFresh(photos, key, now) {
  return photos.key === key && photos.loadedAt !== null && now - photos.loadedAt < FRESH_MS
}



// REFRESH

export function shouldRefresh({ newest, now, hiddenFor }) {
  return hiddenFor > FRESH_MS || (newest !== null && now - newest > FRESH_MS)
}

export function sleptFor(gap) {
  return gap > SLEEP_GAP_MS ? gap : 0
}

export function photosDue({ newest, askedAt, failed, now, hiddenFor }) {
  const waited = now - askedAt

  if (failed && newest === null && waited >= RETRY_MS) return true

  return shouldRefresh({ newest: waited >= FRESH_MS ? newest : null, now, hiddenFor })
}

export function shownAfterLoad({ before, shown, wanted }) {
  return before.length && shown ? shown : wanted
}

export function keptPhoto({ before, index, list }) {
  const newest = Math.max(list.length - 1, 0)

  if (index >= before.length - 1) return newest

  const same = list.findIndex(frame => frame.time === before[index].time)

  return same === -1 ? newest : same
}

export function afterLoad({ before, index, shown, list, playing }) {
  const wanted = keptPhoto({ before, index, list })

  return { wanted, shown: shownAfterLoad({ before, shown, wanted: list[wanted] }), preload: playing }
}



// PLAY

export function playStep({ index, shown, count, waited = 0 }) {
  return index === shown || waited >= FRAME_WAIT_MS ? nextFrame(index, count) : index
}



// MARKERS

export function cloudLookup({ frame, home, reach, at }) {
  return place => {
    if (reach === 'near' && home && milesBetween(home, place) > REACH_MILES) return null

    const cloudiness = at(frame, place.longitude, place.latitude)

    return cloudiness === null ? null : cloudiness >= CLOUDY
  }
}



// VIEW

export function ringInView([[west, south], [east, north]], home) {
  const shift = 360 * Math.round((west + east) / 2 / 360 - home.longitude / 360)
  const [[ringWest, ringSouth], [ringEast, ringNorth]] = ringBounds(home)

  return west <= ringWest + shift && east >= ringEast + shift && south <= ringSouth && north >= ringNorth
}

export function ringPadding(padding, { offset, height, timeline, loaded, sheet, controls = 0 }) {
  const reserve = sheet ? TIMELINE_ROOM.phone : TIMELINE_ROOM.wide
  const full = loaded && timeline > 0 ? timeline : Math.max(timeline, reserve)

  return { ...padding, top: Math.max(padding.top, controls), bottom: Math.max(padding.bottom, offset + height - timeline + full) }
}
