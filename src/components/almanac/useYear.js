import { useEffect, useState } from 'react'
import { monthDays } from '../../sky/almanac/year.js'



// SETTINGS

const finished = new Map()



// YEAR

function keyFor(place, year) {
  return `${place.latitude},${place.longitude},${place.timeZone} ${year}`
}

function useYear(place, year) {
  const key = keyFor(place, year)
  const [state, setState] = useState({ key: null, days: [] })

  useEffect(() => {
    if (finished.has(key)) return

    let month = 1
    let days = []
    let timer

    function next() {
      days = [...days, ...monthDays(place, year, month)]
      month += 1

      if (month > 12) finished.set(key, days)
      else timer = setTimeout(next, 0)

      setState({ key, days })
    }

    timer = setTimeout(next, 0)

    return () => clearTimeout(timer)
  }, [key, place, year])

  const days = finished.get(key) ?? (state.key === key ? state.days : [])

  return { days, ready: finished.has(key) }
}

export default useYear
