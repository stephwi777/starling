// HILLS

export function SunsetHills() {
  return (
    <svg x="0" y="166" width="400" height="74" viewBox="0 0 1440 280" preserveAspectRatio="none">
      <path d="M0 120 C 160 70, 300 90, 430 110 S 700 60, 860 96 S 1180 70, 1440 104 L 1440 280 L 0 280 Z" fill="var(--far-hills)" />
      <path d="M0 178 C 220 140, 420 150, 640 172 S 1040 140, 1440 160 L 1440 280 L 0 280 Z" fill="var(--snow-shade)" />
      <path d="M0 214 C 260 190, 560 196, 820 210 S 1240 196, 1440 204 L 1440 280 L 0 280 Z" fill="var(--snow-sunset)" />
    </svg>
  )
}

export function BandHills({ y, height, far, snow }) {
  return (
    <svg x="0" y={y} width="300" height={height} viewBox="0 0 1440 130" preserveAspectRatio="none">
      <path d="M0 52 C 200 20, 420 40, 640 46 S 1100 22, 1440 44 L 1440 130 L 0 130 Z" fill={far} />
      <path d="M0 92 C 300 70, 700 80, 1000 88 S 1300 76, 1440 82 L 1440 130 L 0 130 Z" fill={snow} />
    </svg>
  )
}

export function Pine({ x, y, width, height, small }) {
  return <use href={small ? '#colors-pine-small' : '#colors-pine'} x={x} y={y} width={width} height={height} />
}
