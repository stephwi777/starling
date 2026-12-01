// FULL SCREEN

const FULL_SCREEN = ['/tools/dome']

export function isFullScreen(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  return FULL_SCREEN.includes(path)
}
