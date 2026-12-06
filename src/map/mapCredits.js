// MAP CREDITS

export function keepCreditsClosed(map) {
  const box = map.getContainer().querySelector('.maplibregl-ctrl-attrib')
  let asked = false

  if (!box) return

  const close = () => {
    if (!asked) box.classList.remove('maplibregl-compact-show')
  }

  box.querySelector('.maplibregl-ctrl-attrib-button')?.addEventListener('click', () => {
    asked = true
  })
  map.on('styledata', close)
  map.on('sourcedata', close)
  close()
}
