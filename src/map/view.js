// SETTINGS

export const WORLD = { center: [0, 20], zoom: 1.4 }
export const HOME_ZOOM = 6.5
export const TOWN_ZOOM = 9

const FLY = 1200
const PANEL = 386
const SHEET = 150
const TALL_SHEET = 0.7
const SHEET_GAP = 8
const ROOM = 40
const NO_PADDING = { top: 0, right: 0, bottom: 0, left: 0 }



// START VIEW

export function startView({ place, isSample, at }) {
  if (at) return { center: [at.lon, at.lat], zoom: at.zoom }
  if (isSample) return WORLD

  return { center: [place.longitude, place.latitude], zoom: HOME_ZOOM }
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

  if (still) map.jumpTo({ center, zoom, padding })
  else map.flyTo({ center, zoom, padding, duration: FLY })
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
