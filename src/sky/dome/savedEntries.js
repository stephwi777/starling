import { kindLine } from './facts.js'
import { starItem } from './skyAt.js'



// SETTINGS

const HIP_ID = /^HIP (\d+)$/



// HELPERS

function starEntry(id, prepared) {
  const match = HIP_ID.exec(id)

  if (!match) return null

  const index = prepared.stars.hip.indexOf(Number(match[1]))

  if (index < 0) return null

  const item = starItem(prepared, index)

  return { item, name: item.name, line: kindLine(item) }
}



// SAVED ENTRIES

export function savedEntries(ids, entries, prepared) {
  return ids
    .map(id => entries.find(entry => entry.item.id === id) ?? starEntry(id, prepared))
    .filter(Boolean)
}
