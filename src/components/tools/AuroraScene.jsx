// AURORA SCENE

function AuroraScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <circle cx="34" cy="28" r="1.6" fill="var(--frost)" />
      <circle cx="292" cy="24" r="1.8" fill="var(--frost)" />
      <circle cx="250" cy="52" r="1.2" fill="var(--frost)" />
      <path d="M-10 92 C40 60 90 104 140 76 C190 48 240 96 330 62 L330 22 C250 52 200 12 140 38 C90 60 40 24 -10 52 Z" fill="var(--lilac)" opacity="0.45" />
      <path d="M-10 118 C50 84 100 126 160 96 C220 66 260 112 330 84 L330 40 C260 70 220 28 160 54 C100 82 50 44 -10 72 Z" fill="var(--teal)" opacity="0.6" />
      <path d="M-10 118 C50 84 100 126 160 96 C220 66 260 112 330 84" fill="none" stroke="var(--star-teal)" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 150c46-24 98-30 150-18s104 6 170-16v84H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow)" />
    </svg>
  )
}

export default AuroraScene
