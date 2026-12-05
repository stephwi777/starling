import { useEffect, useState } from 'react'
import { loadApod } from './apodStore.js'

let remembered = null

export function useApod() {
  const [state, setState] = useState(() => remembered ?? { apod: null, status: 'loading' })

  useEffect(() => {
    if (remembered) return
    let active = true

    loadApod().then(result => {
      if (!active) return
      remembered = result
      setState(result)
    })

    return () => { active = false }
  }, [])

  return state
}
