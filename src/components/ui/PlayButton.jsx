import './ui.css'



// PLAY BUTTON

const PLAY = 'M9 6.8v10.4l8.2-5.2z'
const PAUSE = 'M9 6.5v11M15 6.5v11'

function PlayButton({ playing, word = true, className = '', onClick, ...more }) {
  return (
    <button type="button" className={['soft-button play-button', className].filter(Boolean).join(' ')} onClick={onClick} {...more}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={playing ? PAUSE : PLAY} fill={playing ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={playing ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {word && (playing ? 'Pause' : 'Play')}
    </button>
  )
}

export default PlayButton
