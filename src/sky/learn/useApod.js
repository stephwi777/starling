import { useEffect, useState } from 'react'
import { apodDayOf, loadApod } from './apodStore.js'



// LOADING ONCE A DAY

let remembered = null

export async function apodOnce(day, load = loadApod) {
  if (remembered?.day === day) return remembered.result

  const result = await load()

  if (result.status === 'ready') remembered = { day, result }

  return result
}

export function keepShowing(current, result) {
  return result.status === 'ready' || !current.apod ? result : current
}



// HOOK

export function useApod(now) {
  const day = apodDayOf(now)
  const [state, setState] = useState(() => remembered?.result ?? { apod: null, status: 'loading' })

  useEffect(() => {
    let active = true

    apodOnce(day).then(result => {
      if (active) setState(current => keepShowing(current, result))
    })

    return () => { active = false }
  }, [day])

  return state
}
