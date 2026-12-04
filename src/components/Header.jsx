import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import LogoMark from './LogoMark.jsx'
import { usePlace } from '../place/usePlace.js'
import { shortName } from '../place/placeNames.js'
import { isMapPage } from '../fullScreen.js'
import { PIN_PATH } from './ui/pinPath.js'
import './Header.css'



// HEADER

function Header() {
  const [scrolled, setScrolled] = useState(false)
  const { place, isSample, openPicker } = usePlace()
  const bar = useRef(null)
  const onMap = isMapPage(useLocation().pathname)
  const classes = ['header', scrolled && 'scrolled', onMap && 'on-map'].filter(Boolean).join(' ')

  useEffect(() => {
    const root = document.documentElement
    const watcher = new ResizeObserver(([entry]) => root.style.setProperty('--header-height', `${entry.target.offsetHeight}px`))

    watcher.observe(bar.current)
    return () => watcher.disconnect()
  }, [])

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)

    update()
    window.addEventListener('scroll', update, { passive: true })

    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <header ref={bar} className={classes}>
      <div className="bar">
        <Link className="logo" to="/">
          <LogoMark />
          Starling
        </Link>

        <nav aria-label="Main">
          <NavLink to="/tonight">Tonight</NavLink>
          <NavLink to="/calendar">Calendar</NavLink>
          <NavLink to="/map">Map</NavLink>
          <NavLink to="/learn">Learn</NavLink>
          <NavLink to="/tools">Tools</NavLink>
        </nav>

        <button
          className="location"
          aria-haspopup="dialog"
          title={isSample ? undefined : `${shortName(place)}. Change location`}
          onClick={openPicker}
        >
          <svg viewBox="0 0 12 16" aria-hidden="true">
            <path d={PIN_PATH} />
          </svg>
          <span>{isSample ? 'Set location' : shortName(place)}</span>
        </button>
      </div>
    </header>
  )
}

export default Header
