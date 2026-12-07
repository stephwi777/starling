import { useEffect, useState } from 'react'



// MONTH CONSTELLATION

export function useConstellationState(now, place) {
  const [state, setState] = useState({ constellation: null, failed: false })
  const month = `${now.getUTCFullYear()}-${now.getUTCMonth()}`

  useEffect(() => {
    let current = true

    import('./monthConstellation.js')
      .then(({ monthConstellation }) => {
        if (current) setState({ constellation: monthConstellation(new Date(), place), failed: false })
      })
      .catch(() => {
        if (current) setState(old => ({ ...old, failed: !old.constellation }))
      })

    return () => {
      current = false
    }
  }, [month, place])

  return state
}

export function useConstellation(now, place) {
  return useConstellationState(now, place).constellation
}
