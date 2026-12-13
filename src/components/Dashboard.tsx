import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  ChevronDown,
  Download,
  LayoutGrid,
  List as ListIcon,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../hooks/useTheme'
import { buildBackup, parseBackup, type ImportQuote } from '../lib/backup'
import { createQuote, deleteQuote, fetchQuotes, importQuotes, setFavorite, updateQuote } from '../lib/quotes'
import type { Filter, Quote, QuoteInput, Sort, View } from '../lib/types'
import { cn, copyText, downloadJson, normalize, pluralize, quoteAsText } from '../lib/utils'
import { ConfirmDialog } from './ConfirmDialog'
import { Dropdown } from './Dropdown'
import { EmptyState } from './EmptyState'
import { Logo } from './Logo'
import { QuoteCard } from './QuoteCard'
import { QuoteEditor } from './QuoteEditor'
import { ThemeToggle } from './ThemeToggle'
import { useToast } from './Toast'

const PAGE = 30
const RECENT_DAYS = 7
const VIEW_KEY = 'colosseum-view'

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function timestamp(iso: string): number {
  const value = Date.parse(iso)
  return Number.isNaN(value) ? 0 : value
}

type EditorState = { open: boolean; quote: Quote | null }
const CLOSED_EDITOR: EditorState = { open: false, quote: null }

export function Dashboard() {
  const { session, signOut } = useAuth()
  const notify = useToast()
  const { theme, toggle } = useTheme()
  const userId = session?.user.id

  const [quotes, setQuotes] = useState<Quote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('newest')
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
    } catch {
      return 'grid'
    }
  })
  const [visible, setVisible] = useState(PAGE)
  const [editor, setEditor] = useState<EditorState>(CLOSED_EDITOR)
  const [deleteTarget, setDeleteTarget] = useState<Quote | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [pendingImport, setPendingImport] = useState<ImportQuote[] | null>(null)
  const [importing, setImporting] = useState(false)

  const searchRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setQuotes(await fetchQuotes())
    } catch (caught) {
      setError(messageOf(caught, 'Could not open your vault.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      // Non-essential preference.
    }
  }, [view])

  useEffect(() => {
    setVisible(PAGE)
  }, [query, filter, sort])

  const favoriteCount = useMemo(() => quotes.filter((quote) => quote.is_favorite).length, [quotes])

  const recentCount = useMemo(() => {
    const cutoff = Date.now() - RECENT_DAYS * 86_400_000
    return quotes.filter((quote) => timestamp(quote.created_at) >= cutoff).length
  }, [quotes])

  const filtered = useMemo(() => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean)
    const cutoff = Date.now() - RECENT_DAYS * 86_400_000

    const rows = quotes.filter((quote) => {
      if (filter === 'favorites' && !quote.is_favorite) return false
      if (filter === 'recent' && timestamp(quote.created_at) < cutoff) return false
      if (tokens.length > 0) {
        const haystack = normalize(
          [quote.content, quote.author ?? '', quote.source ?? '', (quote.tags ?? []).join(' ')].join(' '),
        )
        if (!tokens.every((token) => haystack.includes(token))) return false
      }
      return true
    })

    rows.sort((a, b) => {
      if (sort === 'oldest') return timestamp(a.created_at) - timestamp(b.created_at)
      if (sort === 'updated') return timestamp(b.updated_at) - timestamp(a.updated_at)
      return timestamp(b.created_at) - timestamp(a.created_at)
    })
    return rows
  }, [quotes, query, filter, sort])

  const showSections = filter === 'all' && !query.trim()
  const favorites = useMemo(() => (showSections ? filtered.filter((q) => q.is_favorite) : []), [filtered, showSections])
  const others = useMemo(() => (showSections ? filtered.filter((q) => !q.is_favorite) : filtered), [filtered, showSections])
  const shown = showSections ? others.slice(0, visible) : filtered.slice(0, visible)
  const canLoadMore = showSections ? others.length > visible : filtered.length > visible

  const saveQuote = useCallback(
    async (input: QuoteInput) => {
      if (!userId) throw new Error('Your session has ended. Please sign in again.')
      if (editor.quote) {
        const updated = await updateQuote(editor.quote.id, input)
        setQuotes((prev) => prev.map((quote) => (quote.id === updated.id ? updated : quote)))
        notify('Quote updated.')
      } else {
        const created = await createQuote(userId, input)
        setQuotes((prev) => [created, ...prev])
        notify('Saved to your vault.')
      }
    },
    [editor.quote, userId, notify],
  )

  const toggleFavorite = useCallback(
    async (quote: Quote) => {
      const next = !quote.is_favorite
      setQuotes((prev) => prev.map((item) => (item.id === quote.id ? { ...item, is_favorite: next } : item)))
      try {
        await setFavorite(quote.id, next)
      } catch (caught) {
        setQuotes((prev) =>
          prev.map((item) => (item.id === quote.id ? { ...item, is_favorite: quote.is_favorite } : item)),
        )
        notify(messageOf(caught, 'Could not update the favorite.'), 'error')
      }
    },
    [notify],
  )

  const copyQuote = useCallback(
    async (quote: Quote) => {
      try {
        await copyText(quoteAsText(quote))
        notify('Copied to clipboard.')
      } catch {
        notify('Could not copy on this device.', 'error')
      }
    },
    [notify],
  )

  const shareQuote = useCallback(
    async (quote: Quote) => {
      const text = quoteAsText(quote)
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({ title: 'COLOSSEUM', text })
          return
        } catch (caught) {
          if (caught instanceof DOMException && caught.name === 'AbortError') return
        }
      }
      await copyQuote(quote)
    },
    [copyQuote],
  )

  const duplicateQuote = useCallback(
    async (quote: Quote) => {
      if (!userId) {
        notify('Your session has ended. Please sign in again.', 'error')
        return
      }
      try {
        const created = await createQuote(userId, {
          content: quote.content,
          author: quote.author,
          source: quote.source,
          tags: quote.tags,
          is_favorite: quote.is_favorite,
        })
        setQuotes((prev) => [created, ...prev])
        notify('Duplicate saved.')
      } catch (caught) {
        notify(messageOf(caught, 'Could not duplicate this quote.'), 'error')
      }
    },
    [userId, notify],
  )

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteQuote(deleteTarget.id)
      setQuotes((prev) => prev.filter((quote) => quote.id !== deleteTarget.id))
      setDeleteTarget(null)
      notify('Quote deleted.')
    } catch (caught) {
      notify(messageOf(caught, 'Could not delete this quote.'), 'error')
    } finally {
      setDeleting(false)
    }
  }, [deleteTarget, notify])

  const handleExport = useCallback(() => {
    if (quotes.length === 0) {
      notify('There is nothing to export yet.', 'error')
      return
    }
    const date = new Date().toISOString().slice(0, 10)
    downloadJson(`colosseum-${date}.json`, buildBackup(quotes))
    notify(`Exported ${quotes.length} ${pluralize(quotes.length, 'quote')}.`)
  }, [quotes, notify])

  const handleFile = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      try {
        const text = await file.text()
        setPendingImport(parseBackup(text))
      } catch (caught) {
        notify(messageOf(caught, 'Could not read that file.'), 'error')
      }
    },
    [notify],
  )

  const confirmImport = useCallback(async () => {
    if (!pendingImport || !userId) return
    setImporting(true)
    try {
      const created = await importQuotes(userId, pendingImport)
      setQuotes((prev) => [...created, ...prev])
      notify(`Imported ${created.length} ${pluralize(created.length, 'quote')}.`)
      setPendingImport(null)
    } catch (caught) {
      notify(messageOf(caught, 'Could not import that backup.'), 'error')
    } finally {
      setImporting(false)
    }
  }, [pendingImport, userId, notify])

  const handleSignOut = useCallback(async () => {
    try {
      await signOut()
    } catch (caught) {
      notify(messageOf(caught, 'Could not sign out.'), 'error')
    }
  }, [signOut, notify])

  const openNew = useCallback(() => setEditor({ open: true, quote: null }), [])
  const openEdit = useCallback((quote: Quote) => setEditor({ open: true, quote }), [])
  const closeEditor = useCallback(() => setEditor(CLOSED_EDITOR), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
        return
      }
      if (!typing && !event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'n' && !editor.open) {
        event.preventDefault()
        openNew()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editor.open, openNew])

  const renderCards = (items: Quote[]) =>
    view === 'grid' ? (
      <div className="columns-1 gap-5 sm:columns-2 xl:columns-3">
        {items.map((quote) => (
          <QuoteCard
            key={quote.id}
            quote={quote}
            view="grid"
            onFavorite={toggleFavorite}
            onEdit={openEdit}
            onCopy={copyQuote}
            onDuplicate={duplicateQuote}
            onShare={shareQuote}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>
    ) : (
      <div className="overflow-hidden rounded-2xl border border-line bg-surface px-4 sm:px-5">
        {items.map((quote) => (
          <QuoteCard
            key={quote.id}
            quote={quote}
            view="list"
            onFavorite={toggleFavorite}
            onEdit={openEdit}
            onCopy={copyQuote}
            onDuplicate={duplicateQuote}
            onShare={shareQuote}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>
    )

  const sectionHeading = (title: string, count: number) => (
    <div className="mb-3.5 flex items-baseline justify-between gap-3">
      <h2 className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-muted">{title}</h2>
      <span className="text-[10.5px] tabular-nums text-muted/70">{count}</span>
    </div>
  )

  const tabs: Array<{ key: Filter; label: string; count: number }> = [
    { key: 'all', label: 'All', count: quotes.length },
    { key: 'favorites', label: 'Favorites', count: favoriteCount },
    { key: 'recent', label: 'Recent', count: recentCount },
  ]

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-0.5">
            <button type="button" onClick={openNew} className="btn-primary mr-1 hidden h-9 px-3.5 sm:inline-flex">
              <Plus size={15} strokeWidth={2.2} />
              Add quote
            </button>
            <ThemeToggle theme={theme} onToggle={toggle} />
            <Dropdown label="Vault menu" trigger={<MoreHorizontal size={18} />}>
              <button type="button" role="menuitem" className="menu-item" onClick={handleExport}>
                <Download size={14} /> Export JSON
              </button>
              <button type="button" role="menuitem" className="menu-item" onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Import JSON
              </button>
              <div className="my-1 h-px bg-line" role="separator" />
              <div className="px-2.5 pb-1 pt-1.5">
                <p className="truncate text-[10.5px] text-muted/80">{session?.user.email}</p>
              </div>
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => void handleSignOut()}
              >
                <LogOut size={14} /> Sign out
              </button>
            </Dropdown>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
        <section className="animate-rise">
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-accent-ink">Your vault</p>
          <h1 className="mt-2 font-serif text-[2.5rem] leading-[1.05] tracking-[-0.01em] text-ink sm:text-[3.25rem]">
            A library of words.
          </h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
            {loading ? (
              <span>Opening the vault…</span>
            ) : (
              <>
                <span>
                  {quotes.length} {pluralize(quotes.length, 'quote')}
                </span>
                <span aria-hidden="true" className="text-line-strong">
                  ·
                </span>
                <span>
                  {favoriteCount} {pluralize(favoriteCount, 'favorite')}
                </span>
              </>
            )}
          </p>

          <div className="relative mt-7">
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('')
              }}
              placeholder="Search words, authors, sources, tags…"
              aria-label="Search quotes"
              enterKeyHint="search"
              spellCheck={false}
              autoComplete="off"
              className="h-12 w-full rounded-2xl border border-line bg-surface pl-11 pr-24 text-[14.5px] text-ink shadow-soft transition-colors placeholder:text-muted/70 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/15"
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    searchRef.current?.focus()
                  }}
                  className="icon-btn size-8"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              ) : (
                <span className="mr-1.5 hidden items-center gap-1 sm:flex" aria-hidden="true">
                  <kbd className="kbd">⌘</kbd>
                  <kbd className="kbd">K</kbd>
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter quotes"
              className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-line bg-surface p-1"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] transition-colors duration-150',
                    filter === tab.key ? 'bg-ink text-canvas' : 'text-muted hover:text-ink',
                  )}
                >
                  {tab.label}
                  <span className={cn('tabular-nums text-[10.5px]', filter === tab.key ? 'text-canvas/60' : 'text-muted/60')}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                  aria-label="Sort quotes"
                  className="appearance-none rounded-full border border-line bg-surface py-1.5 pl-3.5 pr-8 text-[12.5px] text-ink-soft transition-colors hover:border-line-strong focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/15"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="updated">Recently updated</option>
                </select>
                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-center gap-0.5 rounded-full border border-line bg-surface p-1" role="group" aria-label="Layout">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  aria-pressed={view === 'grid'}
                  aria-label="Grid layout"
                  className={cn('icon-btn size-7 rounded-full', view === 'grid' && 'bg-surface-2 text-ink')}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  aria-pressed={view === 'list'}
                  aria-label="List layout"
                  className={cn('icon-btn size-7 rounded-full', view === 'list' && 'bg-surface-2 text-ink')}
                >
                  <ListIcon size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 sm:mt-10" aria-label="Quotes">
          {loading ? (
            <div className="columns-1 gap-5 sm:columns-2 xl:columns-3" aria-hidden="true">
              {[150, 190, 130, 210, 160, 180].map((height, index) => (
                <div
                  key={index}
                  className="mb-5 animate-pulse rounded-2xl border border-line bg-surface"
                  style={{ height }}
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-14 text-center shadow-soft">
              <p className="font-serif text-2xl text-ink">The vault could not open.</p>
              <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted">{error}</p>
              <button type="button" className="btn-ghost mt-5" onClick={() => void load()}>
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            query.trim() ? (
              <EmptyState
                title="No words found."
                description={`Nothing in your vault matches “${query.trim()}”. Try another word or clear the search.`}
              >
                <button type="button" className="btn-ghost" onClick={() => setQuery('')}>
                  Clear search
                </button>
              </EmptyState>
            ) : filter === 'favorites' ? (
              <EmptyState
                title="No favorites yet."
                description="Star the lines you return to most and they will wait here."
              >
                <button type="button" className="btn-ghost" onClick={() => setFilter('all')}>
                  Browse all quotes
                </button>
              </EmptyState>
            ) : filter === 'recent' ? (
              <EmptyState
                title="Nothing new this week."
                description="Quotes you save in the last seven days will appear here."
              >
                <button type="button" className="btn-primary" onClick={openNew}>
                  <Plus size={15} /> Add a quote
                </button>
              </EmptyState>
            ) : (
              <EmptyState
                title="The vault is empty."
                description="Keep the first line worth remembering — a quote, a dialogue, a thought, in any language."
              >
                <button type="button" className="btn-primary" onClick={openNew}>
                  <Plus size={15} /> Add your first quote
                </button>
              </EmptyState>
            )
          ) : (
            <>
              {query.trim() && (
                <p className="mb-4 text-[12px] text-muted">
                  {filtered.length} {pluralize(filtered.length, 'result')} for{' '}
                  <span className="text-ink">“{query.trim()}”</span>
                </p>
              )}

              {showSections ? (
                <div className="space-y-9">
                  {favorites.length > 0 && (
                    <div>
                      {sectionHeading('Favorites', favorites.length)}
                      {renderCards(favorites)}
                    </div>
                  )}
                  {shown.length > 0 && (
                    <div>
                      {sectionHeading('All quotes', others.length)}
                      {renderCards(shown)}
                    </div>
                  )}
                </div>
              ) : (
                renderCards(shown)
              )}

              {canLoadMore && (
                <div className="mt-6 flex justify-center">
                  <button type="button" className="btn-ghost" onClick={() => setVisible((count) => count + PAGE)}>
                    Load more
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-24 pt-4 sm:px-6 sm:pb-10">
        <p className="text-center text-[9.5px] uppercase tracking-[0.24em] text-muted/60">
          Colosseum · Your words stay yours
        </p>
      </footer>

      <button
        type="button"
        onClick={openNew}
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-40 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[13.5px] font-medium text-canvas shadow-lift transition-transform active:scale-[0.98] sm:hidden"
      >
        <Plus size={17} strokeWidth={2.2} />
        Add quote
      </button>

      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />

      <QuoteEditor open={editor.open} quote={editor.quote} onClose={closeEditor} onSave={saveQuote} />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this quote?"
        description={
          deleteTarget
            ? `“${deleteTarget.content.replace(/\s+/g, ' ').slice(0, 90)}${
                deleteTarget.content.length > 90 ? '…' : ''
              }” will be permanently removed.`
            : undefined
        }
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />

      <ConfirmDialog
        open={pendingImport !== null}
        title="Import this backup?"
        description={
          pendingImport
            ? `${pendingImport.length} ${pluralize(pendingImport.length, 'quote')} will be added to your vault. Existing quotes are kept.`
            : undefined
        }
        confirmLabel="Import"
        tone="default"
        busy={importing}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void confirmImport()}
      />
    </div>
  )
}
