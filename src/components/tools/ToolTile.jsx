import { useState } from 'react'
import { Link } from 'react-router'



// TOOL TILE

function ToolTile({ tool }) {
  const { title, line, to, ready, Scene } = tool
  const [hovering, setHovering] = useState(false)

  return (
    <li
      className="tool"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
    >
      <div className="tool-text">
        <h3>{ready ? <Link to={to}>{title}</Link> : title}</h3>
        <p>{line}</p>
      </div>

      <div className="tool-art">
        {ready ? Scene && <Scene hovering={hovering} /> : <span>Coming soon</span>}
      </div>
    </li>
  )
}

export default ToolTile
