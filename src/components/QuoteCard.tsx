import { Copy, CopyPlus, MoreHorizontal, Pencil, Share2, Star, Trash2 } from 'lucide-react'
import type { Quote, View } from '../lib/types'
import { cn, formatDate, formatRelative } from '../lib/utils'
import { Dropdown } from './Dropdown'

type QuoteCardProps = {
  quote: Quote
  view: View
  onFavorite: (quote: Quote) => void
  onEdit: (quote: Quote) => void
  onCopy: (quote: Quote) => void
  onDuplicate: (quote: Quote) => void
  onShare: (quote: Quote) => void
  onDelete: (quote: Quote) => void
}

export function QuoteCard({ quote, view, onFavorite, onEdit, onCopy, onDuplicate, onShare, onDelete }: QuoteCardProps) {
  const grid = view === 'grid'
  const tags = quote.tags ?? []

  return (
    <article
      className={cn(
        'group relative',
        grid
          ? 'mb-5 break-inside-avoid rounded-2xl border border-line bg-surface p-5 shadow-soft transition-shadow duration-200 hover:shadow-lift sm:p-6'
          : 'border-b border-line px-1 py-6 transition-colors duration-150 last:border-b-0 hover:bg-surface-2/30 sm:px-2',
      )}
    >
      <blockquote className="quote-text text-ink">{quote.content}</blockquote>

      {(quote.author || quote.source) && (
        <div className="mt-3.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          {quote.author && <span className="text-[13px] font-medium text-ink-soft">— {quote.author}</span>}
          {quote.source && <span className="text-[12.5px] italic text-muted">{quote.source}</span>}
        </div>
      )}

      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="max-w-full truncate rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] tracking-wide text-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div
        className={cn(
          'mt-4 flex items-center justify-between gap-2',
          grid && 'border-t border-line/70 pt-2.5',
        )}
      >
        <time
          dateTime={quote.created_at}
          title={`Added ${formatDate(quote.created_at)}`}
          className="truncate text-[10.5px] uppercase tracking-[0.14em] text-muted/90"
        >
          {formatRelative(quote.created_at)}
        </time>

        <div className="-mr-1.5 flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onFavorite(quote)}
            aria-pressed={quote.is_favorite}
            aria-label={quote.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
            className={cn('icon-btn size-8', quote.is_favorite && 'text-fav hover:text-fav')}
          >
            <Star size={15} className={quote.is_favorite ? 'fill-current' : ''} />
          </button>
          <button type="button" onClick={() => onCopy(quote)} aria-label="Copy quote" className="icon-btn size-8">
            <Copy size={14.5} />
          </button>
          <Dropdown
            label="Quote actions"
            trigger={<MoreHorizontal size={16} />}
            triggerClassName="icon-btn size-8"
            panelClassName="min-w-[178px]"
          >
            <button type="button" role="menuitem" className="menu-item" onClick={() => onEdit(quote)}>
              <Pencil size={14} /> Edit
            </button>
            <button type="button" role="menuitem" className="menu-item" onClick={() => onDuplicate(quote)}>
              <CopyPlus size={14} /> Duplicate
            </button>
            <button type="button" role="menuitem" className="menu-item" onClick={() => onShare(quote)}>
              <Share2 size={14} /> Share
            </button>
            <div className="my-1 h-px bg-line" role="separator" />
            <button
              type="button"
              role="menuitem"
              className="menu-item text-danger hover:bg-danger-soft hover:text-danger"
              onClick={() => onDelete(quote)}
            >
              <Trash2 size={14} /> Delete
            </button>
          </Dropdown>
        </div>
      </div>
    </article>
  )
}
