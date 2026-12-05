import SunnyCloud from '../colors/SunnyCloud.jsx'



// SKY COLORS SCENE

function SkyColorsScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky-colors-tile" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sunset-top)" />
          <stop offset="0.42" stopColor="var(--sunset-middle)" />
          <stop offset="0.72" stopColor="var(--sunset-low)" />
          <stop offset="1" stopColor="var(--sunset-horizon)" />
        </linearGradient>

        <radialGradient id="sky-colors-tile-glow">
          <stop offset="0" stopColor="var(--sun-pale)" stopOpacity="0.8" />
          <stop offset="0.4" stopColor="var(--glow-coral)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--glow-coral)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="200" fill="url(#sky-colors-tile)" />
      <g className="sc-bow" fill="none" strokeWidth="7" opacity="0.55">
        <path d="M150 150 A110 110 0 0 1 370 150" stroke="var(--bow-red)" />
        <path d="M157 150 A103 103 0 0 1 363 150" stroke="var(--bow-yellow)" />
        <path d="M164 150 A96 96 0 0 1 356 150" stroke="var(--bow-green)" />
        <path d="M171 150 A89 89 0 0 1 349 150" stroke="var(--bow-blue)" />
      </g>
      <circle className="sc-glow" cx="96" cy="134" r="62" fill="url(#sky-colors-tile-glow)" />
      <circle cx="96" cy="134" r="20" fill="var(--sun-pale)" />
      <SunnyCloud shape="wide" x={-8} y={26} w={176} sun="right" light="--glow-pink" />
      <path d="M0 150c46-24 98-30 150-18s104 6 170-16v84H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow-sunset)" />
    </svg>
  )
}

export default SkyColorsScene
