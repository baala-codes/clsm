export type Quote = {
  id: string
  user_id: string
  content: string
  author: string | null
  source: string | null
  tags: string[]
  is_favorite: boolean
  created_at: string
  updated_at: string
}

export type QuoteInput = {
  content: string
  author?: string | null
  source?: string | null
  tags?: string[]
  is_favorite?: boolean
}

export type Filter = 'all' | 'favorites' | 'recent'
export type Sort = 'newest' | 'oldest' | 'updated'
export type View = 'grid' | 'list'
