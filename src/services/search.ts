import { requireSupabase } from '@/lib/supabase'
import type { SearchResult } from '@/types/database'

export async function searchMemento(params: {
  query: string
  includeArchived?: boolean
  limit?: number
}): Promise<SearchResult[]> {
  const trimmed = params.query.trim()
  if (!trimmed) return []

  const client = requireSupabase()
  const { data, error } = await client.rpc('search_memento', {
    search_query: trimmed,
    include_archived: params.includeArchived ?? false,
    result_limit: params.limit ?? 25,
  })

  if (error) throw error
  return (data ?? []) as SearchResult[]
}
