import DomePanel from './DomePanel.jsx'



// ICONS

const ICONS = {
  lines: <><path d="M5 18 L11 7 L19 11 L15 19" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="5" cy="18" r="2.4" fill="var(--frost)" /><circle cx="11" cy="7" r="2.8" fill="var(--frost)" /><circle cx="19" cy="11" r="2.2" fill="var(--frost)" /><circle cx="15" cy="19" r="2" fill="var(--frost)" /></>,
  names: <><rect x="3" y="7" width="18" height="10" rx="5" fill="var(--teal)" /><path d="M7 12 H17" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" /></>,
  borders: <path d="M4 5 L13 3 L20 9 L18 18 L9 21 L3 14 Z" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinejoin="round" strokeDasharray="3 3" />,
  planets: <><circle cx="12" cy="12" r="5" fill="var(--meteor-gold)" /><ellipse cx="12" cy="12" rx="10" ry="3" fill="none" stroke="var(--bronze)" strokeWidth="1.8" transform="rotate(-15 12 12)" /></>,
  deep: <><ellipse cx="12" cy="12" rx="9" ry="4" fill="none" stroke="var(--lilac)" strokeWidth="2.2" transform="rotate(-25 12 12)" /><circle cx="12" cy="12" r="2.6" fill="var(--snow)" /></>,
  milkyWay: <path d="M2 17 Q8 9 13 11 Q18 13 22 6 L22 11 Q17 18 12 16 Q7 14 2 21 Z" fill="var(--lilac)" />,
  grid: <><circle cx="12" cy="12" r="9" fill="none" stroke="var(--bronze)" strokeWidth="2" /><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="var(--bronze)" strokeWidth="2" /><path d="M3 12 H21" stroke="var(--bronze)" strokeWidth="2" /></>,
  ground: <><path d="M2 16 Q7 11 12 14 Q17 10 22 14 V21 H2 Z" fill="var(--snow)" /><path d="M8 5 L11 11 H5 Z M8 8 L12 15 H4 Z" fill="var(--ink)" /></>,
  labels: <><circle cx="6" cy="15" r="2.6" fill="var(--frost)" /><path d="M11 11 H21 M11 15 H18" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" /></>,
  gear: <><circle cx="12" cy="12" r="8.5" fill="none" stroke="var(--snow)" strokeWidth="2.4" /><circle cx="10" cy="11" r="1.6" fill="var(--frost)" /><circle cx="14.5" cy="14" r="1.1" fill="var(--frost)" /><circle cx="13" cy="8.5" r="0.9" fill="var(--frost)" /></>,
  red: <><rect x="2" y="7" width="20" height="10" rx="5" fill="var(--zenith)" /><circle cx="16" cy="12" r="3.4" fill="var(--moon)" /></>,
}

export function LayerIcon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>
}



// TILES

const LAYER_TILES = [
  ['lines', 'Lines'],
  ['names', 'Names'],
  ['borders', 'Borders'],
  ['planets', 'Planets'],
  ['deep', 'Deep sky'],
  ['milkyWay', 'Milky Way'],
  ['grid', 'Grid'],
  ['ground', 'Ground'],
  ['labels', 'Labels'],
]

function Tile({ icon, label, pressed, onClick }) {
  return (
    <button className="dome-tile" type="button" aria-pressed={Boolean(pressed)} onClick={onClick}>
      <span className="dome-well"><LayerIcon name={icon} /></span>
      {label}
    </button>
  )
}



// SHEET

function LayersSheet({ layers, onLayers, gearOn, onGear, light, onLight, onClose }) {
  return (
    <DomePanel open title="Layers" subtitle="Choose what the dome shows" onClose={onClose}>
      <div className="dome-tiles">
        {LAYER_TILES.map(([key, label]) => (
          <Tile key={key} icon={key} label={label} pressed={Boolean(layers[key])} onClick={() => onLayers({ ...layers, [key]: !layers[key] })} />
        ))}
        <Tile icon="gear" label="My gear" pressed={Boolean(gearOn)} onClick={onGear} />
        <Tile icon="red" label="Red light" pressed={light === 'red'} onClick={() => onLight(light === 'red' ? 'normal' : 'red')} />
      </div>
    </DomePanel>
  )
}

export default LayersSheet
