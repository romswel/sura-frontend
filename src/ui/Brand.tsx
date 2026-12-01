import { Link } from 'react-router'

// The Sura mark: a geometric S cut from two stacked slabs. Same path as public/sura-mark.svg.
export const MARK_PATH =
  'M45 16H27c-9 0-15 5-15 13h24c4 0 6 2 6 5H18v14h19c9 0 15-5 15-13H28c-4 0-6-2-6-5h23Z'

export function Mark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      className={`mark ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <path d={MARK_PATH} fill="currentColor" />
    </svg>
  )
}

export function Brand({ to = '/', compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link className="brand" to={to} aria-label="Sura home">
      <Mark size={26} />
      {!compact && <span className="brand-word">sura</span>}
    </Link>
  )
}
