// LAYERS

export const LAYERS = [
  { id: 'lights', name: 'Light pollution', note: 'How bright the sky is', on: true, ready: true },
  { id: 'roads', name: 'Roads', note: 'Highways and main roads', on: false, ready: true },
  { id: 'places', name: 'Stargazing places', note: 'Dark-sky places, parks and viewpoints', on: true, ready: false },
  { id: 'observatories', name: 'Observatories', note: 'Observatories and planetariums', on: true, ready: false },
  { id: 'aurora', name: 'Aurora', note: 'Where the aurora is right now', on: false, ready: false },
  { id: 'clouds', name: 'Clouds', note: 'Satellite, then forecast clouds', on: false, ready: false },
]

export const LINKABLE = LAYERS.filter(layer => !layer.on).map(layer => layer.id)



// HELPERS

export function readyLayers() {
  return LAYERS.filter(layer => layer.ready)
}

export function startLayers(linked) {
  return Object.fromEntries(LAYERS.map(layer => [layer.id, layer.on || linked.includes(layer.id)]))
}
