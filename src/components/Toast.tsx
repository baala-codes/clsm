import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import { cn } from '../lib/utils'

type ToastKind = 'success' | 'error'
type ToastItem = { id: number; message: string; kind: ToastKind }

type Notify = (message: string, kind?: ToastKind) => void

const ToastContext = createContext<Notify | null>(null)

let nextId = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef<number[]>([])

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  const notify = useCallback<Notify>((message, kind = 'success') => {
    const id = ++nextId
    setItems((prev) => [...prev.slice(-2), { id, message, kind }])
    const timer = window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 3800)
    timers.current.push(timer)
  }, [])

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="animate-toast pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-3 text-[13.5px] text-ink shadow-lift"
          >
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full',
                item.kind === 'success' ? 'bg-accent-soft text-accent-ink' : 'bg-danger-soft text-danger',
              )}
            >
              {item.kind === 'success' ? <Check size={14} strokeWidth={2.5} /> : <AlertCircle size={14} />}
            </span>
            <span className="min-w-0 flex-1 leading-snug">{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): Notify {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
