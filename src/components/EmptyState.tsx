import type { ReactNode } from 'react'
import { Quote as QuoteIcon } from 'lucide-react'

type EmptyStateProps = {
  title: string
  description: string
  children?: ReactNode
}

export function EmptyState({ title, description, children }: EmptyStateProps) {
  return (
    <div className="animate-rise flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-16 text-center sm:py-20">
      <span className="flex size-12 items-center justify-center rounded-full border border-line bg-surface text-accent shadow-soft">
        <QuoteIcon size={19} />
      </span>
      <h2 className="mt-5 font-serif text-2xl text-ink sm:text-[1.7rem]">{title}</h2>
      <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-muted">{description}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  )
}
