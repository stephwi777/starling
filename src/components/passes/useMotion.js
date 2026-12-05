import { useEffect, useState } from 'react'



// MOTION

export function motionAllowed() {
  if (typeof matchMedia === 'undefined') return false
  return matchMedia('(prefers-reduced-motion: no-preference)').matches && !document.documentElement.classList.contains('still')
}

export function useMotion() {
  const [ok, setOk] = useState(motionAllowed)

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: no-preference)')
    const update = () => setOk(motionAllowed())
    const watcher = new MutationObserver(update)

    query.addEventListener('change', update)
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    return () => {
      query.removeEventListener('change', update)
      watcher.disconnect()
    }
  }, [])

  return ok
}
