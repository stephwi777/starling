import { useLayoutEffect, useRef } from 'react'
import Chevron from '../ui/Chevron.jsx'
import { dragOffset, settleSheet } from '../../map/sheetDrag.js'
import './MapPanel.css'



// SETTINGS

const SLOP = 6
const STALE_MS = 100
const ROW_GAP = 16
const BODY_END = 18



// HELPERS

function peekOf(element) {
  const head = element.querySelector('.map-panel-head')
  const rows = [...element.querySelectorAll('.map-panel-body > :is(.map-search, .map-no-place)')]
  const tall = rows.reduce((sum, row) => sum + row.offsetHeight, 0)

  return { peek: head.offsetHeight + tall + ROW_GAP * Math.max(rows.length - 1, 0) + BODY_END, watched: [head, ...rows] }
}



// MAP PANEL

function MapPanel({ panelRef, sheet, open, expanded, onClose, onExpand, onSettle, onPeek, closeRef, children }) {
  const state = sheet ? (expanded ? 'open' : 'small') : (open ? 'open' : 'closed')
  const hidden = !sheet && !open
  const drag = useRef(null)
  const dragged = useRef(false)

  useLayoutEffect(() => {
    const element = panelRef?.current

    if (!sheet || !element) return undefined

    const measure = () => {
      const { peek } = peekOf(element)

      element.style.setProperty('--peek', `${peek}px`)
      onPeek?.(peek)
    }

    measure()

    if (typeof ResizeObserver === 'undefined') return undefined

    const watch = new ResizeObserver(measure)

    peekOf(element).watched.forEach(part => watch.observe(part))

    return () => watch.disconnect()
  })

  function grab(event) {
    if (!sheet || event.button !== 0) return

    const element = panelRef.current
    const peek = parseFloat(element.style.getPropertyValue('--peek')) || 0

    dragged.current = false
    drag.current = { id: event.pointerId, from: event.clientY, last: event.clientY, time: event.timeStamp, speed: 0, offset: expanded ? 0 : element.offsetHeight - peek, travel: element.offsetHeight - peek, moving: false }
  }

  function move(event) {
    const now = drag.current

    if (!now || event.pointerId !== now.id) return

    const moved = event.clientY - now.from

    if (!now.moving && Math.abs(moved) < SLOP) return

    const element = panelRef.current
    const stage = element.parentElement

    if (!now.moving) {
      now.moving = true
      event.currentTarget.setPointerCapture(event.pointerId)
      element.dataset.dragging = ''
    }

    if (event.timeStamp > now.time) now.speed = (event.clientY - now.last) / (event.timeStamp - now.time)
    now.last = event.clientY
    now.time = event.timeStamp
    now.offset = dragOffset({ expanded, moved, travel: now.travel })
    element.style.transform = `translateY(${now.offset}px)`
    stage.style.setProperty('--sheet-drag', `${stage.clientHeight - element.offsetTop - now.offset}px`)
  }

  function drop(event) {
    const now = drag.current

    drag.current = null

    if (!now?.moving) return

    const element = panelRef.current
    const stage = element.parentElement
    const speed = event.timeStamp - now.time > STALE_MS ? 0 : now.speed
    const next = settleSheet({ offset: now.offset, speed, travel: now.travel })

    delete element.dataset.dragging
    element.style.transform = ''
    stage.style.removeProperty('--sheet-drag')
    dragged.current = true

    if (next !== expanded) onSettle(next)
  }

  function skipClick(event) {
    if (!dragged.current) return

    dragged.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <>
      {hidden && <h1 className="visually-hidden">Sky map</h1>}

      <aside ref={panelRef} id="map-panel" className="map-panel" data-state={state} aria-labelledby="map-title" inert={hidden || undefined}>
        <div className="map-panel-head" onPointerDown={grab} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onClickCapture={skipClick}>
          <h1 id="map-title">Sky map</h1>

          {sheet ? (
            <button type="button" className="map-handle" aria-expanded={expanded} aria-controls="map-panel" onClick={onExpand}>
              {expanded ? 'Show less' : 'Show more'}
              <Chevron className="map-handle-chevron" />
            </button>
          ) : (
            <button ref={closeRef} type="button" className="map-close" aria-label="Close the panel" aria-expanded={open} aria-controls="map-panel" onClick={onClose}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
            </button>
          )}
        </div>

        <div className="map-panel-body">{children}</div>
      </aside>
    </>
  )
}

export default MapPanel
