// SETTINGS

export const PROTOCOL = 'starling-lights'
export const LIGHT_SOURCES = { night: 'night-lights', steps: 'darkness-steps' }



// ADDRESSES

export function lightTileUrl(kind, light) {
  return `${PROTOCOL}://${kind}/{z}/{x}/{y}?light=${light}`
}

export function readTileUrl(url) {
  const [path, query] = url.replace(`${PROTOCOL}://`, '').split('?')
  const [kind, z, x, y] = path.split('/')

  return { kind, z: Number(z), x: Number(x), y: Number(y), light: new URLSearchParams(query).get('light') }
}
