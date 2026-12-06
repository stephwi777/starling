// HELPERS

function trimmed(pathname) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
}



// FULL SCREEN

const FULL_SCREEN = ['/tools/dome', '/tools/phone']

export function isFullScreen(pathname) {
  return FULL_SCREEN.includes(trimmed(pathname))
}



// MAP PAGE

export function isMapPage(pathname) {
  return trimmed(pathname) === '/map'
}



// FOOTER

export function hasFooter(pathname) {
  return !isFullScreen(pathname) && !isMapPage(pathname)
}
