import { markerOptions } from '../../map/markerOptions.js'
import { markerName } from '../../map/placeWords.js'
import { placeIcon } from './placeIcons.js'



// SETTINGS

const EDGE = 44



// VIEW

export function nearCenter(place, center) {
  return { ...place, longitude: place.longitude + 360 * Math.round((center - place.longitude) / 360) }
}

export function placesInView(places, { project, width, height, center, chosenId }) {
  return places.flatMap(each => {
    if (each.id === chosenId) return []

    const moved = nearCenter(each, center)
    const { x, y } = project([moved.longitude, moved.latitude])

    return x < -EDGE || y < -EDGE || x > width + EDGE || y > height + EDGE ? [] : [moved]
  })
}



// MARKERS

export function showPlaces(maplibregl, map, places, { home, chosen = null, onChoose }) {
  const shown = new Map()
  let current = chosen

  function star(place) {
    const button = document.createElement('button')

    button.type = 'button'
    button.className = 'place-icon'
    button.setAttribute('aria-label', markerName(place, home))
    button.innerHTML = placeIcon(place.kind)
    button.addEventListener('click', () => onChoose(place, button))

    return new maplibregl.Marker(markerOptions({ element: button }))
  }

  function place(each, chosenOne) {
    const marker = shown.get(each.id) ?? star(each)

    marker.setLngLat([each.longitude, each.latitude])
    if (!shown.has(each.id)) marker.addTo(map)
    shown.set(each.id, marker)

    const element = marker.getElement()

    if (chosenOne) element.setAttribute('aria-current', 'true')
    else element.removeAttribute('aria-current')
  }

  function draw() {
    const canvas = map.getCanvas()
    const center = map.getCenter().lng
    const stars = placesInView(places, {
      project: lngLat => map.project(lngLat),
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      center,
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

      marker.remove()
      shown.delete(key)
    }

    if (focused && !keep.has(focused)) canvas.focus({ preventScroll: true })
  }

  map.on('moveend', draw)
  draw()

  return {
    update(next) {
      current = next
      draw()
    },
    remove() {
      map.off('moveend', draw)
      shown.forEach(marker => marker.remove())
      shown.clear()
    },
  }
}
