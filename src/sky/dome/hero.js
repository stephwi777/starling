import { wideCompass, fists } from '../words.js'
import { altAzOf, unproject } from './view.js'



// SETTINGS

export const RING_REACH = 36
export const HOLD = 400

const OVERHEAD = 80
const GROUPS = [
  ['Planets and the Moon', item => item.kind === 'body'],
  ['Constellations', item => item.kind === 'shape'],
  ['Named stars', item => item.kind === 'star'],
  ['Sky treasures', item => item.kind === 'deep'],
]



// RANK

export function heroRank(item) {
  if (item.kind === 'body') {
    const kind = item.object.kind

    if (kind === 'sun') return -10
    if (kind === 'moon') return 0

    return 1 + item.mag / 10
  }

  if (item.kind === 'star') return 3 + item.mag / 10
  if (item.kind === 'deep') return 6
  if (item.kind === 'shape') return 8

  return Infinity
}



// PICK

export function pickHero(hits, width, height) {
  const cx = width / 2
  const cy = height / 2
  const far = hit => Math.hypot(hit.x - cx, hit.y - cy)
  const inRing = hits.filter(hit => heroRank(hit.item) < Infinity && far(hit) <= RING_REACH)

  inRing.sort((a, b) => heroRank(a.item) - heroRank(b.item) || far(a) - far(b))

  return inRing[0]?.item ?? null
}



// HOLD

export function holdHero(current, next, now) {
  if (!current || !current.item) return { item: next, pending: null, since: now }

  if (idOf(next) === current.item.id) return { item: current.item, pending: null, since: now }

  if (current.pending && idOf(current.pending.item) === idOf(next)) {
    if (now - current.since >= HOLD) return { item: next, pending: null, since: now }

    return current
  }

  return { item: current.item, pending: { item: next }, since: now }
}

function idOf(item) {
  return item ? item.id : null
}



// WORDS

export function heroWords(item, facts) {
  if (item.kind === 'body' && item.object.kind === 'sun') return { title: 'The Sun', line: 'Never look at it directly.', icon: facts.icon }

  return { title: facts.title, line: facts.hint, icon: facts.icon }
}

function whereOf(v) {
  const { alt, az } = altAzOf(v)

  if (alt > OVERHEAD) return 'Straight overhead'

  const side = wideCompass(az)

  return `${side[0].toUpperCase()}${side.slice(1)}, ${fists(alt)}`
}



// IN VIEW

export function inViewGroups(hits, cam) {
  const seen = new Set()
  const shown = hits.filter(hit => {
    const { item } = hit
    const counts = item.kind === 'body' ? item.object.kind !== 'sun' : item.kind === 'star' || item.kind === 'shape' || item.kind === 'deep'

    if (!counts || seen.has(item.id)) return false

    seen.add(item.id)

    return true
  })

  return GROUPS.map(([title, test]) => {
    const rows = shown
      .filter(hit => test(hit.item))
      .sort((a, b) => (a.item.mag ?? 3) - (b.item.mag ?? 3))
      .map(hit => ({ item: hit.item, name: hit.item.name, where: whereOf(unproject(cam, hit.x, hit.y)) }))

    return { title, rows }
  }).filter(group => group.rows.length)
}
