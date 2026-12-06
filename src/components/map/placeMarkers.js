import { markerOptions } from '../../map/markerOptions.js'
import { motionOff } from '../../map/view.js'
import { isNearHome, isObservatory, markerName, markerRank } from '../../map/placeWords.js'
import { placeIcon } from './placeIcons.js'



// SETTINGS

const EDGE = 44

export const SPACING = 56
export const MAX_EXTRA = 600
export const DOT_ZOOM = 8
export const FADE = 200



// VIEW

export function nearCenter(place, center) {
  return { ...place, longitude: place.longitude + 360 * Math.round((center - place.longitude) / 360) }
}

function isCertified(place) {
  return place.source !== 'osm'
}

export function markerPlaces(places, layers, home) {
  return places.filter(place => (isObservatory(place) ? layers.observatories : layers.places) && (isCertified(place) || isNearHome(home, place)))
}

function thinned(extras, anchor, size) {
  const best = new Map()

  for (const each of extras) {
    const patch = `${isObservatory(each.place) ? 'dome' : 'park'} ${Math.floor((each.x - anchor.x) / size)},${Math.floor((each.y - anchor.y) / size)}`
    const held = best.get(patch)

    if (!held || markerRank(each.place) < markerRank(held.place)) best.set(patch, each)
  }

  return new Set([...best.values()].sort((a, b) => a.gap - b.gap).slice(0, MAX_EXTRA))
}

export function placesInView(places, { project, width, height, center, zoom = 0, chosenId }) {
  const inView = places.flatMap(each => {
    if (each.id === chosenId) return []

    const moved = nearCenter(each, center)
    const { x, y } = project([moved.longitude, moved.latitude])

    return x < -EDGE || y < -EDGE || x > width + EDGE || y > height + EDGE ? [] : [{ place: moved, x, y, gap: Math.hypot(x - width / 2, y - height / 2) }]
  })
  const anchor = project([360 * Math.round(center / 360), 0])
  const size = SPACING * 2 ** (zoom - Math.round(zoom))
  const extra = thinned(inView.filter(each => !isCertified(each.place)), anchor, size)

  return inView.filter(each => isCertified(each.place) || extra.has(each)).map(each => each.place)
}



// MARKERS

export function showPlaces(maplibregl, map, places, { home, chosen = null, still = () => motionOff(), onChoose }) {
  const shown = new Map()
  const drawn = new Map()
  let current = chosen
  let all = places
  let lit = null
  let extra = null
  let clouds = null
  let there = null

  function tint(place, element) {
    const cloudy = clouds?.(place) ?? null

    if (cloudy === null) element.removeAttribute('data-clear')
    else element.setAttribute('data-clear', cloudy ? 'no' : 'yes')

    element.setAttribute('aria-label', markerName(place, home, cloudy))
  }

  function star(place) {
    const button = document.createElement('button')

    button.type = 'button'
    button.className = 'place-icon'
    button.setAttribute('aria-label', markerName(place, home))
    button.setAttribute('data-name', place.name)
    button.innerHTML = placeIcon(place.kind)
    button.addEventListener('click', () => onChoose(place, button))
    tint(place, button)

    return new maplibregl.Marker(markerOptions({ element: button }))
  }

  function place(each, chosenOne) {
    const marker = shown.get(each.id) ?? star(each)

    marker.setLngLat([each.longitude, each.latitude])
    if (!shown.has(each.id)) marker.addTo(map)
    shown.set(each.id, marker)
    drawn.set(each.id, each)
    tint(each, marker.getElement())

    const element = marker.getElement()

    if (chosenOne) element.setAttribute('aria-current', 'true')
    else element.removeAttribute('aria-current')
  }

  function draw() {
    const canvas = map.getCanvas()
    const center = map.getCenter().lng
    const stars = placesInView(all, {
      project: lngLat => map.project(lngLat),
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      center,
      zoom: map.getZoom(),
      chosenId: current?.id,
    })
    const chosenStar = current && nearCenter(current, center)
    const keep = new Set()

    for (const each of stars) {
      keep.add(each.id)
      place(each, false)
    }

    if (chosenStar) {
      keep.add(chosenStar.id)
      place(chosenStar, true)
    }

    const focused = [...shown].find(([, marker]) => marker.getElement().contains(document.activeElement))?.[0]

    for (const [key, marker] of shown) {
      if (keep.has(key)) continue

      shown.delete(key)
      drawn.delete(key)
      fade(marker)
    }

    if (focused && !keep.has(focused)) canvas.focus({ preventScroll: true })
  }

  function fade(marker) {
    if (still()) {
      marker.remove()
      return
    }

    marker.getElement().setAttribute('data-leaving', 'true')
    setTimeout(() => marker.remove(), FADE)
  }

  function zoomed() {
    if (map.getZoom() < DOT_ZOOM) map.getContainer().setAttribute('data-far', 'true')
    else map.getContainer().removeAttribute('data-far')
  }

  function hover(next) {
    lit?.removeAttribute('data-hover')
    extra?.remove()
    lit = null
    extra = null

    if (!next) return

    there = nearCenter(next, map.getCenter().lng)

    extra = shown.has(next.id) ? null : star(there).setLngLat([there.longitude, there.latitude]).addTo(map)
    lit = (shown.get(next.id) ?? extra).getElement()
    lit.setAttribute('data-hover', next.name)
  }

  map.on('moveend', draw)
  map.on('zoom', zoomed)
  zoomed()
  draw()

  return {
    hover,
    update(next) {
      hover(null)
      current = next
      draw()
    },
    setClouds(lookup) {
      clouds = lookup
      shown.forEach((marker, id) => tint(drawn.get(id), marker.getElement()))
      if (extra) tint(there, extra.getElement())
    },
    setPlaces(next) {
      all = next
      draw()
    },
    remove() {
      hover(null)
      map.off('moveend', draw)
      map.off('zoom', zoomed)
      map.getContainer().removeAttribute('data-far')
      shown.forEach(marker => marker.remove())
      shown.clear()
      drawn.clear()
    },
  }
}
