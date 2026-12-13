import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/utils'

type DropdownProps = {
  trigger: ReactNode
  children: ReactNode
  align?: 'left' | 'right'
  label: string
  className?: string
  triggerClassName?: string
  panelClassName?: string
}

export function Dropdown({
  trigger,
  children,
  align = 'right',
  label,
  className,
  triggerClassName = 'icon-btn',
  panelClassName,
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('touchstart', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('touchstart', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrapper} className={cn('relative', className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className={cn(
            'animate-rise absolute top-full z-50 mt-2 min-w-[196px] rounded-xl border border-line bg-surface p-1.5 shadow-lift',
            align === 'right' ? 'right-0' : 'left-0',
            panelClassName,
          )}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  )
}
