import { Link } from 'react-router'



// TOOL TILE

function ToolTile({ tool }) {
  const { title, line, to, ready, Scene, PhoneScene } = tool

  return (
    <li className="tool">
      <div className="tool-text">
        <h3>{ready ? <Link to={to} state={{ from: 'tools' }}>{title}</Link> : title}</h3>
        <p>{line}</p>
      </div>

      <div className="tool-art">
        {!ready && <span>Coming soon</span>}
        {ready && !PhoneScene && Scene && <Scene />}
        {ready && PhoneScene && <div className="tool-art-computer"><Scene /></div>}
        {ready && PhoneScene && <div className="tool-art-phone"><PhoneScene /></div>}
      </div>
    </li>
  )
}

export default ToolTile
