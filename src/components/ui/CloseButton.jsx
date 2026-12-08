import './ui.css'



// CLOSE BUTTON

function CloseButton({ ref, label = 'Close', className = '', onClick, ...more }) {
  return (
    <button ref={ref} type="button" className={['close-button', className].filter(Boolean).join(' ')} aria-label={label} onClick={onClick} {...more}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
    </button>
  )
}

export default CloseButton
