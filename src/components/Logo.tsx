import { cn } from '../lib/utils'

export function Logo({ className, markOnly = false }: { className?: string; markOnly?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 64 64"
        className="size-[22px] shrink-0 text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M18 47V31a14 14 0 0 1 28 0v16" />
        <path d="M25 47V32a7 7 0 0 1 14 0v15" className="text-accent" stroke="currentColor" />
        <path d="M14 47h36" />
      </svg>
      {!markOnly && (
        <span className="text-[12.5px] font-medium leading-none tracking-[0.26em] text-ink">COLOSSEUM</span>
      )}
    </span>
  )
}
