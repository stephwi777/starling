import { useId } from 'react'
import { CLOUD_PATHS } from '../sky/cloudShapes.js'



// SUNNY-SIDE CLOUD

function SunnyCloud({ shape, x, y, w, sun, light }) {
  const clip = useId()
  const d = CLOUD_PATHS[shape]
  const away = sun === 'right' ? -1 : 1

  return (
    <svg x={x} y={y} width={w} height={w * 0.36} viewBox="0 0 200 72" overflow="visible">
      <clipPath id={clip}><path d={d} /></clipPath>
      <path d={d} fill={`var(${light})`} />
      <g clipPath={`url(#${clip})`}>
        <path d={d} fill="var(--cloud-sunny)" stroke="var(--cloud-sunny)" strokeWidth="20" strokeLinejoin="round" transform={`translate(${away * 22} -13)`} />
      </g>
    </svg>
  )
}

export default SunnyCloud
