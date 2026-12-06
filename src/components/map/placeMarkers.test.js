import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import * as markers from './placeMarkers.js'

const { DOT_ZOOM, MAX_EXTRA, SPACING, markerPlaces, nearCenter, placesInView } = markers



// HELPERS

const flat = ([longitude, latitude]) => ({ x: longitude * 10, y: -latitude * 10 })
const at = (id, longitude, latitude) => ({ id, longitude, latitude })



// MARKERS

test('every place in view gets its own star, even when they sit on top of each other', () => {
  const places = [at('a', 10, -10), at('b', 10.1, -10), at('c', 10.2, -10.1)]

  expect(placesInView(places, { project: flat, width: 400, height: 400, center: 0, chosenId: null }).map(place => place.id)).toEqual(['a', 'b', 'c'])
})

test('places well off screen get no star, and the chosen place is drawn on its own', () => {
  const places = [at('a', 10, -10), at('far', 200, -10), at('chosen', 12, -10)]

  expect(placesInView(places, { project: flat, width: 400, height: 400, center: 0, chosenId: 'chosen' }).map(place => place.id)).toEqual(['a'])
})

test('a place across the 180° line shows on the world copy nearest the middle', () => {
  const [star] = placesInView([at('niue', -169.9, -19)], { project: flat, width: 4000, height: 400, center: 175, chosenId: null })

  expect(star.longitude).toBeCloseTo(190.1)
})

test('a place is moved to the world copy nearest the map’s middle, so choosing it never flies the long way round', () => {
  expect(nearCenter(at('niue', -169.9, -19), 175).longitude).toBeCloseTo(190.1)
  expect(nearCenter(at('fiji', 179, -17), -170).longitude).toBeCloseTo(-181)
  expect(nearCenter(at('home', -90, 38), -90).longitude).toBe(-90)
})

test('each marker is a teal dot with the shared dark edge and a dark picture inside', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon svg \{[^}]*fill: var\(--teal\);[^}]*stroke: var\(--zenith\)/)
  expect(css).toMatch(/\.place-icon \.cut \{[^}]*fill: var\(--zenith\);[^}]*stroke: none/)
})

test('every marker is one fixed size, so zooming never shifts where its dot sits', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon \{[^}]*width: 44px;[^}]*height: 44px/)
  expect(css).not.toContain('--tap')
  expect(markers.tapSizes).toBeUndefined()
})

test('only the drawn dot catches clicks, so a click opens the dot you see, even where dots overlap', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon \{[^}]*pointer-events: none/)
  expect(css).toMatch(/\.place-icon path \{[^}]*pointer-events: visiblePainted/)
})



// PARKS AND OBSERVATORIES

const view = (zoom, extra = {}) => ({ project: flat, width: 4000, height: 4000, center: 0, chosenId: null, zoom, ...extra })
const certified = at('certified', 10, -10)
const park = { ...at('park', 11, -10), kind: 'state-park', source: 'osm' }
const dome = { ...at('dome', 16, -10), kind: 'observatory', source: 'osm' }

test('parks and observatories show at every zoom, like certified places', () => {
  expect(placesInView([certified, park, dome], view(2)).map(place => place.id)).toEqual(['certified', 'park', 'dome'])
  expect(placesInView([certified, park, dome], view(12)).map(place => place.id)).toEqual(['certified', 'park', 'dome'])
})

test('where parks crowd onto one patch of screen, the darkest one shows', () => {
  const bright = { ...park, id: 'bright', step: 4 }
  const darker = { ...park, id: 'darker', step: 2 }

  expect(SPACING).toBe(56)
  expect(placesInView([bright, darker], view(4)).map(place => place.id)).toEqual(['darker'])
})

test('parks never hide observatories: each kind is thinned on its own, so turning on parks keeps every observatory', () => {
  const darker = { ...park, id: 'darker', step: 2 }
  const cityDome = { ...dome, longitude: 11, step: 7 }
  const otherDome = { ...dome, id: 'other-dome', longitude: 11.1, step: 3 }

  expect(placesInView([darker, cityDome], view(4)).map(place => place.id)).toEqual(['darker', 'dome'])
  expect(placesInView([darker, cityDome, otherDome], view(4)).map(place => place.id)).toEqual(['darker', 'other-dome'])
})

test('nudging the map doesn’t swap which places show, since patches stay fixed to the map', () => {
  const a = { ...park, id: 'a', longitude: 5, latitude: 0, step: 3 }
  const b = { ...park, id: 'b', longitude: 6, latitude: 0, step: 2 }
  const shifted = dx => ([longitude, latitude]) => ({ x: longitude * 10 + dx, y: -latitude * 10 + 100 })
  const shown = dx => placesInView([a, b], view(4, { project: shifted(dx), width: 400, height: 400 })).map(place => place.id)

  expect(shown(0)).toEqual(shown(10))
  expect(shown(0)).toEqual(shown(33))
})

test('zooming in only adds parks and zooming out only takes them away, even between whole zoom levels', () => {
  const parks = Array.from({ length: 400 }, (_, i) => ({ ...park, id: `z${i}`, longitude: ((i * 37) % 100) / 10, latitude: -((i * 53) % 100) / 10, step: 1 + ((i * 7) % 4) }))
  const zoomed = zoom => ([longitude, latitude]) => ({ x: longitude * 2 ** zoom, y: -latitude * 2 ** zoom })
  const shown = zoom => new Set(placesInView(parks, view(zoom, { project: zoomed(zoom), width: 100000, height: 100000 })).map(place => place.id))
  const zooms = [5, 5.2, 5.45, 5.6, 5.9, 6, 6.3, 6.55, 7]

  zooms.slice(1).forEach((zoom, i) => {
    const before = shown(zooms[i])

    expect([...before].filter(id => !shown(zoom).has(id))).toEqual([])
  })
})

test('certified places are never thinned out, even on top of a park', () => {
  expect(placesInView([certified, { ...park, longitude: 10 }], view(3)).map(place => place.id)).toEqual(['certified', 'park'])
})

test('at most 600 parks draw at once, the ones nearest the middle of the map', () => {
  const parks = Array.from({ length: 700 }, (_, i) => ({ ...park, id: `p${i}`, longitude: i * 0.06, latitude: -20 }))
  const wide = ([longitude, latitude]) => ({ x: longitude * 1000, y: -latitude * 10 })
  const drawn = placesInView([certified, ...parks], view(10, { project: wide, width: 42000, height: 400 })).map(place => place.id)

  expect(MAX_EXTRA).toBe(600)
  expect(drawn).toHaveLength(601)
  expect(drawn).toContain('certified')
  expect(drawn).toContain('p350')
  expect(drawn).not.toContain('p0')
  expect(drawn).not.toContain('p699')
})

test('the Stargazing places and Observatories layers each decide their own markers', () => {
  const all = [certified, park, dome]

  const home = { country: 'US', latitude: -10, longitude: 13 }

  expect(markerPlaces(all, { places: true, observatories: true }, home)).toEqual(all)
  expect(markerPlaces(all, { places: true, observatories: false }, home)).toEqual([certified, park])
  expect(markerPlaces(all, { places: false, observatories: true }, home)).toEqual([dome])
})

test('parks and observatories show within 300 miles of home; certified places show everywhere', () => {
  const stLouis = { country: 'US', latitude: 38.63, longitude: -90.2 }
  const near = { ...park, id: 'near', latitude: 37.83, longitude: -90.24 }
  const acrossTheRiver = { ...park, id: 'illinois', latitude: 37.6, longitude: -89.2 }
  const far = { ...park, id: 'far', latitude: 32.2, longitude: -110.9 }
  const farCertified = { ...certified, latitude: 32.2, longitude: -110.9 }
  const on = { places: true, observatories: true }

  expect(markerPlaces([farCertified, near, acrossTheRiver, far], on, stLouis).map(place => place.id)).toEqual(['certified', 'near', 'illinois'])
  expect(markerPlaces([farCertified, near, far], on, null).map(place => place.id)).toEqual(['certified'])
})



// HOVER

function fakeElement() {
  const attributes = new Map()

  return {
    attributes,
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: name => attributes.delete(name),
    getAttribute: name => attributes.get(name) ?? null,
    hasAttribute: name => attributes.has(name),
    addEventListener() {},
    contains: () => false,
  }
}

function fakeWorld() {
  const onMap = new Set()

  class Marker {
    constructor({ element }) {
      this.element = element
    }

    setLngLat(lngLat) {
      this.lngLat = lngLat
      return this
    }

    addTo() {
      onMap.add(this)
      return this
    }

    remove() {
      onMap.delete(this)
    }

    getElement() {
      return this.element
    }
  }

  const map = {
    container: fakeElement(),
    zoom: 4,
    getCanvas: () => ({ clientWidth: 4000, clientHeight: 4000, focus() {} }),
    getContainer: () => map.container,
    getCenter: () => ({ lng: 0 }),
    getZoom: () => map.zoom,
    project: flat,
    on() {},
    off() {},
  }

  return { lib: { Marker }, map, onMap }
}

const hovered = onMap => [...onMap].filter(marker => marker.getElement().getAttribute('data-hover')).map(marker => marker.getElement().getAttribute('data-hover'))

test('hovering a list row marks its place on the map with its name, and leaving clears it', () => {
  vi.stubGlobal('document', { createElement: fakeElement, activeElement: null })
  const { lib, map, onMap } = fakeWorld()
  const marks = markers.showPlaces(lib, map, [{ ...park, name: 'Hawn State Park' }], { home: null, onChoose() {} })

  marks.hover({ ...park, name: 'Hawn State Park' })
  expect(hovered(onMap)).toEqual(['Hawn State Park'])
  expect(onMap.size).toBe(1)

  marks.hover(null)
  expect(hovered(onMap)).toEqual([])
  vi.unstubAllGlobals()
})

test('a hovered place hidden by thinning gets a marker of its own until the hover ends or a place is chosen', () => {
  vi.stubGlobal('document', { createElement: fakeElement, activeElement: null })
  const { lib, map, onMap } = fakeWorld()
  const darker = { ...park, id: 'darker', name: 'Darker', step: 1 }
  const hidden = { ...park, id: 'hidden', name: 'Hidden', step: 5 }
  const marks = markers.showPlaces(lib, map, [darker, hidden], { home: null, onChoose() {} })

  expect(onMap.size).toBe(1)

  marks.hover(hidden)
  expect(onMap.size).toBe(2)
  expect(hovered(onMap)).toEqual(['Hidden'])

  marks.hover(null)
  expect(onMap.size).toBe(1)

  marks.hover(hidden)
  marks.update(darker)
  expect(hovered(onMap)).toEqual([])
  vi.unstubAllGlobals()
})

test('a hovered marker grows and shows its name in a small label above it', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon\[data-hover\] svg\s*{[^}]*width: 32px/)
  expect(css).toMatch(/\.place-icon\[data-hover\]::after,\s*\.place-icon\[aria-current="true"\]::after\s*{[^}]*content: attr\(data-name\)/)
})

test('long hover names wrap onto two lines instead of running off, and a chosen marker’s dark edge turns yellow', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon\[aria-current="true"\]::after\s*{[^}]*width: max-content;[^}]*max-width: 200px;[^}]*text-align: center;[^}]*text-wrap: balance/)
  expect(css).not.toMatch(/\.place-icon\[data-hover\]::after\s*{[^}]*white-space: nowrap/)
  expect(css).toMatch(/\.place-icon\[aria-current="true"\] svg\s*{[^}]*stroke: var\(--beak\)/)
})



// CHOSEN, FADING AND DOTS

function stubPage() {
  vi.stubGlobal('document', { createElement: fakeElement, activeElement: null })
}

test('every marker carries its name, so the chosen one can show its label', () => {
  stubPage()
  const { lib, map, onMap } = fakeWorld()

  markers.showPlaces(lib, map, [{ ...park, name: 'Hawn State Park' }], { home: null, still: () => true, onChoose() {} })

  expect([...onMap][0].getElement().getAttribute('data-name')).toBe('Hawn State Park')
  vi.unstubAllGlobals()
})

test('with motion on, a marker leaving the map fades before it goes; with motion off it goes at once', async () => {
  stubPage()
  const { lib, map, onMap } = fakeWorld()
  const marks = markers.showPlaces(lib, map, [park], { home: null, still: () => false, onChoose() {} })
  const [marker] = onMap

  marks.setPlaces([])
  expect(marker.getElement().getAttribute('data-leaving')).toBe('true')
  expect(onMap.size).toBe(1)
  await new Promise(done => setTimeout(done, markers.FADE + 50))
  expect(onMap.size).toBe(0)

  const still = markers.showPlaces(lib, map, [park], { home: null, still: () => true, onChoose() {} })

  still.setPlaces([])
  expect(onMap.size).toBe(0)
  vi.unstubAllGlobals()
})

test('zoomed out past the dot zoom, the map is marked far so parks show as small dots', () => {
  stubPage()
  const { lib, map } = fakeWorld()

  map.zoom = DOT_ZOOM - 1
  markers.showPlaces(lib, map, [park], { home: null, still: () => true, onChoose() {} })
  expect(map.container.getAttribute('data-far')).toBe('true')

  map.zoom = DOT_ZOOM
  markers.showPlaces(lib, map, [park], { home: null, still: () => true, onChoose() {} })
  expect(map.container.getAttribute('data-far')).toBeNull()
  vi.unstubAllGlobals()
})

test('dots are the square shrunk with its picture hidden, growing back smoothly when motion is on', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(DOT_ZOOM).toBe(8)
  expect(css).toMatch(/\[data-far\] \.place-icon:not\(\[data-hover\], \[aria-current="true"\]\) :is\(\.shape-outdoors, \.shape-camp, \.shape-view\)\s*{[^}]*scale: 0\.45/)
  expect(css).toMatch(/\[data-far\] \.place-icon:not\(\[data-hover\], \[aria-current="true"\]\) :is\(\.shape-outdoors, \.shape-camp, \.shape-view\) \.cut\s*{[^}]*opacity: 0/)
  expect(css).toMatch(/prefers-reduced-motion: no-preference[\s\S]*:root:not\(\.still\) \.place-icon svg\s*{[^}]*transition: scale 0\.25s ease-out/)
  expect(css).toMatch(/:root:not\(\.still\) \.place-icon\s*{[^}]*animation: place-in 0\.2s ease-out/)
  expect(css).toMatch(/:root:not\(\.still\) \.place-icon\[data-leaving\]\s*{[^}]*animation: place-out 0\.2s ease-in forwards/)
  expect(css).toMatch(/\.place-icon\[data-leaving\] path\s*{[^}]*pointer-events: none/)
})



// UNDER CLOUD

function shownMarker(place) {
  stubPage()
  const { lib, map, onMap } = fakeWorld()
  const handle = markers.showPlaces(lib, map, [place], { home: null, still: () => true, onChoose() {} })

  return { handle, element: [...onMap][0].getElement(), onMap, lib, map }
}

test('setClouds marks markers and their names, and null clears them', () => {
  const { handle, element } = shownMarker(park)

  handle.setClouds(() => true)
  expect(element.getAttribute('data-clear')).toBe('no')
  expect(element.getAttribute('aria-label')).toMatch(/cloudy in this photo$/)
  handle.setClouds(() => false)
  expect(element.getAttribute('data-clear')).toBe('yes')
  expect(element.getAttribute('aria-label')).toMatch(/clear in this photo$/)
  handle.setClouds(null)
  expect(element.hasAttribute('data-clear')).toBe(false)
  expect(element.getAttribute('aria-label')).not.toMatch(/this photo/)
  vi.unstubAllGlobals()
})

test('markers outside the lookup’s reach are left alone', () => {
  const { handle, element } = shownMarker(park)

  handle.setClouds(() => null)
  expect(element.hasAttribute('data-clear')).toBe(false)
  expect(element.getAttribute('aria-label')).not.toMatch(/this photo/)
  vi.unstubAllGlobals()
})

test('markers drawn after setClouds, and hover markers, get the lookup too', () => {
  const { handle, onMap } = shownMarker(park)
  const other = { ...park, id: 'other', name: 'Other', longitude: 12 }

  handle.setClouds(() => true)
  handle.setPlaces([park, other])
  expect([...onMap].map(marker => marker.getElement().getAttribute('data-clear'))).toEqual(['no', 'no'])
  vi.unstubAllGlobals()
})

test('cloudy markers fade to 35%, except the chosen one and the one hovered in the list', () => {
  const css = readFileSync('src/pages/SkyMap.css', 'utf8')

  expect(css).toMatch(/\.place-icon\[data-clear="no"\]:not\(\[aria-current\], \[data-hover\]\) svg \{[^}]*opacity: 0\.35/)
})
