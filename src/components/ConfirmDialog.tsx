import { useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'
import { cn } from '../lib/utils'

type ConfirmDialogProps = {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  tone?: 'danger' | 'default'
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="animate-fade-in absolute inset-0 bg-canvas-deep/70 backdrop-blur-sm" onClick={onCancel} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="animate-rise relative w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-lift"
      >
        <div
          className={cn(
            'flex size-9 items-center justify-center rounded-full',
            tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent-ink',
          )}
        >
          <AlertTriangle size={17} />
        </div>
        <h2 id="confirm-title" className="mt-4 font-serif text-2xl leading-tight text-ink">
          {title}
        </h2>
        {description && <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{description}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={cn(
              'btn px-4 py-2 text-white',
              tone === 'danger' ? 'bg-danger hover:opacity-90' : 'bg-ink text-canvas hover:bg-ink/90',
            )}
            onClick={onConfirm}
            disabled={busy}
            autoFocus
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
