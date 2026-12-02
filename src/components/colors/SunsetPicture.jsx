import { Pine, SunsetHills } from './Hills.jsx'
import SunnyCloud from './SunnyCloud.jsx'



// SUNSET PICTURE

function SunsetPicture() {
  return (
    <svg className="scene" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="240" fill="url(#colors-sky-sunset)" />
      <circle className="glow" cx="272" cy="188" r="78" fill="url(#colors-glow-sun)" />
      <circle cx="272" cy="188" r="19" fill="var(--sun-pale)" />

      <g className="drift">
        <SunnyCloud shape="wide" x={34} y={30} w={138} sun="right" light="--glow-pink" />
        <SunnyCloud shape="small" x={292} y={24} w={88} sun="left" light="--glow-gold" />
      </g>

      <g className="drift slow">
        <SunnyCloud shape="long" x={176} y={78} w={150} sun="right" light="--glow-coral" />
        <SunnyCloud shape="hump" x={66} y={104} w={104} sun="right" light="--glow-rose" />
      </g>

      <SunsetHills />

      <g fill="var(--ink)" color="var(--ink)">
        <Pine x={40} y={178} width={26} height={38} />
        <Pine x={64} y={194} width={16} height={19} small />
        <Pine x={330} y={190} width={18} height={21} small />
        <Pine x={346} y={176} width={24} height={35} />
      </g>
    </svg>
  )
}

export default SunsetPicture
