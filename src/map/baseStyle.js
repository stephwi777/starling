import { addClouds } from './cloudStyle.js'
import { STEPS_SMOOTH_ZOOM } from './lightSteps.js'
import { LIGHT_SOURCES, lightTileUrl } from './lightUrls.js'
import { toRed } from './redLight.js'

export { toRed }



// COLORS

export const CALM = {
  land: '#141738',
  water: '#080a1f',
  green: '#141738',
  town: '#141738',
  road: '#262960',
  major: '#2f3170',
  motorway: '#2c2e6c',
  border: '#3a3680',
  label: '#c9cbea',
  faint: '#8f91c4',
  halo: '#0d0f28',
}

const QUIET = ['water_name', 'place_other', 'place_suburb', 'place_village']
const FAINT = [...QUIET, 'place_state']
const COUNTRY = /^place_country/
const COUNTRY_SIZE = ['interpolate', ['linear'], ['zoom'], 1, 12, 4, 16, 6, 20]
const COUNTRY_LAST_ZOOM = 10
const BOLD = ['Noto Sans Bold']
const REGULAR = ['Noto Sans Regular']

const LABELS = {
  place_state: { from: 4, size: 13, font: REGULAR },
  place_city_large: { from: 5, size: 15, font: BOLD },
  place_city: { from: 6, size: 14, font: BOLD },
  place_town: { from: 8, size: 13, font: REGULAR },
}

const LIGHTS_MAX_ZOOM = 8
const HIDDEN = /^(building|aeroway|railway|road_)/



// RED LIGHT

export function paletteFor(light) {
  if (light !== 'red') return CALM

  return Object.fromEntries(Object.entries(CALM).map(([key, hex]) => [key, toRed(hex)]))
}



// STYLE

function roadColor(id, colors) {
  if (id.startsWith('highway_motorway')) return colors.motorway
  if (id.startsWith('highway_major')) return colors.major

  return colors.road
}

function restyle(layer, colors, roads) {
  const { id, type, paint, layout } = layer

  if (id === 'background') paint['background-color'] = colors.land
  else if (id === 'water') paint['fill-color'] = colors.water
  else if (id === 'waterway') paint['line-color'] = colors.water
  else if (id.startsWith('landcover') || id === 'landuse_park') paint['fill-color'] = colors.green
  else if (id === 'landuse_residential') paint['fill-color'] = colors.town
  else if (id.startsWith('boundary')) paint['line-color'] = colors.border

  delete paint['fill-pattern']

  if (type === 'symbol') {
    paint['text-color'] = FAINT.includes(id) ? colors.faint : colors.label
    paint['text-halo-color'] = colors.halo
    paint['text-halo-width'] = 1.6
    layout['text-transform'] = 'none'
  }

  if (LABELS[id]) {
    layer.minzoom = LABELS[id].from
    layout['text-size'] = LABELS[id].size
    layout['text-font'] = LABELS[id].font
    delete layout['icon-image']
  }

  if (COUNTRY.test(id)) {
    layer.maxzoom = COUNTRY_LAST_ZOOM
    layout['text-size'] = COUNTRY_SIZE
    layout['text-font'] = BOLD
  }

  if (id.startsWith('highway') && type === 'line') {
    layout.visibility = roads ? 'visible' : 'none'
    paint['line-color'] = roadColor(id, colors)
  } else if (id.startsWith('highway') || HIDDEN.test(id) || QUIET.includes(id)) {
    layout.visibility = 'none'
  }
}

function addLights(style, light, lights) {
  const views = {
    [LIGHT_SOURCES.night]: { view: 'night', maxzoom: LIGHTS_MAX_ZOOM, attribution: 'NASA Black Marble' },
    [LIGHT_SOURCES.steps]: { view: 'steps', maxzoom: STEPS_SMOOTH_ZOOM, attribution: 'Light pollution: Falchi et al. 2016, CC BY-NC 4.0' },
  }
  const firstRoad = style.layers.findIndex(layer => /^(road_|highway)/.test(layer.id))
  const layers = Object.entries(views).map(([id, { view, maxzoom, attribution }]) => {
    style.sources[id] = { type: 'raster', tiles: [lightTileUrl(view, light)], tileSize: 256, maxzoom, attribution }

    return { id, type: 'raster', source: id, layout: { visibility: lights === view ? 'visible' : 'none' }, paint: { 'raster-fade-duration': 0 } }
  })

  style.layers.splice(firstRoad, 0, ...layers)
}

export function starlingStyle(source, { roads, light, lights = 'off', clouds = null }) {
  const style = structuredClone(source)
  const colors = paletteFor(light)

  delete style.sources.ne2_shaded
  style.layers = style.layers.filter(layer => layer.source !== 'ne2_shaded' && layer.id !== 'ne2_shaded')

  for (const layer of style.layers) {
    layer.paint ??= {}
    layer.layout ??= {}
    restyle(layer, colors, roads)
  }

  addLights(style, light, lights)

  if (clouds) addClouds(style, clouds)

  return style
}
