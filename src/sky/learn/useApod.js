import { useEffect, useState } from 'react'
import { loadApod } from './apodStore.js'



// LOADING ONCE

let remembered = null

export async function apodOnce(load = loadApod) {
  if (remembered) return remembered

  const result = await load()

  if (result.status === 'ready') remembered = result

  return result
}



// HOOK

export function useApod() {
  const [state, setState] = useState(() => remembered ?? { apod: null, status: 'loading' })

  useEffect(() => {
    if (remembered) return
    let active = true

    apodOnce().then(result => {
      if (active) setState(result)
    })

    return () => { active = false }
  }, [])

  return state
}
