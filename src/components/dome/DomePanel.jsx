import { useEffect, useId, useRef, useState } from 'react'
import CloseButton from '../ui/CloseButton.jsx'
import './DomePanels.css'



// SETTINGS

const SLOP = 6
const FLICK = 0.5
const STALE_MS = 100
const GROW = 40
const SHRINK = 70
const CLOSE_TALL = 260
const SCROLLED = 8



// HELPERS

function phoneSheet() {
  return typeof matchMedia === 'function' && !matchMedia('(min-width: 760px)').matches
}



// PANEL

function DomePanel({ open, title, subtitle, icon, side = 'top-right', onClose, className = '', children }) {
  const ref = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const titleId = useId()
  const [tall, setTall] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!open) return undefined

    const opener = document.activeElement
    dialog.show()
    setTall(false)
    setScrolled(false)

    return () => {
      if (dialog.open) dialog.close()
      if (opener && opener.isConnected) opener.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined

    const press = event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return

      event.preventDefault()
      onClose()
    }

    document.addEventListener('keydown', press)

    return () => document.removeEventListener('keydown', press)
  }, [open, onClose])

  function grab(event) {
    if (!phoneSheet() || event.button > 0 || event.target.closest('button:not(.dome-grabber)')) return

    dragged.current = false
    drag.current = { id: event.pointerId, from: event.clientY, last: event.clientY, time: event.timeStamp, speed: 0, height: ref.current.offsetHeight, moved: 0, moving: false }
  }

  function move(event) {
    const now = drag.current

    if (!now || event.pointerId !== now.id) return

    const moved = event.clientY - now.from

    if (!now.moving && Math.abs(moved) < SLOP) return

    const dialog = ref.current

    if (!now.moving) {
      now.moving = true
      event.currentTarget.setPointerCapture(event.pointerId)
      dialog.dataset.dragging = ''
    }

    if (event.timeStamp > now.time) now.speed = (event.clientY - now.last) / (event.timeStamp - now.time)
    now.last = event.clientY
    now.time = event.timeStamp
    now.moved = moved

    if (moved < 0) {
      dialog.style.maxHeight = `${now.height - moved}px`
      dialog.style.transform = ''
    } else {
      dialog.style.maxHeight = ''
      dialog.style.transform = `translateY(${moved}px)`
    }
  }

  function drop(event) {
    const now = drag.current

    drag.current = null

    if (!now?.moving) return

    const dialog = ref.current
    const speed = event.timeStamp - now.time > STALE_MS ? 0 : now.speed

    dragged.current = true
    delete dialog.dataset.dragging
    dialog.style.maxHeight = ''
    dialog.style.transform = ''

    const down = now.moved > SHRINK || speed > FLICK
    const up = now.moved < -GROW || speed < -FLICK

    if (tall && now.moved > CLOSE_TALL) onClose()
    else if (tall && down) setTall(false)
    else if (!tall && down) onClose()
    else if (!tall && up) setTall(true)
  }

  function skipClick(event) {
    if (!dragged.current) return

    dragged.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  const handle = { onPointerDown: grab, onPointerMove: move, onPointerUp: drop, onPointerCancel: drop, onClickCapture: skipClick }

  return (
    <dialog ref={ref} className={`dome-panel ${className}`.trim()} data-side={side} data-tall={tall || undefined} data-scrolled={scrolled || undefined} aria-labelledby={titleId}>
      <div className="dome-panel-top" {...handle}>
        <button className="dome-grabber" type="button" aria-label={tall ? `Make ${title} smaller` : `Make ${title} taller`} aria-expanded={tall} onClick={() => setTall(current => !current)} />
        <div className="dome-panel-head">
          {icon}
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <CloseButton className="dome-close" label={`Close ${title}`} onClick={onClose} />
        </div>
      </div>
      <div className="dome-panel-body" onScroll={event => setScrolled(event.currentTarget.scrollTop > SCROLLED)}>
        {children}
      </div>
    </dialog>
  )
}

export default DomePanel
