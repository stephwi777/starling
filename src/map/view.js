// SETTINGS

export const WORLD = { center: [0, 20], zoom: 1.4 }
export const HOME_ZOOM = 6.5
export const TOWN_ZOOM = 9

const FLY = 1200
const PANEL = 386
const SHEET = 150
const TALL_SHEET = 0.7
export const SHEET_GAP = 8
const ROOM = 40
const MIN_FIT = 120
const NO_PADDING = { top: 0, right: 0, bottom: 0, left: 0 }



// START VIEW

export function startView({ place, isSample, at }) {
  if (at) return { center: [at.lon, at.lat], zoom: at.zoom }
  if (isSample) return WORLD

  return { center: [place.longitude, place.latitude], zoom: HOME_ZOOM }
}


export function openingView({ view, opened, at = null }) {
  if (!opened || at) return view

  return { center: [opened.longitude, opened.latitude], zoom: TOWN_ZOOM }
}



// MOVING

export function motionOff(root = document.documentElement, media = globalThis.matchMedia) {
  return root.classList.contains('still') || media('(prefers-reduced-motion: reduce)').matches
}

export function moveMap(map, target, still, padding = NO_PADDING) {
  if (target.bounds) {
    const room = Object.fromEntries(Object.entries(padding).map(([side, size]) => [side, size + ROOM]))

    const fit = { padding: room, absolutePadding: true, maxZoom: TOWN_ZOOM }

    map.fitBounds(target.bounds, still ? { ...fit, animate: false } : { ...fit, animate: true, duration: FLY })
    return
  }

  const { center, zoom } = target

  if (zoom === undefined) {
    if (still) map.jumpTo({ center, padding })
    else map.easeTo({ center, padding, duration: FLY })
    return
  }

  if (still) map.jumpTo({ center, zoom, padding })
  else map.flyTo({ center, zoom, padding, duration: FLY })
}



// CHOOSING FROM THE LIST

export function onScreen(point, { width, height }, padding) {
  return point.x > padding.left + ROOM && point.x < width - padding.right - ROOM && point.y > padding.top + ROOM && point.y < height - padding.bottom - ROOM
}

export function nudgeIntoView(point, { width, height }, padding) {
  const shift = (at, low, high) => (at < low ? at - low : at > high ? at - high : 0)
  const x = shift(point.x, padding.left + ROOM, width - padding.right - ROOM)
  const y = shift(point.y, padding.top + ROOM, height - padding.bottom - ROOM)

  return x || y ? [x, y] : null
}

export function placeTarget({ center, zoom, seen }) {
  if (seen && zoom >= HOME_ZOOM) return { center }

  return { center, zoom: Math.max(zoom, HOME_ZOOM) }
}



// GOING HOME

export function goesHome({ isSample, linked, moved }) {
  return !isSample && !linked && !moved
}



// PADDING

export function mapPadding({ sheet, open, tall = false, height = 0 }) {
  const bottom = tall ? Math.round(height * TALL_SHEET) + SHEET_GAP : SHEET

  return { top: 0, right: 0, bottom: sheet ? bottom : 0, left: !sheet && open ? PANEL : 0 }
}



// FITTING INSIDE

function squeeze(a, b, size) {
  const spare = Math.max(size - 2 * ROOM - MIN_FIT, 0)
  const scale = a + b > spare ? spare / (a + b) : 1

  return [Math.floor(a * scale), Math.floor(b * scale)]
}

export function fitInside(padding, { width, height }) {
  const [top, bottom] = squeeze(padding.top, padding.bottom, height)
  const [left, right] = squeeze(padding.left, padding.right, width)

  return { top, right, bottom, left }
}
