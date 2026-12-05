import { useEffect, useState } from 'react'



// MONTH CONSTELLATION

export function useConstellation(now, place) {
  const [constellation, setConstellation] = useState(null)
  const month = `${now.getUTCFullYear()}-${now.getUTCMonth()}`

  useEffect(() => {
    let current = true

    import('./monthConstellation.js').then(({ monthConstellation }) => {
      if (current) setConstellation(monthConstellation(new Date(), place))
    })

    return () => {
      current = false
    }
  }, [month, place])

  return constellation
}
