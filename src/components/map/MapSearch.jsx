import { useEffect, useRef, useState } from 'react'
import SearchGlyph from '../ui/SearchGlyph.jsx'
import { isNewSearch, searchMap } from '../../map/mapSearch.js'
import { foundMessage, searchFailed } from '../../place/searchWords.js'



// SETTINGS

const WAIT = 300



// MAP SEARCH

function MapSearch({ places, home = null, onTown, onPlace, onStart }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const input = useRef(null)
  const controller = useRef(null)
  const searched = useRef('')
  const latest = useRef(null)

  async function run(text) {
    if (!isNewSearch(text, searched.current)) return

    searched.current = text
    controller.current?.abort()
    const current = new AbortController()
    controller.current = current

    try {
      const found = await searchMap(text, { signal: current.signal, places, home })
      if (current.signal.aborted) return
      setResults(found)
      setStatus(foundMessage(found.length, text))
    } catch (error) {
      if (error.name === 'AbortError') return
      searched.current = ''
      setResults([])
      setStatus(searchFailed)
    }
  }

  useEffect(() => {
    const text = query.trim()

    if (!isNewSearch(text, '')) return

    const timer = setTimeout(() => latest.current(text), WAIT)

    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    latest.current = run
  })

  useEffect(() => {
    const text = searched.current

    if (!text) return

    searched.current = ''
    run(text)
  }, [places])

  useEffect(() => () => controller.current?.abort(), [])

  function forget() {
    controller.current?.abort()
    searched.current = ''
  }

  function clear(message = '') {
    forget()
    setQuery('')
    setResults([])
    setStatus(message)
  }

  function change(event) {
    onStart?.()
    setQuery(event.target.value)

    if (event.target.value.trim().length < 2) {
      forget()
      setResults([])
      setStatus('')
    }
  }

  function submit(event) {
    event.preventDefault()
    run(query.trim())
  }

  function keyDown(event) {
    if (event.key !== 'Escape' || !query) return

    event.preventDefault()
    clear()
  }

  function choose(result) {
    clear(`Showing ${result.name}`)
    input.current.focus()

    if (result.kind === 'town') onTown(result)
    else onPlace(result)
  }

  return (
    <form className="map-search" role="search" onSubmit={submit}>
      <label>
        <SearchGlyph size={20} />
        <input ref={input} onFocus={onStart} type="search" aria-label="Search for a place" placeholder="Search for a place" autoComplete="off" value={query} onChange={change} onKeyDown={keyDown} />

        {query && (
          <button type="button" aria-label="Clear search" onClick={() => { clear(); input.current.focus() }}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        )}
      </label>

      <p aria-live="polite">{status}</p>

      {results.length > 0 && (
        <ul>
          {results.map(result => (
            <li key={result.id}>
              <button type="button" onClick={() => choose(result)}>
                <strong>{result.name}</strong>
                <span>{result.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}

export default MapSearch
