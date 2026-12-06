// SORT

function ease(object) {
  return object.gear * 4 + object.mag - object.track[object.bestIndex].alt / 40
}

export function sortEasiest(list) {
  return [...list].sort((a, b) => ease(a) - ease(b))
}
