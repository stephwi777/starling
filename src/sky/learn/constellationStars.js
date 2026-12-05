import { STARS } from '../catalog/stars.js'



// ASTERISM PARENTS

const PARENTS = { 'Big Dipper': ['Ursa Major'], 'Great Square': ['Pegasus', 'Andromeda'] }



// BRIGHTEST STARS

export function brightestStars(name, count = 3) {
  const cons = PARENTS[name] ?? [name]

  return STARS
    .filter(star => cons.includes(star.con))
    .sort((a, b) => a.mag - b.mag)
    .slice(0, count)
    .map(star => ({ id: star.id, tint: star.tint, mag: star.mag }))
}
