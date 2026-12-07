import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'



// SAVED PLACES

const saved = new Map()
const TRIES = 90
const paths = { current: null, previous: null }

export function notePath(pathname) {
  if (pathname === paths.current) return

  paths.previous = paths.current
  paths.current = pathname
}

export function previousPath() {
  return paths.previous
}

export function scrollTarget(type, key, places) {
  return type === 'POP' ? places.get(key) ?? 0 : 0
}

export function focusHeading(root) {
  const heading = root.querySelector('h1')

  if (!heading) return false

  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: true })

  return true
}



// SCROLL TO TOP

function ScrollToTop() {
  const { pathname, key } = useLocation()
  const type = useNavigationType()
  const section = pathname.startsWith('/tonight') ? 'tonight' : pathname
  const first = useRef(true)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
  }, [])

  useEffect(() => {
    notePath(pathname)
  }, [pathname])

  useEffect(() => {
    const remember = () => saved.set(key, window.scrollY)

    window.addEventListener('scroll', remember, { passive: true })

    return () => window.removeEventListener('scroll', remember)
  }, [key])

  useEffect(() => {
    const target = scrollTarget(type, key, saved)
    let tries = 0
    let frame = 0

    const reach = () => {
      window.scrollTo({ top: target, behavior: 'instant' })
      tries += 1

      if (Math.abs(window.scrollY - target) > 2 && tries < TRIES) frame = requestAnimationFrame(reach)
    }

    reach()

    return () => cancelAnimationFrame(frame)
  }, [section])

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }

    let tries = 0
    let frame = 0

    const find = () => {
      tries += 1

      if (!focusHeading(document) && tries < TRIES) frame = requestAnimationFrame(find)
    }

    find()

    return () => cancelAnimationFrame(frame)
  }, [section])

  return null
}

export default ScrollToTop
