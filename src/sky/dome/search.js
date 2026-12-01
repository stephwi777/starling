import { kindLine } from './facts.js'
import { starItem } from './skyAt.js'
import { STARS } from '../catalog/stars.js'



// WORDS

function plain(text) {
  return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}



// ENTRIES

export function searchEntries(sky, prepared) {
  const items = [
    ...sky.bodies.map(body => body.item),
    ...STARS.map(star => prepared.stars.hip.indexOf(star.hip)).filter(index => index >= 0).map(index => starItem(prepared, index)),
    ...sky.shapes.map(shape => shape.item),
    ...sky.deep.map(object => object.item),
  ]

  return items.map(item => ({ item, name: item.name, line: kindLine(item) }))
}



// SEARCH

function rank(entry, query) {
  const names = [plain(entry.name)]
  const others = [plain(entry.item.id), plain(entry.item.object?.desig)]

  if (names[0].startsWith(query)) return 0
  if (others.some(other => other === query)) return 0
  if (others.some(other => other.startsWith(query))) return 1
  if (names[0].split(/[\s-]+/).some(word => word.startsWith(query))) return 2
  if (names[0].includes(query) || others.some(other => other.includes(query))) return 3

  return -1
}

export function searchSky(query, entries) {
  const text = plain(query).trim()

  if (!text) return []

  return entries
    .map((entry, order) => ({ entry, order, score: rank(entry, text) }))
    .filter(match => match.score >= 0)
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, 8)
    .map(match => match.entry)
}
