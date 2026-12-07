import { useEffect, useRef, useState } from 'react'
import { shouldRefresh, sleptFor } from './cloudScene.js'



// SETTINGS

const MINUTE = 60 * 1000



// WAKE

export function useWake(active, check) {
  const checkNow = useRef(check)

  useEffect(() => {
    checkNow.current = check
  })

  useEffect(() => {
    if (active === null || active === false) return

    let hiddenAt = document.hidden ? Date.now() : null
    let last = Date.now()

    const tick = () => {
      const now = Date.now()
      const gap = now - last

      last = now
      checkNow.current({ now, hidden: document.hidden, hiddenFor: document.hidden ? 0 : sleptFor(gap) })
    }

    const wake = () => {
      const now = Date.now()

      if (document.hidden) {
        hiddenAt = now
        return
      }

      const hiddenFor = hiddenAt === null ? 0 : now - hiddenAt

      hiddenAt = null
      last = now
      checkNow.current({ now, hidden: false, hiddenFor })
    }

    const timer = setInterval(tick, MINUTE)

    document.addEventListener('visibilitychange', wake)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [active])
}



// FRESH ROUND

export function useFreshRound(active) {
  const [round, setRound] = useState(0)
  const askedAt = useRef(0)

  useEffect(() => {
    askedAt.current = Date.now()
  }, [active])

  useWake(active, ({ now, hidden, hiddenFor }) => {
    if (hidden || !shouldRefresh({ newest: askedAt.current, now, hiddenFor })) return

    askedAt.current = now
    setRound(count => count + 1)
  })

  return round
}

export function useFreshTime(active) {
  const round = useFreshRound(active)
  const [fresh, setFresh] = useState(() => ({ active, at: new Date() }))

  useEffect(() => {
    const timer = setTimeout(() => setFresh({ active, at: new Date() }))

    return () => clearTimeout(timer)
  }, [active, round])

  return { round, at: fresh.active === active ? fresh.at : null }
}
