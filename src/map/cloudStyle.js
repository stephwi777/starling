import { toRed } from './baseStyle.js'
import { ringLine } from './cloudMath.js'
import { cloudTileUrl } from './cloudUrls.js'



// SETTINGS

export const CLOUD_PREFIX = 'clouds-'
export const RING_ID = 'clouds-ring'

const CLOUDS_MAX_ZOOM = 8
const RING_COLOR = '#b4b6dc'



// RING

export function ringBounds(home) {
  const line = ringLine(home)
  const lons = line.map(([lon]) => lon)
  const lats = line.map(([, lat]) => lat)

  return [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]]
}



// STYLE

export function addClouds(style, { frames, loading, shown, near, light }) {
  const border = style.layers.findIndex(layer => layer.id.startsWith('boundary'))
  const wanted = [...new Set([...loading, shown])].filter(i => frames[i])
  const layers = wanted.map(i => {
    const id = `${CLOUD_PREFIX}${i}`

    style.sources[id] = { type: 'raster', tiles: [cloudTileUrl(frames[i], { near, light })], tileSize: 256, maxzoom: CLOUDS_MAX_ZOOM, attribution: 'Clouds: NOAA nowCOAST' }

    return { id, type: 'raster', source: id, paint: { 'raster-opacity': i === shown ? 1 : 0, 'raster-opacity-transition': { duration: 0 }, 'raster-fade-duration': 0 } }
  })

  if (near) {
    style.sources[RING_ID] = { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ringLine(near) } } }
    layers.push({ id: RING_ID, type: 'line', source: RING_ID, paint: { 'line-color': light === 'red' ? toRed(RING_COLOR) : RING_COLOR, 'line-width': 1.6, 'line-dasharray': [3, 3], 'line-opacity': 0.8 } })
  }

  style.layers.splice(border, 0, ...layers)
}
