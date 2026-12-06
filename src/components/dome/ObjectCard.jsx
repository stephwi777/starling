import DomePanel from './DomePanel.jsx'
import SkyIcon from '../sky-icons/SkyIcon.jsx'



// CARD

function ObjectCard({ facts, saved, onSave, onCenter, onClose, moonAngle, centerLabel = 'Center it' }) {
  return (
    <DomePanel open title={facts.title} subtitle={facts.kind} onClose={onClose} icon={<span className="dome-well"><SkyIcon object={facts.icon} moonAngle={moonAngle} /></span>}>
      <p className="dome-about">{facts.hint}</p>
      <dl className="dome-facts">
        {facts.rows.map(row => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.lines.map(line => <span key={line}>{line}</span>)}</dd>
          </div>
        ))}
      </dl>
      <div className="dome-actions">
        <button className="dome-soft dome-yellow" type="button" onClick={onCenter}>{centerLabel}</button>
        <button className="dome-soft" type="button" aria-pressed={Boolean(saved)} onClick={onSave}>{saved ? '♥ Saved' : '♡ Save'}</button>
      </div>
      <p className="dome-hint dome-saved-note" role="status">{saved ? 'Find it again in Find, under Saved.' : ''}</p>
    </DomePanel>
  )
}

export default ObjectCard
