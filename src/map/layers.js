// LAYERS

export const LAYERS = [
  { id: 'lights', name: 'Light pollution', note: 'How bright the sky is', on: true, ready: true },
  { id: 'roads', name: 'Roads', note: 'Highways and main roads', on: false, ready: true },
  { id: 'places', name: 'Stargazing places', note: 'Parks and dark-sky places', on: true, ready: true },
  { id: 'observatories', name: 'Observatories', note: 'Observatories and planetariums', on: true, ready: true },
  { id: 'aurora', name: 'Aurora', note: 'Where the aurora is right now', on: false, ready: false },
  { id: 'clouds', name: 'Clouds', note: 'Satellite photos, last 3 hours', on: false, ready: false },
]

export const LINKABLE = LAYERS.filter(layer => !layer.on).map(layer => layer.id)



// HELPERS

export function readyLayers() {
  return LAYERS.filter(layer => layer.ready)
}

export function startLayers(linked) {
  return Object.fromEntries(LAYERS.map(layer => [layer.id, layer.on || linked.includes(layer.id)]))
}
