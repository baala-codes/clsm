import type { Quote, QuoteInput } from './types'

export type ImportQuote = QuoteInput & { created_at?: string }

type BackupPayload = {
  app: string
  version: number
  exported_at: string
  quotes: Array<QuoteInput & { created_at: string }>
}

export function buildBackup(quotes: Quote[]): BackupPayload {
  return {
    app: 'COLOSSEUM',
    version: 1,
    exported_at: new Date().toISOString(),
    quotes: quotes.map((quote) => ({
      content: quote.content,
      author: quote.author,
      source: quote.source,
      tags: quote.tags ?? [],
      is_favorite: quote.is_favorite,
      created_at: quote.created_at,
    })),
  }
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

/** Accepts a COLOSSEUM export or a plain array of quotes. */
export function parseBackup(text: string): ImportQuote[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { quotes?: unknown }).quotes)
      ? ((parsed as { quotes: unknown[] }).quotes as unknown[])
      : null

  if (!list) throw new Error('This is not a COLOSSEUM backup file.')

  const quotes: ImportQuote[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const content = asText(record.content)
    if (!content) continue

    const tags = Array.isArray(record.tags)
      ? record.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
      : []
    const createdAt = typeof record.created_at === 'string' && !Number.isNaN(Date.parse(record.created_at))
      ? record.created_at
      : undefined

    quotes.push({
      content,
      author: asText(record.author),
      source: asText(record.source),
      tags,
      is_favorite: record.is_favorite === true,
      created_at: createdAt,
    })
  }

  if (quotes.length === 0) throw new Error('No quotes with content were found in this file.')
  return quotes
}
