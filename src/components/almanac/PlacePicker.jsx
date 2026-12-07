import { useEffect, useRef, useState } from 'react'
import { searchPlaces } from '../../place/placeApi.js'
import SearchGlyph from '../ui/SearchGlyph.jsx'
import '../PlaceDialog.css'



// MESSAGES

const searchFailed = 'Search isn’t working right now. Check your connection and try again.'

function foundMessage(count, text) {
  if (count === 0) return `No places match ‘${text}’. Check the spelling or try a nearby town.`

  return count === 1 ? '1 place found' : `${count} places found`
}



// PLACE PICKER

function PlacePicker({ open, onPick, onClose }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const dialogRef = useRef(null)
  const searchRef = useRef(null)
  const controllerRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (open && !dialog.open) {
      dialog.showModal()
      searchRef.current.focus()
    }

    if (!open && dialog.open) dialog.close()
  }, [open])

  async function runSearch(text) {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    try {
      const places = await searchPlaces(text, controller.signal)
      if (controller.signal.aborted) return
      setResults(places)
      setStatus(foundMessage(places.length, text))
    } catch (error) {
      if (error.name === 'AbortError') return
      setResults([])
      setStatus(searchFailed)
    }
  }

  useEffect(() => {
    const text = query.trim()

    if (text.length < 2) return

    const timer = setTimeout(() => runSearch(text), 300)

    return () => clearTimeout(timer)
  }, [query])

  function change(event) {
    setQuery(event.target.value)

    if (event.target.value.trim().length < 2) {
      controllerRef.current?.abort()
      setResults([])
      setStatus('')
    }
  }

  function submit(event) {
    event.preventDefault()
    const text = query.trim()
    if (text.length >= 2) runSearch(text)
  }

  function choose(place) {
    onPick(place)
    dialogRef.current.close()
  }

  function closed() {
    controllerRef.current?.abort()
    setQuery('')
    setResults([])
    setStatus('')
    onClose()
  }

  return (
    <dialog ref={dialogRef} className="place-dialog" aria-labelledby="almanac-place-title" onClose={closed} onClick={event => event.target === dialogRef.current && dialogRef.current.close()}>
      <div>
        <button className="place-close" type="button" aria-label="Close" onClick={() => dialogRef.current.close()}>×</button>

        <h2 id="almanac-place-title">Show another place</h2>
        <p>Only the Almanac changes. Your own place stays the same.</p>

        <form role="search" onSubmit={submit}>
          <label htmlFor="almanac-place-search">Search for a place</label>
          <input ref={searchRef} id="almanac-place-search" type="search" autoComplete="off" value={query} onChange={change} />
          <SearchGlyph />
        </form>

        <p aria-live="polite">{status}</p>

        {results.length > 0 && (
          <ul>
            {results.map(place => (
              <li key={`${place.name} ${place.latitude} ${place.longitude}`}>
                <button type="button" onClick={() => choose(place)}>
                  <strong>{place.name}</strong>
                  <span>{[place.region, place.country].filter(Boolean).join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  )
}

export default PlacePicker
