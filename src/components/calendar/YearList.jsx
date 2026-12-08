import { useEffect, useRef, useState } from 'react'
import { hiddenEvents, monthEvents, monthsFrom, shownEvents } from '../../sky/calendar/monthEvents.js'
import { isFavorite } from '../../sky/calendar/favorites.js'
import { calendarFile } from '../../sky/calendar/ics.js'
import { download, eventLink } from './download.js'
import EventRow from './EventRow.jsx'
import useComets from '../../sky/calendar/useComets.js'



// SETTINGS

const MONTHS = 12



// HELPERS

function monthName(year, month) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(Date.UTC(year, month - 1, 15))
}



// STICK LINE

function stickLine() {
  const header = document.querySelector('.header')

  return getComputedStyle(header).position === 'fixed' ? header.offsetHeight : 0
}



// BACK TO THE CALENDAR

function backToCalendar() {
  const day = document.querySelector('.month [tabindex="0"]')
  const calm = document.documentElement.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches

  window.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' })
  day?.focus({ preventScroll: true })
}



// MONTH

function YearMonth({ year, month, events, filters, south, onPick }) {
  const [showing, setShowing] = useState(false)
  const shown = shownEvents(events, filters)
  const hidden = hiddenEvents(events, filters)
  const listId = `hidden-${year}-${month}`
  const row = event => <li key={event.id}><EventRow event={event} south={south} dated favorite={isFavorite(event, filters.favorites ?? [])} onPick={onPick} /></li>

  return (
    <div className="year-month">
      <h3>{monthName(year, month)}</h3>

      {shown.length ? <ul className="event-rows">{shown.map(row)}</ul> : <p className="calendar-note">Nothing that matches this month.</p>}

      {hidden.length > 0 && (
        <>
          <div className="year-hidden">
            <p>{hidden.length} more this month in kinds you’ve turned off{showing ? ', shown just here' : ''}.</p>
            <button type="button" className="soft-button" aria-expanded={showing} aria-controls={listId} onClick={() => setShowing(now => !now)}>{showing ? 'Hide them' : 'Show them'}</button>
          </div>

          <ul className="event-rows quiet" id={listId} hidden={!showing}>{showing && hidden.map(row)}</ul>
        </>
      )}
    </div>
  )
}



// YEAR LIST

function YearList({ place, start, filters, south, onPick }) {
  const [open, setOpen] = useState(false)
  const [months, setMonths] = useState([])
  const [built, setBuilt] = useState('')
  const onScreen = useRef('')
  const { version } = useComets()
  const [stuck, setStuck] = useState(false)
  const cap = useRef(null)

  useEffect(() => {
    let watcher

    function watch() {
      const line = stickLine()

      watcher?.disconnect()
      watcher = new IntersectionObserver(([entry]) => {
        setStuck(entry.isIntersecting && entry.intersectionRatio < 1 && entry.boundingClientRect.top < line + 2)
      }, { rootMargin: `${-line - 2}px 0px 0px 0px`, threshold: [0, 1] })
      watcher.observe(cap.current)
    }

    watch()
    window.addEventListener('resize', watch)

    return () => {
      watcher.disconnect()
      window.removeEventListener('resize', watch)
    }
  }, [])

  const span = `${place.latitude},${place.longitude},${place.timeZone}|${start.year}-${start.month}`
  const key = `${span}|c${version}`

  useEffect(() => {
    if (!open || built === key) return

    const list = monthsFrom(start.year, start.month, MONTHS)
    const done = []
    let timer

    const step = () => {
      const next = list[done.length]
      const keep = onScreen.current === span

      done.push({ ...next, events: monthEvents(place, next.year, next.month) })
      onScreen.current = span
      setMonths(old => [...done, ...(keep ? old.slice(done.length) : [])])

      if (done.length < list.length) timer = setTimeout(step, 0)
      else setBuilt(key)
    }

    timer = setTimeout(step, 0)

    return () => clearTimeout(timer)
  }, [open, built, key, span, place, start.year, start.month])

  const working = open && built !== key
  const everything = months.flatMap(({ events }) => shownEvents(events, filters))

  function addAll() {
    download('starling-sky-events.ics', calendarFile(everything, { place, linkFor: eventLink, remind: event => isFavorite(event, filters.favorites ?? []) }))
  }

  return (
    <details className="year-list" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>
        <span>All events by month</span>
        <small>Next 12 months</small>
      </summary>

      <div className={stuck ? 'year-cap stuck' : 'year-cap'} ref={cap} aria-hidden="true" />

      {(working || everything.length > 0) && (
        <div className="year-actions">
          <button type="button" className="soft-button" disabled={working} onClick={addAll}>Add all to your calendar</button>
          <p>Works with Apple, Google and Outlook. Follows your checklist and search.</p>
        </div>
      )}

      {months.length > 0 && (
        <div className="year-top">
          <button type="button" aria-label="Back to the calendar" title="Back to the calendar" onClick={backToCalendar} />
        </div>
      )}

      {months.map(({ year, month, events }) => <YearMonth key={`${year}-${month}`} year={year} month={month} events={events} filters={filters} south={south} onPick={onPick} />)}

      {working && months.length < MONTHS && <p className="calendar-note" role="status">Working out the rest of the year…</p>}
    </details>
  )
}

export default YearList
