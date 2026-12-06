// SETTINGS

const DEAD_STATUSES = new Set([404, 410])
const DEAD_CODES = new Set(['ENOTFOUND', 'ECONNREFUSED'])



// VERDICTS

export function linkVerdict({ status = null, code = null }) {
  if (status >= 200 && status < 400) return 'ok'
  if (DEAD_STATUSES.has(status) || DEAD_CODES.has(code)) return 'dead'

  return 'unsure'
}

export function needsGet(answer) {
  return linkVerdict(answer) !== 'ok'
}



// LISTS

export function knownLinks(found, dead) {
  return [...new Set([...found, ...dead])]
}



// DROPPING

export function withoutDeadLinks(places, dead) {
  return places.map(place => {
    if (!dead.has(place.website)) return place

    const { website: _, ...kept } = place

    return kept
  })
}
