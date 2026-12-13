import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Quote, QuoteInput } from '../lib/types'
import { parseTags } from '../lib/utils'
import { ConfirmDialog } from './ConfirmDialog'
import { useToast } from './Toast'

const DRAFT_KEY = 'colosseum-draft'

type Draft = { content: string; author: string; source: string; tags: string }

const EMPTY: Draft = { content: '', author: '', source: '', tags: '' }

type QuoteEditorProps = {
  open: boolean
  quote: Quote | null
  onClose: () => void
  onSave: (input: QuoteInput) => Promise<void>
}

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Draft>
    return {
      content: typeof parsed.content === 'string' ? parsed.content : '',
      author: typeof parsed.author === 'string' ? parsed.author : '',
      source: typeof parsed.source === 'string' ? parsed.source : '',
      tags: typeof parsed.tags === 'string' ? parsed.tags : '',
    }
  } catch {
    return null
  }
}

export function QuoteEditor({ open, quote, onClose, onSave }: QuoteEditorProps) {
  const notify = useToast()
  const [content, setContent] = useState('')
  const [author, setAuthor] = useState('')
  const [source, setSource] = useState('')
  const [tags, setTags] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [draftRestored, setDraftRestored] = useState(false)
  const textarea = useRef<HTMLTextAreaElement>(null)

  const quoteId = quote?.id

  // Hydrate the form each time the editor opens (not on every refreshed row).
  useEffect(() => {
    if (!open) return
    setSaving(false)
    setConfirmDiscard(false)

    if (quote) {
      setContent(quote.content)
      setAuthor(quote.author ?? '')
      setSource(quote.source ?? '')
      setTags((quote.tags ?? []).join(', '))
      setDraftRestored(false)
    } else {
      const draft = readDraft()
      const hasDraft = Boolean(
        draft && (draft.content.trim() || draft.author.trim() || draft.source.trim() || draft.tags.trim()),
      )
      const next = hasDraft && draft ? draft : EMPTY
      setContent(next.content)
      setAuthor(next.author)
      setSource(next.source)
      setTags(next.tags)
      setDraftRestored(hasDraft)
    }

    const timer = window.setTimeout(() => textarea.current?.focus(), 90)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, quoteId])

  const initial: Draft = quote
    ? { content: quote.content, author: quote.author ?? '', source: quote.source ?? '', tags: (quote.tags ?? []).join(', ') }
    : EMPTY

  const dirty =
    content !== initial.content || author !== initial.author || source !== initial.source || tags !== initial.tags

  // Keep new quotes as a local draft so a refresh cannot lose them.
  useEffect(() => {
    if (!open || quote) return
    const draft = { content, author, source, tags }
    const empty = !content.trim() && !author.trim() && !source.trim() && !tags.trim()
    try {
      if (empty) localStorage.removeItem(DRAFT_KEY)
      else localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {
      // Storage can be unavailable; the editor still works.
    }
  }, [open, quote, content, author, source, tags])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  const requestClose = useCallback(() => {
    if (dirty) setConfirmDiscard(true)
    else onClose()
  }, [dirty, onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !confirmDiscard) requestClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, confirmDiscard, requestClose])

  useEffect(() => {
    if (!open || !dirty) return
    const onUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [open, dirty])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!content.trim() || saving) return

    setSaving(true)
    try {
      await onSave({
        content,
        author: author.trim() || null,
        source: source.trim() || null,
        tags: parseTags(tags),
        is_favorite: quote?.is_favorite ?? false,
      })
      try {
        localStorage.removeItem(DRAFT_KEY)
      } catch {
        // Ignore storage failures.
      }
      onClose()
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not save this quote.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const parsedTags = parseTags(tags)
  const canSave = Boolean(content.trim()) && !saving

  return (
    <>
      <div className="fixed inset-0 z-50 flex sm:items-center sm:justify-center sm:p-6">
        <div
          className="animate-fade-in absolute inset-0 bg-canvas-deep/75 backdrop-blur-sm"
          onClick={requestClose}
          aria-hidden="true"
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={quote ? 'Edit quote' : 'New quote'}
          className="animate-rise relative flex h-[100dvh] w-full flex-col bg-surface sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-2xl sm:border sm:border-line sm:shadow-lift"
        >
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
                {quote ? 'Edit entry' : 'New entry'}
              </p>
              <h2 className="mt-1 font-serif text-[1.45rem] leading-none text-ink">
                {quote ? 'Refine the words.' : 'Keep the words.'}
              </h2>
            </div>
            <button type="button" className="icon-btn -mr-1.5" onClick={requestClose} aria-label="Close editor">
              <X size={18} />
            </button>
          </header>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              <textarea
                ref={textarea}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Write the words worth keeping…"
                aria-label="Quote content"
                required
                spellCheck={false}
                className="editor-textarea quote-text w-full border-0 bg-transparent p-0 text-ink placeholder:text-muted/55 focus:outline-none"
              />

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">Author</span>
                  <input
                    value={author}
                    onChange={(event) => setAuthor(event.target.value)}
                    placeholder="Optional"
                    aria-label="Author"
                    autoComplete="off"
                    className="field mt-1.5"
                  />
                </label>
                <label className="block">
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">Source</span>
                  <input
                    value={source}
                    onChange={(event) => setSource(event.target.value)}
                    placeholder="Book, film, conversation…"
                    aria-label="Source"
                    autoComplete="off"
                    className="field mt-1.5"
                  />
                </label>
              </div>

              <label className="mt-4 block">
                <span className="flex items-baseline justify-between">
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted">Tags</span>
                  <span className="text-[10.5px] text-muted/70">Separate with commas</span>
                </span>
                <input
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="tamil, film, philosophy"
                  aria-label="Tags"
                  autoComplete="off"
                  className="field mt-1.5"
                />
              </label>

              {parsedTags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {parsedTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] text-ink-soft"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-7 sm:pb-3.5">
              <p className="max-w-[45%] text-[10.5px] leading-snug text-muted sm:max-w-none">
                {draftRestored
                  ? 'Draft restored from this device'
                  : quote
                    ? 'Changes are kept until you save'
                    : 'Draft stays on this device'}
              </p>
              <div className="ml-auto flex items-center gap-2">
                <button type="button" className="btn-ghost" onClick={requestClose}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={!canSave}>
                  {saving ? 'Saving…' : quote ? 'Save changes' : 'Save quote'}
                </button>
              </div>
            </footer>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard these words?"
        description={
          quote
            ? 'Your edits to this quote have not been saved.'
            : 'This entry has not been saved. Your local draft is kept on this device.'
        }
        confirmLabel="Discard"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false)
          onClose()
        }}
      />
    </>
  )
}
