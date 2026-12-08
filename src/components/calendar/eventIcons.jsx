import { COMET_HEAD, Earth, SunRays, cometTail } from '../ui/icons.jsx'
import { Spark } from '../sky-icons/parts.jsx'
import { PlanetIcon } from '../sky-icons/planets.jsx'



// SHAPES

const ROCK = 'M-4.6 -2.4 Q-3.6 -5.6 0.2 -5.2 Q4.6 -5.4 5.4 -1.4 Q6.2 2.6 3 4.6 Q-0.6 6.4 -3.8 4.4 Q-6.4 2.2 -4.6 -2.4 Z'



// FRAME

function Icon({ children }) {
  return <svg viewBox="-13 -13 26 26" aria-hidden="true">{children}</svg>
}



// MOON

export function EarthshineIcon() {
  return (
    <Icon>
      <circle r="11.6" fill="var(--star-blue)" opacity="0.14" />
      <circle r="10.2" fill="var(--star-blue)" opacity="0.16" />
      <circle r="9" fill="color-mix(in srgb, var(--star-blue) 34%, var(--moon-shadow))" />
      <circle cx="-2.4" cy="-2" r="1.6" fill="var(--moon-shadow)" opacity="0.5" />
      <circle cx="-3.4" cy="3.4" r="1.1" fill="var(--moon-shadow)" opacity="0.5" />
      <path d="M0 -9 A9 9 0 0 1 0 9 A5 9 0 0 0 0 -9 Z" fill="var(--moon)" />
    </Icon>
  )
}



// PLANETS

export function HighestIcon() {
  return (
    <Icon>
      <path d="M-12 9 Q0 5 12 9" fill="none" stroke="var(--mist)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M1 5.6 V-3" stroke="var(--frost)" strokeWidth="1.8" strokeDasharray="0.1 3" strokeLinecap="round" />
      <g transform="translate(1 -7.4) scale(0.42)"><PlanetIcon name="Mercury" /></g>
    </Icon>
  )
}



// COMETS

export function CometSunIcon() {
  const [x, y] = COMET_HEAD

  return (
    <Icon>
      <g transform="translate(-7.4 7.4) scale(0.5)">
        <SunRays inner={7.5} outer={10.5} />
        <circle r="5" fill="var(--beak)" />
      </g>
      <g transform="translate(3.6 -3.6) scale(0.78)">
        <path d={cometTail(4.4, 23, 4)} fill="var(--star-icy)" opacity="0.32" />
        <path d={cometTail(2.9, 19, 3)} fill="var(--star-icy)" opacity="0.6" />
        <path d={cometTail(1.3, 14, 2)} fill="var(--frost)" opacity="0.7" />
        <circle cx={x} cy={y} r="4.4" fill="var(--star-teal)" opacity="0.4" />
        <circle cx={x} cy={y} r="2.7" fill="var(--frost)" />
      </g>
    </Icon>
  )
}



// ASTEROIDS

export function AsteroidIcon() {
  return (
    <Icon>
      <path d={ROCK} fill="var(--mist)" transform="scale(1.55)" />
      <circle cx="-2.6" cy="-2" r="1.6" fill="var(--moon-shadow)" opacity="0.6" />
      <circle cx="3.4" cy="2.6" r="1.2" fill="var(--moon-shadow)" opacity="0.6" />
      <circle cx="1.6" cy="-4.6" r="0.9" fill="var(--moon-shadow)" opacity="0.6" />
    </Icon>
  )
}

export function FlybyIcon() {
  return (
    <Icon>
      <Earth x={-5} y={5} r={5.6} />
      <path d="M-11 -2 Q-2 -9 9 -9" fill="none" stroke="var(--mist)" strokeWidth="1" strokeDasharray="1.2 1.4" strokeLinecap="round" />
      <path d={ROCK} fill="var(--mist)" transform="translate(8 -8.4) scale(0.62)" />
    </Icon>
  )
}



// STARS

export function AlgolIcon() {
  return (
    <Icon>
      <Spark x={-4} y={-1} s={0.95} fill="var(--star-blue)" />
      <Spark x={6.6} y={5.6} s={0.42} fill="var(--star-blue)" />
      <path d="M3 -8 A3.4 3.4 0 1 1 10 -8" fill="none" stroke="var(--mist)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M10 -8 L11.4 -10 M10 -8 L8 -9" stroke="var(--mist)" strokeWidth="1.2" strokeLinecap="round" />
    </Icon>
  )
}
