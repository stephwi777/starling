import { useEffect, useSyncExternalStore } from 'react'
import { SAMPLE_COMETS } from './cometSample.js'
import { cometState, loadComets, setCometState, subscribeComets } from './cometStore.js'



// LOADING ONCE A DAY

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

let askedAt = null

export function cometsDue(asked, now) {
  return asked === null || now - asked >= DAY
}

function wantsSample() {
  return import.meta.env.DEV && new URLSearchParams(globalThis.location?.search).get('comets') === 'sample'
}

function start() {
  if (!cometsDue(askedAt, Date.now())) return

  askedAt = Date.now()

  if (wantsSample()) {
    setCometState({ comets: SAMPLE_COMETS, status: 'ready', now: new Date() })
    return
  }

  loadComets()
    .then(({ comets, status }) => {
      if (status === 'ready' || !cometState().comets.length) setCometState({ comets, status, now: new Date() })
    })
    .catch(() => {
      if (!cometState().comets.length) setCometState({ comets: [], status: 'failed', now: new Date() })
    })
}



// HOOK

function useComets() {
  const state = useSyncExternalStore(subscribeComets, cometState)

  useEffect(() => {
    const wake = () => {
      if (!document.hidden) start()
    }

    start()

    const timer = setInterval(wake, HOUR)
    document.addEventListener('visibilitychange', wake)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [])

  return state
}

export default useComets
