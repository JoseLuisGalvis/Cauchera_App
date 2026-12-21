export function BrandLogo({ height = 32 }) {
  return (
    <span
      className="d-inline-flex align-items-center gap-2"
      style={{ color: 'var(--brand-primary)' }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        width={height}
        height={height}
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="14"
          fill="#1E293B"
          stroke="#F2B705"
          strokeWidth="3"
        />
        <circle cx="16" cy="16" r="5" fill="#F2B705" />
      </svg>
      <span className="fw-bold fs-5" style={{ letterSpacing: '-0.4px' }}>
        Mi Caucho
      </span>
    </span>
  );
}
