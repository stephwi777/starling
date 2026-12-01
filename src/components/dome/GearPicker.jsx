import { useEffect, useId, useRef, useState } from 'react'
import DomePanel from './DomePanel.jsx'
import { LayerIcon } from './LayersSheet.jsx'
import { gearLine, telescope } from '../../sky/dome/gear.js'



// FORM

export function telescopeReady({ focal, eyepiece, apparent }) {
  return [focal, eyepiece, apparent].every(value => String(value).trim() !== '' && Number.isFinite(Number(value)) && Number(value) > 0)
}

function TelescopeForm({ onSave }) {
  const first = useRef(null)
  const hintId = useId()
  const [focal, setFocal] = useState('')
  const [eyepiece, setEyepiece] = useState('')
  const [apparent, setApparent] = useState('52')
  const numbers = [focal, eyepiece, apparent].map(Number)
  const ready = telescopeReady({ focal, eyepiece, apparent })

  useEffect(() => {
    first.current.focus()
  }, [])

  const submit = event => {
    event.preventDefault()
    if (!ready) return
    onSave(telescope({ focal: numbers[0], eyepiece: numbers[1], apparent: numbers[2] }))
  }

  return (
    <form className="dome-form" onSubmit={submit}>
      <label>
        Focal length (mm)
        <input ref={first} type="number" inputMode="decimal" min="0" step="any" value={focal} onChange={event => setFocal(event.target.value)} />
      </label>
      <label>
        Eyepiece (mm)
        <input type="number" inputMode="decimal" min="0" step="any" value={eyepiece} onChange={event => setEyepiece(event.target.value)} />
      </label>
      <label>
        Apparent field (°)
        <input type="number" inputMode="decimal" min="0" step="any" value={apparent} onChange={event => setApparent(event.target.value)} />
      </label>
      {!ready && <p id={hintId} className="dome-hint">Fill in all three with numbers above 0.</p>}
      <button className="dome-soft dome-yellow" type="submit" disabled={!ready} aria-describedby={ready ? undefined : hintId}>Save</button>
    </form>
  )
}



// PICKER

function GearPicker({ setups, chosenId, onChoose, onAddTelescope, onClose }) {
  const addButton = useRef(null)
  const wasAdding = useRef(false)
  const [adding, setAdding] = useState(false)
  const group = useRef(null)

  useEffect(() => {
    if (!adding && wasAdding.current) addButton.current?.focus()
    wasAdding.current = adding
  }, [adding])

  const ids = [null, ...setups.map(setup => setup.id)]

  const roam = event => {
    const steps = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
    const at = Math.max(0, ids.indexOf(chosenId ?? null))
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? ids.length - 1 : steps[event.key] ? (at + steps[event.key] + ids.length) % ids.length : null

    if (next === null) return

    event.preventDefault()
    onChoose(ids[next])
    group.current?.querySelectorAll('[role="radio"]')[next]?.focus()
  }

  return (
    <DomePanel open title="My gear" subtitle="A circle shows what your gear sees" onClose={onClose}>
      <ul className="dome-list" role="radiogroup" aria-label="Your gear" ref={group} onKeyDown={roam}>
        <li>
          <button type="button" role="radio" aria-checked={!chosenId} tabIndex={chosenId ? -1 : 0} onClick={() => onChoose(null)}>
            <span className="dome-well"><LayerIcon name="labels" /></span>
            <span>No circle<small>Just zoom in and out</small></span>
          </button>
        </li>
        {setups.map(setup => (
          <li key={setup.id}>
            <button type="button" role="radio" aria-checked={chosenId === setup.id} tabIndex={chosenId === setup.id ? 0 : -1} onClick={() => onChoose(setup.id)}>
              <span className="dome-well"><LayerIcon name="gear" /></span>
              <span>{setup.name}<small>{gearLine(setup)}</small></span>
            </button>
          </li>
        ))}
      </ul>
      {adding ? (
        <TelescopeForm onSave={setup => { onAddTelescope(setup); setAdding(false) }} />
      ) : (
        <button ref={addButton} className="dome-soft dome-add" type="button" onClick={() => setAdding(true)}>+ Add my telescope</button>
      )}
    </DomePanel>
  )
}

export default GearPicker
