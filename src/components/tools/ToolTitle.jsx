import BackArrow from './BackArrow.jsx'
import './ToolTitle.css'



// TOOL TITLE

function ToolTitle({ children }) {
  return (
    <div className="tool-title">
      <BackArrow />
      <h1>{children}</h1>
    </div>
  )
}

export default ToolTitle
