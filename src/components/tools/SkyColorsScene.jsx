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
      </defs>
      <rect width="320" height="200" fill="url(#sky-colors-tile)" />
      <g fill="none" strokeWidth="7" opacity="0.55">
        <path d="M150 150 A110 110 0 0 1 370 150" stroke="var(--bow-red)" />
        <path d="M157 150 A103 103 0 0 1 363 150" stroke="var(--bow-yellow)" />
        <path d="M164 150 A96 96 0 0 1 356 150" stroke="var(--bow-green)" />
        <path d="M171 150 A89 89 0 0 1 349 150" stroke="var(--bow-blue)" />
      </g>
      <circle cx="96" cy="150" r="22" fill="var(--sun-pale)" />
      <path d="M40 64 a18 18 0 0 1 32 -10 a22 22 0 0 1 40 4 a14 14 0 0 1 20 14 h-96 a10 10 0 0 1 4 -8z" fill="var(--glow-pink)" />
      <path d="M30 60 a18 18 0 0 1 32 -10 a22 22 0 0 1 40 4 a14 14 0 0 1 16 10 h-92 a10 10 0 0 1 4 -4z" fill="var(--cloud-sunny)" />
      <path d="M0 150c46-24 98-30 150-18s104 6 170-16v84H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow-sunset)" />
    </svg>
  )
}

export default SkyColorsScene
