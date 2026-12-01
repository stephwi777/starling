// SETTINGS

const HOUR = 60 * 60 * 1000
const DAYS_BACK = 7



// LOCAL TIME

function localParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(date)

  return Object.fromEntries(parts.map(part => [part.type, part.value]))
}



// RULER

export function sunRuler(now, timeZone) {
  const end = Math.floor(now.getTime() / HOUR) * HOUR
  const notches = []
  const days = []
  let lastDay = null

  for (let t = end - DAYS_BACK * 24 * HOUR; t <= end; t += HOUR) {
    const time = new Date(t)
    const parts = localParts(time, timeZone)
    const day = `${parts.year}-${parts.month}-${parts.day}`
    const hour = Number(parts.hour)

    if (day !== lastDay) {
      days.push({ noon: new Date(t + (12 - hour) * HOUR), day: Number(parts.day) })
      lastDay = day
    }

    notches.push({ time, night: days.length - 1, kind: hour === 0 ? 'noon' : hour === 12 ? 'midnight' : 'hour' })
  }

  if (now.getTime() !== end) {
    const parts = localParts(now, timeZone)

    if (`${parts.year}-${parts.month}-${parts.day}` !== lastDay) days.push({ noon: new Date(now.getTime() + (12 - Number(parts.hour)) * HOUR), day: Number(parts.day) })

    notches.push({ time: now, night: days.length - 1, kind: 'hour' })
  }

  return { notches, days, home: notches.length - 1, today: days.length - 1 }
}
