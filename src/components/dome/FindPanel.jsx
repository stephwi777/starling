import { useEffect, useRef, useState } from 'react'
import DomePanel from './DomePanel.jsx'
import SkyIcon from '../sky-icons/SkyIcon.jsx'
import Chevron from '../ui/Chevron.jsx'
import SearchGlyph from '../ui/SearchGlyph.jsx'
import './DomeLists.css'
import { SUN_ICON } from '../../sky/dome/facts.js'



// GROUPS

const GROUPS = [
  { name: 'Planets and the Moon', has: item => item.kind === 'body' && item.name !== 'Sun' },
  { name: 'Bright stars', has: item => item.kind === 'star' },
  { name: 'Constellations', has: item => item.kind === 'shape' },
  { name: 'Deep sky', has: item => item.kind === 'deep' },
]

export function iconOf(item) {
  if (item.object?.kind === 'sun') return SUN_ICON
  if (item.kind === 'shape') return { ...item.object, kind: 'shape' }
  if (item.kind === 'star') return { kind: 'star', tint: item.object?.tint, mag: item.mag }

  return item.object
}



// ENTRIES

function EntryList({ entries, onPick }) {
  return (
    <ul className="dome-list">
      {entries.map(entry => (
        <li key={entry.item.id ?? entry.name}>
          <button type="button" onClick={() => onPick(entry.item)}>
            <span className="dome-well"><SkyIcon object={iconOf(entry.item)} /></span>
            <span>{entry.name}<small>{entry.line}</small></span>
          </button>
        </li>
      ))}
    </ul>
  )
}



// RESULTS

export function SearchResults({ found, onPick }) {
  return found.length ? <EntryList entries={found} onPick={onPick} /> : <p className="dome-hint" role="status">Nothing found</p>
}



// PANEL

function FindPanel({ open, entries, recents, favorites, search, onPick, onClose }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState(null)
  const input = useRef(null)
  const chosen = GROUPS.find(one => one.name === group)

  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])

  return (
    <DomePanel open={open} side="top" title="Find" subtitle="Planets, stars, shapes and more" onClose={onClose}>
      <label className="dome-search">
        <SearchGlyph />
        <input type="search" placeholder="Try Saturn, Orion or M31" aria-label="Search the sky" ref={input} autoFocus value={query} onChange={event => setQuery(event.target.value)} />
      </label>

      {query.trim() ? (
        <SearchResults found={search(query, entries)} onPick={onPick} />
      ) : chosen ? (
        <>
          <button className="dome-soft dome-back" type="button" onClick={() => setGroup(null)}><Chevron left />Back</button>
          <p className="dome-list-title">{chosen.name}</p>
          <EntryList entries={entries.filter(entry => chosen.has(entry.item))} onPick={onPick} />
        </>
      ) : (
        <>
          {favorites.length > 0 && (
            <>
              <p className="dome-list-title">Saved</p>
              <EntryList entries={favorites} onPick={onPick} />
            </>
          )}
          {recents.length > 0 && (
            <>
              <p className="dome-list-title">Recent</p>
              <EntryList entries={recents} onPick={onPick} />
            </>
          )}
          <p className="dome-list-title">Browse</p>
          <ul className="dome-list">
            {GROUPS.map(one => (
              <li key={one.name}>
                <button type="button" onClick={() => setGroup(one.name)}>{one.name}<Chevron className="dome-more" /></button>
              </li>
            ))}
          </ul>
        </>
      )}
    </DomePanel>
  )
}

export default FindPanel
