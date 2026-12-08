import { FINDER_TARGETS } from '../../sky/print/finder.js'
import DateInput from '../ui/DateInput.jsx'
import { SKY_HOURS } from '../../sky/print/share.js'



// CHOICES

function Radio({ name, value, current, onChange, hint, children }) {
  return (
    <label className="print-choice">
      <input type="radio" name={name} value={value} checked={current === value} onChange={() => onChange(value)} />
      <span>{children}{hint && <small>{hint}</small>}</span>
    </label>
  )
}

function Check({ checked, onChange, hint, children }) {
  return (
    <label className="print-choice">
      <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span>{children}{hint && <small>{hint}</small>}</span>
    </label>
  )
}

function hourWords(hour) {
  if (hour === 0) return 'Midnight'

  return hour < 12 ? `${hour} am` : `${hour - 12} pm`
}



// SETTINGS

function PrintSettings({ chart, options, set, place, isSample, openPicker, advanced, targetMissing }) {
  const nearEquator = Math.abs(place.latitude) < 20

  return (
    <section className="card print-settings" aria-labelledby="print-settings-title">
      <h2 id="print-settings-title">Settings</h2>

      <div className="print-place">
        <span className="print-label">Made for</span>
        <span><b>{place.name}</b>{isSample && ' (sample)'} · {Math.abs(place.latitude).toFixed(1)}°{place.latitude >= 0 ? 'N' : 'S'}</span>
        <button type="button" className="print-link" aria-label="Change location" onClick={openPicker}>Change</button>
      </div>

      <fieldset className="print-setting">
        <legend className="print-label">Paper</legend>
        <div className="print-pair">
          <Radio name="paper" value="letter" current={options.paper} onChange={paper => set({ paper })}>Letter</Radio>
          <Radio name="paper" value="a4" current={options.paper} onChange={paper => set({ paper })}>A4</Radio>
        </div>
      </fieldset>

      {chart === 'wheel' && (
        <fieldset className="print-setting">
          <legend className="print-label">On the disk</legend>
          <Radio name="disk" value="constellations" current={options.disk} onChange={disk => set({ disk })} hint="Star patterns with their names">Constellations</Radio>
          <Radio name="disk" value="treasures" current={options.disk} onChange={disk => set({ disk })} hint="Adds clusters and galaxies to find">Binocular treasures</Radio>
          <Radio name="disk" value="blank" current={options.disk} onChange={disk => set({ disk })} hint="Stars only: draw your own patterns">Blank</Radio>
          {nearEquator && <p className="print-note">Near the equator, one wheel can’t show the whole sky well, so the {place.latitude < 0 ? 'northern' : 'southern'} edge gets stretched. For that part of the sky, try Tonight’s sky or a finder chart.</p>}
        </fieldset>
      )}

      {chart === 'finder' && (
        <>
          <div className="print-setting">
            <label className="print-label" htmlFor="print-object">Object</label>
            <input id="print-object" className="print-search" type="search" list="print-objects" value={options.object} onChange={event => set({ object: event.target.value })} aria-describedby={targetMissing ? 'print-object-help' : undefined} />
            <datalist id="print-objects">
              {FINDER_TARGETS.map(target => <option key={`${target.type}-${target.id}`} value={target.label} />)}
            </datalist>
            {targetMissing && <p id="print-object-help" className="print-note">We couldn’t find that one. Try a name like “Orion Nebula”, a number like “M42”, or a star like “Vega”.</p>}
          </div>

          <fieldset className="print-setting">
            <legend className="print-label">Circles for</legend>
            <div className="print-pair">
              <Radio name="gear" value="eyes" current={options.gear} onChange={gear => set({ gear })}>Just your eyes</Radio>
              <Radio name="gear" value="binoculars" current={options.gear} onChange={gear => set({ gear })}>Binoculars</Radio>
              <Radio name="gear" value="finder" current={options.gear} onChange={gear => set({ gear })}>Finder scope</Radio>
              <Radio name="gear" value="telrad" current={options.gear} onChange={gear => set({ gear })}>Telrad</Radio>
            </div>
          </fieldset>

          {advanced && <Check checked={options.mirror} onChange={mirror => set({ mirror })} hint="For telescopes with a star diagonal">Mirror image</Check>}
        </>
      )}

      {chart === 'sky' && (
        <div className="print-setting print-when">
          <label>
            <span className="print-label">Night of</span>
            <DateInput className="print-search" value={options.skyDate} onChange={event => event.target.value && set({ skyDate: event.target.value })} />
          </label>
          <label>
            <span className="print-label">Time</span>
            <select className="print-search" value={options.skyHour} onChange={event => set({ skyHour: Number(event.target.value) })}>
              {SKY_HOURS.map(hour => <option key={hour} value={hour}>{hourWords(hour)}</option>)}
            </select>
          </label>
        </div>
      )}

      <Check checked={options.large} onChange={large => set({ large })} hint="Bigger labels, fewer faint stars">Large print</Check>
    </section>
  )
}

export default PrintSettings
