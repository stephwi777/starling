import { useLayoutEffect, useRef } from 'react'
import SwitchTrack from '../ui/SwitchTrack.jsx'



// PHOTO DRAWING

function PhotoDrawing({ photoUrl, wcs, contents, kept, alt, lines, picked, onLines, onPick, onWidth, onPhoto }) {
  const stage = useRef(null)
  const spot = [...contents.planets, ...contents.stars, ...contents.deep].find((item) => item.id === picked)?.point

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => onWidth(entry.contentRect.width))
    observer.observe(stage.current)

    return () => observer.disconnect()
  }, [onWidth])

  return (
    <div ref={stage} className={`ph-stage${lines ? '' : ' bare'}${picked ? ' picked' : ''}`} style={{ '--ratio': wcs.width / wcs.height }}>
      <img src={photoUrl} alt={alt} onLoad={(event) => onPhoto(event.currentTarget)} />
      <svg viewBox={`0 0 ${wcs.width} ${wcs.height}`} preserveAspectRatio="none" aria-hidden="true">
        {contents.shapes.map((shape) => shape.paths.map((path, index) => (
          <path key={`${shape.id}-${index}`} d={path} vectorEffect="non-scaling-stroke" className={picked === shape.id ? 'on' : undefined} />
        )))}
      </svg>
      {contents.labels.filter((label) => kept.has(label.id)).map((label) => (
        <button
          key={label.id}
          type="button"
          tabIndex="-1"
          aria-hidden="true"
          className={`ph-label ${label.kind}${picked === label.id ? ' on' : ''}`}
          style={{ left: `${kept.get(label.id).left}%`, top: `${kept.get(label.id).top}%` }}
          onClick={() => onPick(label.id)}
        >
          {label.text}
        </button>
      ))}
      {spot && <span className="ph-ring" style={{ left: `${(spot.x / wcs.width) * 100}%`, top: `${(spot.y / wcs.height) * 100}%` }} />}
      <button type="button" className="ph-switch" role="switch" aria-checked={lines} onClick={() => onLines(!lines)}>
        Lines <SwitchTrack />
      </button>
    </div>
  )
}

export default PhotoDrawing
