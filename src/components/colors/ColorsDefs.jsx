// SHARED PICTURE PIECES

function ColorsDefs() {
  return (
    <svg width="0" height="0" className="colors-defs" aria-hidden="true">
      <defs>
        <symbol id="colors-pine" viewBox="0 -2 60 88">
          <path d="M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        </symbol>

        <symbol id="colors-pine-small" viewBox="-11 -12 22 26">
          <path d="M0 -11 L8 4 L-8 4 Z M0 -4 L9 10 L-9 10 Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="-1.5" y="10" width="3" height="3.5" />
        </symbol>

        <symbol id="colors-person" viewBox="0 0 20 34">
          <circle cx="10" cy="7" r="6" />
          <path d="M2 34 V22 a8 8 0 0 1 16 0 V34z" />
        </symbol>

        <linearGradient id="colors-sky-sunset" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sunset-top)" />
          <stop offset="0.42" stopColor="var(--sunset-middle)" />
          <stop offset="0.72" stopColor="var(--sunset-low)" />
          <stop offset="1" stopColor="var(--sunset-horizon)" />
        </linearGradient>

        <linearGradient id="colors-sky-day" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--day-top)" />
          <stop offset="0.55" stopColor="var(--day-middle)" />
          <stop offset="1" stopColor="var(--day-low)" />
        </linearGradient>

        <linearGradient id="colors-sky-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--clear-top)" />
          <stop offset="0.55" stopColor="var(--clear-middle)" />
          <stop offset="1" stopColor="var(--clear-low)" />
        </linearGradient>

        <radialGradient id="colors-glow-sun">
          <stop offset="0" stopColor="var(--sun-pale)" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="var(--glow-coral)" stopOpacity="0.4" />
          <stop offset="1" stopColor="var(--glow-coral)" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="colors-glow-moon">
          <stop offset="0" stopColor="var(--moon)" stopOpacity="0.55" />
          <stop offset="0.4" stopColor="var(--moon)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--moon)" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="colors-glow-white">
          <stop offset="0" stopColor="var(--dog-white)" stopOpacity="0.8" />
          <stop offset="0.35" stopColor="var(--dog-white)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--dog-white)" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="colors-bow-ends">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.3" stopColor="#000" />
          <stop offset="0.47" stopColor="#fff" />
          <stop offset="0.6" stopColor="#fff" />
          <stop offset="0.8" stopColor="#000" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>

        <radialGradient id="colors-bow-inside">
          <stop offset="0.6" stopColor="var(--frost)" stopOpacity="0" />
          <stop offset="0.97" stopColor="var(--frost)" stopOpacity="0.07" />
          <stop offset="1" stopColor="var(--frost)" stopOpacity="0" />
        </radialGradient>

        <filter id="colors-bow-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="12" />
        </filter>

        <filter id="colors-bow-crisp" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="0.5" />
        </filter>
      </defs>
    </svg>
  )
}

export default ColorsDefs
