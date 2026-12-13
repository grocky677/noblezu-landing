/** Jet monogram used in the dock and the intro. */
export function BrandLogo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="fx-logo">
      <rect className="fx-logo-c" x="1.2" y="1.2" width="25.6" height="25.6" rx="8" fill="#16181d" stroke="var(--brand)" strokeWidth="1.4" />
      <text
        className="fx-logo-a"
        x="14"
        y="19.2"
        textAnchor="middle"
        fill="#f4f5f7"
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
        fontSize="15"
        fontWeight="800"
      >
        J
      </text>
    </svg>
  )
}
