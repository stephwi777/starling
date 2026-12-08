import * as Astronomy from 'astronomy-engine'
import { HINTS } from '../catalog/hints.js'
import { STARS } from '../catalog/stars.js'
import { HOUR } from './skyTools.js'
import { coverSight, findCover, occultationEvent } from './occultations.js'



// SETTINGS

const FAINTEST = 3.5
const PATH_WIDTH = 6.6
const NEAR = 1.2
const FAR = 1000
const COVERED_ELSEWHERE = ['Aldebaran', 'Regulus', 'Spica', 'Antares', 'Alcyone']
const RADIAN = Math.PI / 180



// CANDIDATES

function eclipticLatitude({ ra, dec }) {
  const vector = Astronomy.VectorFromSphere(new Astronomy.Spherical(dec, ra * 15, 1), new Astronomy.AstroTime(new Date(Date.UTC(2000, 0, 1, 12))))

  return Astronomy.Ecliptic(vector).elat
}

const CANDIDATES = STARS.filter(star => star.mag <= FAINTEST && !COVERED_ELSEWHERE.includes(star.id) && Math.abs(eclipticLatitude(star)) < PATH_WIDTH)



// FINDING

function apart(moon, star) {
  const cos = Math.sin(moon.dec * RADIAN) * Math.sin(star.dec * RADIAN) + Math.cos(moon.dec * RADIAN) * Math.cos(star.dec * RADIAN) * Math.cos((moon.ra - star.ra) * 15 * RADIAN)

  return Math.acos(Math.min(1, cos)) / RADIAN
}

function closeHours(start, end, observer) {
  const moon = []

  for (let time = start.getTime(); time <= end.getTime(); time += HOUR) {
    const date = new Date(time)

    moon.push({ date, ...Astronomy.Equator(Astronomy.Body.Moon, date, observer, false, true) })
  }

  return CANDIDATES.flatMap(star => {
    const hits = []

    for (const spot of moon) {
      const distance = apart(spot, star)
      const last = hits.at(-1)

      if (distance >= NEAR) continue
      if (last && spot.date - last.until <= HOUR) {
        if (distance < last.distance) Object.assign(last, { date: spot.date, distance })
        last.until = spot.date
      } else {
        hits.push({ star, date: spot.date, until: spot.date, distance })
      }
    }

    return hits
  })
}



// STAR COVERS

export function starCovers(start, end, place, observer) {
  return closeHours(start, end, observer).flatMap(({ star, date }) => {
    Astronomy.DefineStar(Astronomy.Body.Star8, star.ra, star.dec, FAR)

    const cover = findCover(Astronomy.Body.Star8, date, observer)
    const sight = cover && coverSight(cover, observer, false)

    return sight ? [occultationEvent({ id: star.id, short: star.id, label: star.id, hint: HINTS[star.id], cover, sight, place, observer })] : []
  })
}

export const COVER_CANDIDATES = CANDIDATES.map(star => star.id)
