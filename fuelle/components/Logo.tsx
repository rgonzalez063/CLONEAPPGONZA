export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="5" width="4" height="22" rx="1.5" fill="currentColor" opacity=".9" />
      <rect x="27" y="5" width="4" height="22" rx="1.5" fill="currentColor" opacity=".9" />
      {[8, 12, 16, 20, 24].map((x, i) => <path key={x} d={i % 2 ? `M${x} 7 L${x - 2} 16 L${x} 25` : `M${x} 7 L${x + 2} 16 L${x} 25`} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />)}
    </svg>
  )
}
