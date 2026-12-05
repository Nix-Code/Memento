import { requireSupabase } from '@/lib/supabase'
import type { Memory, MemoryWithPerson } from '@/types/database'

export interface PaginatedMemoriesResult {
  items: MemoryWithPerson[]
  totalCount: number
  page: number
  pageSize: number
}

export async function listMemories(params: {
  personId?: string
  page?: number
  pageSize?: number
} = {}): Promise<PaginatedMemoriesResult> {
  const { personId, page = 1, pageSize = 10 } = params
  const client = requireSupabase()
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = client
    .from('memories')
    .select('*, people(id, full_name, nickname, main_photo_path)', { count: 'exact' })
    .order('memory_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (personId) {
    query = query.eq('person_id', personId)
  }

  const { data, error, count } = await query.range(from, to)
  if (error) throw error

  return {
    items: (data ?? []) as MemoryWithPerson[],
    totalCount: count ?? 0,
    page,
    pageSize,
  }
}

export interface MemoryInput {
  owner_id: string
  person_id: string
  meeting_id?: string | null
  title: string
  description?: string | null
  memory_date: string
  location_name?: string | null
  location_address?: string | null
  latitude?: number | null
  longitude?: number | null
  photo_path?: string | null
}

export async function createMemory(input: MemoryInput): Promise<Memory> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('memories')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      meeting_id: input.meeting_id || null,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      memory_date: input.memory_date,
      location_name: input.location_name?.trim() || null,
      location_address: input.location_address?.trim() || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      photo_path: input.photo_path ?? null,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as Memory
}

export async function updateMemory(
  memoryId: string,
  updates: Partial<Omit<MemoryInput, 'owner_id'>>,
): Promise<Memory> {
  const client = requireSupabase()
  const payload: Record<string, unknown> = { ...updates }
  if (typeof updates.title === 'string') payload.title = updates.title.trim()
  if (updates.description !== undefined) payload.description = updates.description?.trim() || null
  if (updates.location_name !== undefined) payload.location_name = updates.location_name?.trim() || null

  const { data, error } = await client
    .from('memories')
    .update(payload)
    .eq('id', memoryId)
    .select('*')
    .single()
  if (error) throw error
  return data as Memory
}

export async function deleteMemory(memoryId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('memories').delete().eq('id', memoryId)
  if (error) throw error
}
