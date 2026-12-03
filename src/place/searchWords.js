// MESSAGES

export const searchFailed = 'Search isn’t working right now. Check your connection and try again.'

export function foundMessage(count, text) {
  if (count === 0) return `No places match ‘${text}’. Check the spelling or try a nearby town.`
  return count === 1 ? '1 place found' : `${count} places found`
}
