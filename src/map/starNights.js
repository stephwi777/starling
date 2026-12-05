import STAR_NIGHTS from './places/starNights.json' with { type: 'json' }



// SETTINGS

export const STALE_DAYS = 365

const DAY = 24 * 60 * 60 * 1000

export { STAR_NIGHTS }



// STAR NIGHTS

export function starNightsFor(place, now, all = STAR_NIGHTS) {
  const entry = all[place.id]

  if (!entry) return null
  if (now - new Date(`${entry.checked}T00:00:00`) > STALE_DAYS * DAY) return null

  return { line: entry.line, club: entry.club, link: entry.link }
}
