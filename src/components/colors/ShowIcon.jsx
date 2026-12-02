import { SunriseIcon, SunsetIcon } from '../ui/icons.jsx'



// SETTINGS

const MINI = ['--bow-mini-1', '--bow-mini-2', '--bow-mini-3', '--bow-mini-4']
const WIDTH = 2.4
const CRESCENT = 'M0 -10 A10 10 0 1 0 8 6 A8 8 0 1 1 0 -10 Z'



// SMALL RAINBOW

function MiniBow({ pale }) {
  return (
    <g fill="none" strokeWidth={WIDTH + 0.4} opacity={pale ? 0.72 : 1}>
      {MINI.map((name, i) => {
        const radius = 12 - WIDTH / 2 - i * WIDTH

        return <path key={name} d={`M${-radius} 5 A${radius} ${radius} 0 0 1 ${radius} 5`} style={{ stroke: pale ? `color-mix(in srgb, var(${name}) 70%, var(--frost))` : `var(${name})` }} />
      })}
    </g>
  )
}



// SUN DOG

function Dog() {
  return (
    <g>
      <ellipse cx="-8.1" cy="0" rx="1.5" ry="3.3" fill="var(--bow-red)" />
      <ellipse cx="-8.9" cy="0" rx="1.5" ry="3.1" fill="var(--beak)" />
      <ellipse cx="-9.8" cy="0" rx="1.4" ry="2.8" fill="var(--dog-white)" />
      <path d="M-10.6 -0.9 L-13 0 L-10.6 0.9 Z" fill="var(--dog-white)" opacity="0.7" />
    </g>
  )
}



// ICON

function ShowIcon({ kind }) {
  if (kind === 'sunrise') return <SunriseIcon />
  if (kind === 'sunset') return <SunsetIcon />

  return (
    <svg viewBox="-13 -13 26 26" aria-hidden="true">
      {kind === 'rainbow' && <MiniBow />}

      {kind === 'moonbow' && (
        <>
          <MiniBow pale />
          <path d={CRESCENT} fill="var(--moon)" transform="translate(10 -11) scale(0.36)" />
        </>
      )}

      {kind === 'sundogs' && (
        <>
          <path d="M-13 0 H13" stroke="var(--frost)" strokeWidth="0.8" opacity="0.3" />
          <circle r="8.6" fill="none" stroke="var(--frost)" strokeWidth="1.3" opacity="0.4" />
          <circle r="7.7" fill="none" stroke="var(--bow-red)" strokeWidth="0.7" opacity="0.45" />
          <circle r="5.5" fill="url(#colors-glow-white)" />
          <circle r="2.9" fill="var(--sun-white)" />
          <Dog />
          <g transform="scale(-1 1)"><Dog /></g>
        </>
      )}

      {kind === 'moonhalo' && (
        <>
          <circle r="10.4" fill="none" stroke="var(--frost)" strokeWidth="3.4" opacity="0.16" />
          <circle r="9.2" fill="none" stroke="var(--frost)" strokeWidth="0.9" opacity="0.5" />
          <circle r="8.5" fill="none" stroke="var(--bow-red)" strokeWidth="0.6" opacity="0.4" />
          <circle r="7" fill="url(#colors-glow-moon)" />
          <circle r="4" fill="var(--moon)" />
        </>
      )}
    </svg>
  )
}

export default ShowIcon
