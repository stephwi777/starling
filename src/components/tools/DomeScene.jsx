// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'



// DOME SCENE

function DomeScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="30" cy="92" r="1.2" fill="var(--frost)" />
      <circle cx="96" cy="30" r="1.6" fill="var(--frost)" />
      <circle cx="212" cy="40" r="1.2" fill="var(--frost)" />
      <circle cx="290" cy="30" r="1.8" fill="var(--frost)" />
      <circle cx="262" cy="84" r="1.4" fill="var(--frost)" />
      <path d={TWINKLE} transform="translate(196 92)" fill="var(--star-warm)" />

      <path d="M34 46L52 34L72 50" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="34" cy="46" r="2" fill="var(--frost)" />
      <circle cx="52" cy="34" r="2.4" fill="var(--frost)" />
      <circle cx="72" cy="50" r="2" fill="var(--frost)" />

      <circle cx="128" cy="80" r="18" fill="none" stroke="var(--beak)" strokeWidth="3.6" />
      <circle cx="128" cy="80" r="6.5" fill="var(--jupiter)" />

      <path d="M0 148c46-20 98-24 150-14s104 6 170-14v80H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow)" />
      <path d={PINE} transform="translate(34 128) scale(0.48)" fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />

      <rect x="186" y="118" width="116" height="100" rx="18" fill="var(--high)" />
      <circle cx="208" cy="140" r="6" fill="var(--jupiter)" />
      <path d="M222 140H274" stroke="var(--frost)" strokeWidth="6" strokeLinecap="round" />
      <path d="M204 158H262M204 170H240" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export default DomeScene
