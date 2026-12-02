import { groups } from 'd3-array'
import { useRef } from 'react'
import { kpWord } from '../../sky/auroraWords.js'
import './Aurora.css'



// BLOCK

function StripBlock({ block, chosen, choose, advanced }) {
  const when = block.isNow ? 'Now' : `${block.night}, ${block.time}`
  const word = kpWord(block.kp)

  return (
    <button
      type="button"
      data-id={block.id}
      className={`aurora-strip-block${block.kp >= 5 ? ' storm' : ''}`}
      aria-pressed={block.id === chosen}
      tabIndex={block.id === chosen ? 0 : -1}
      aria-label={`${when}: ${word}${advanced ? `, Kp ${block.kp.toFixed(1)}` : ''}`}
      onClick={() => choose(block.id)}
    >
      <span className="aurora-strip-when">{block.time}</span>
      <span className="aurora-strip-bar"><i style={{ height: `${Math.max(8, block.kp / 9 * 100)}%` }} /></span>
      <span className="aurora-strip-word">{word}</span>
      {advanced && <span className="aurora-strip-number">Kp {block.kp.toFixed(1)}</span>}
    </button>
  )
}



// STRIP

function TimeStrip({ blocks, chosen, choose, advanced }) {
  const nights = groups(blocks.filter(block => !block.isNow), block => block.night)
  const strip = useRef(null)
  const shared = { chosen, choose, advanced }

  function keyDown(event) {
    const index = blocks.findIndex(block => block.id === chosen)
    const next = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : null
    if (next === null || !blocks[next]) return
    event.preventDefault()
    choose(blocks[next].id)
    strip.current.querySelector(`[data-id="${blocks[next].id}"]`)?.focus()
  }

  return (
    <div>
      <p className="aurora-strip-title">Pick a time</p>
      <div className="aurora-strip" ref={strip} onKeyDown={keyDown}>
        <div className="aurora-strip-group">
          <span className="aurora-strip-label">Live</span>
          <div><StripBlock block={blocks[0]} {...shared} /></div>
        </div>
        {nights.map(([night, items]) => (
          <div className="aurora-strip-group" key={night}>
            <span className="aurora-strip-label">{night}</span>
            <div>{items.map(block => <StripBlock key={block.id} block={block} {...shared} />)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TimeStrip
