// SETTINGS

export const PROTOCOL = 'starling-clouds'
export const NOWCOAST = 'https://nowcoast.noaa.gov/geoserver/satellite/wms'
export const SHARP_LAYER = 'goes_longwave_imagery'
export const WORLD_LAYER = 'global_longwave_imagery_mosaic'



// PHOTO ADDRESSES

export function capabilitiesUrl(layer) {
  return `https://nowcoast.noaa.gov/geoserver/satellite/${layer}/wms?service=WMS&request=GetCapabilities&version=1.3.0`
}

export function mapUrl(layer, time, box, width = 256, height = 256) {
  const query = new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: layer, styles: '', crs: 'EPSG:3857', bbox: box.join(','), width, height, format: 'image/png', transparent: 'true', time: new Date(time).toISOString() })

  return `${NOWCOAST}?${query}`
}



// TILE ADDRESSES

export function cloudTileUrl(frame, { near, light }) {
  const nearText = near ? `${near.latitude.toFixed(2)},${near.longitude.toFixed(2)}` : ''
  const query = new URLSearchParams({ time: frame.time, world: frame.world, next: frame.worldNext ?? '', blend: frame.blend, sharp: frame.sharp ? 1 : 0, near: nearText, light })

  return `${PROTOCOL}://{z}/{x}/{y}?${query.toString().replaceAll('%2C', ',')}`
}

export function readCloudUrl(url) {
  const [path, query] = url.replace(`${PROTOCOL}://`, '').split('?')
  const [z, x, y] = path.split('/').map(Number)
  const params = new URLSearchParams(query)
  const [latitude, longitude] = (params.get('near') ?? '').split(',').map(Number)
  const next = params.get('next') ?? ''

  const frame = { time: Number(params.get('time')), world: Number(params.get('world')), worldNext: next === '' ? null : Number(next), blend: Number(params.get('blend')), sharp: params.get('sharp') === '1' }

  return { z, x, y, frame, near: !params.get('near') ? null : { latitude, longitude }, light: params.get('light') }
}
