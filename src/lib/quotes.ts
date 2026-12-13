import type { ImportQuote } from './backup'
import { requireSupabase } from './supabase'
import type { Quote, QuoteInput } from './types'

const TABLE = 'quotes'
const PAGE_SIZE = 500
const IMPORT_BATCH = 100

function message(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message)
  }
  return 'Something went wrong. Please try again.'
}

/** Loads the whole collection in pages so large vaults are complete. */
export async function fetchQuotes(): Promise<Quote[]> {
  const client = requireSupabase()
  const rows: Quote[] = []

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw new Error(message(error))
    const page = (data ?? []) as Quote[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) break
  }

  return rows
}

function cleanInput(input: QuoteInput) {
  return {
    content: input.content,
    author: input.author?.trim() || null,
    source: input.source?.trim() || null,
    tags: input.tags ?? [],
  }
}

export async function createQuote(userId: string, input: QuoteInput): Promise<Quote> {
  const client = requireSupabase()
  const { data, error } = await client
    .from(TABLE)
    .insert({ ...cleanInput(input), user_id: userId, is_favorite: input.is_favorite ?? false })
    .select()
    .single()

  if (error) throw new Error(message(error))
  return data as Quote
}

export async function updateQuote(id: string, input: QuoteInput): Promise<Quote> {
  const client = requireSupabase()
  const { data, error } = await client
    .from(TABLE)
    .update(cleanInput(input))
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(message(error))
  return data as Quote
}

export async function setFavorite(id: string, isFavorite: boolean): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from(TABLE).update({ is_favorite: isFavorite }).eq('id', id)
  if (error) throw new Error(message(error))
}

export async function deleteQuote(id: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from(TABLE).delete().eq('id', id)
  if (error) throw new Error(message(error))
}

/** Inserts a backup, preserving original timestamps when present. */
export async function importQuotes(userId: string, inputs: ImportQuote[]): Promise<Quote[]> {
  const client = requireSupabase()
  const created: Quote[] = []

  for (let index = 0; index < inputs.length; index += IMPORT_BATCH) {
    const batch = inputs.slice(index, index + IMPORT_BATCH).map((input) => ({
      ...cleanInput(input),
      user_id: userId,
      is_favorite: input.is_favorite ?? false,
      ...(input.created_at ? { created_at: input.created_at } : {}),
    }))
    const { data, error } = await client.from(TABLE).insert(batch).select()
    if (error) throw new Error(message(error))
    created.push(...((data ?? []) as Quote[]))
  }

  return created
}
