import { angleBetween } from './projections.js'



// SETTINGS

const RAD = Math.PI / 180
const START_MAG = 2.6
const START_RANGE = 40
const STEP_MAG = 4.6
const LONGEST_HOP = 8.5
const HOP_COST = 2
const STRETCH = 0.35



// WORDS

const DIRECTIONS = ['right', 'up and to the right', 'up', 'up and to the left', 'left', 'down and to the left', 'down', 'down and to the right']

export function chartDirection(from, to, mirror = false) {
  const east = Math.sin((to.ra - from.ra) * RAD) * Math.cos(to.dec * RAD)
  const north = Math.cos(from.dec * RAD) * Math.sin(to.dec * RAD) - Math.sin(from.dec * RAD) * Math.cos(to.dec * RAD) * Math.cos((to.ra - from.ra) * RAD)
  const across = mirror ? east : -east
  const angle = (Math.atan2(north, across) / RAD + 360) % 360

  return DIRECTIONS[Math.round(angle / 45) % 8]
}

export function distanceWords(degrees, advanced = false) {
  const words = degrees < 1.5 ? 'one finger' : degrees < 2.5 ? 'two fingers' : degrees < 4.5 ? 'three fingers' : degrees < 7.5 ? 'half a fist' : degrees < 12.5 ? 'one fist' : degrees < 17.5 ? 'a fist and a half' : `${Math.round(degrees / 10)} fists`

  return advanced ? `${words} (${degrees.toFixed(1)}°)` : words
}

export function starName(star) {
  return star.label || 'a faint star'
}

export function objectName(name) {
  return /^[MC]\d|[’']s /.test(name) ? name : `the ${name}`
}



// PATH

function isProperName(label) {
  return Boolean(label) && !/^[α-ω]/.test(label)
}

function pickStart(target, stars) {
  const choices = stars.filter(star => star.mag <= START_MAG && isProperName(star.label) && angleBetween(star, target) <= START_RANGE)

  if (!choices.length) return null

  return choices.reduce((best, star) => {
    const score = angleBetween(star, target) + star.mag * 6

    return score < best.score ? { star, score } : best
  }, { star: null, score: Infinity }).star
}

function shortestPath(start, target, nodes) {
  const all = [start, ...nodes.filter(node => node !== start), target]
  const cost = new Map(all.map(node => [node, Infinity]))
  const previous = new Map()
  const open = new Set(all)

  cost.set(start, 0)

  while (open.size) {
    let here = null

    open.forEach(node => {
      if (!here || cost.get(node) < cost.get(here)) here = node
    })

    if (cost.get(here) === Infinity || here === target) break

    open.delete(here)

    open.forEach(node => {
      const gap = angleBetween(here, node)

      if (gap > LONGEST_HOP) return

      const next = cost.get(here) + gap * gap * STRETCH + HOP_COST + (node === target ? 0 : node.mag * 0.3)

      if (next < cost.get(node)) {
        cost.set(node, next)
        previous.set(node, here)
      }
    })
  }

  if (!previous.has(target) && start !== target) return null

  const path = [target]

  while (path[0] !== start) path.unshift(previous.get(path[0]))

  return path
}

export function findHop(target, stars) {
  const start = pickStart(target, stars)

  if (!start) return null

  const reach = angleBetween(start, target) + 6
  const nodes = stars.filter(star => star.mag <= STEP_MAG && angleBetween(star, target) <= reach && angleBetween(star, target) > 0.3)
  const path = shortestPath(start, target, nodes)

  if (path) return { start, path, direct: false }

  return { start, path: [start, target], direct: true }
}



// STEPS

export function hopSteps(hop, target, { mirror = false, advanced = false, startHint = null } = {}) {
  const [start, ...rest] = hop.path
  const steps = [`Start at ${starName(start)}${startHint ? `, ${startHint.charAt(0).toLowerCase()}${startHint.slice(1).replace(/\.$/, '')}` : ''}.`]

  rest.forEach((node, i) => {
    const from = hop.path[i]
    const way = chartDirection(from, node, mirror)
    const far = distanceWords(angleBetween(from, node), advanced)

    if (node === target || i === rest.length - 1) {
      steps.push(hop.direct
        ? `Aim ${way} from ${starName(from)}, about ${far}, and sweep slowly: ${objectName(target.name)} is there.`
        : `Look ${way} about ${far}: there’s ${objectName(target.name)}!`)
    } else {
      steps.push(`Hop ${way} about ${far} to ${starName(node)}.`)
    }
  })

  return steps
}
