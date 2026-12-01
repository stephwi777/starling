import { useEffect, useId, useRef } from 'react'
import './DomePanels.css'



// SETTINGS

const SWIPE_CLOSE = 60



// PANEL

function DomePanel({ open, title, subtitle, icon, onClose, className = '', children }) {
  const ref = useRef(null)
  const swipeStart = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!open) return undefined

    const opener = document.activeElement
    dialog.show()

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

  const swipe = {
    onPointerDown: event => {
      swipeStart.current = event.clientY
    },
    onPointerUp: event => {
      if (swipeStart.current !== null && event.clientY - swipeStart.current > SWIPE_CLOSE) onClose()

      swipeStart.current = null
    },
    onPointerCancel: () => {
      swipeStart.current = null
    },
  }

  return (
    <dialog ref={ref} className={`dome-panel ${className}`.trim()} aria-labelledby={titleId}>
      <div className="dome-grabber" aria-hidden="true" {...swipe} />
      <div className="dome-panel-head" {...swipe}>
        {icon}
        <div>
          <h1 id={titleId}>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button className="dome-close" type="button" aria-label={`Close ${title}`} onClick={onClose}>✕</button>
      </div>
      {children}
    </dialog>
  )
}

export default DomePanel
