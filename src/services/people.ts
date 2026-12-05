import { requireSupabase } from '@/lib/supabase'
import type {
  ConversationNote,
  ImportantDate,
  Meeting,
  MeetingWithPerson,
  Person,
  PersonFullDetails,
  PersonLink,
  PersonPhoto,
  PersonPreference,
} from '@/types/database'

export interface PeopleQueryParams {
  search?: string
  tag?: string | null
  sortBy?: 'recent' | 'name' | 'last_met'
  filterMode?: 'active' | 'favorites' | 'archived'
  page?: number
  pageSize?: number
}

export interface PaginatedPeopleResult {
  items: Person[]
  totalCount: number
  page: number
  pageSize: number
}

export async function listPeople(params: PeopleQueryParams = {}): Promise<PaginatedPeopleResult> {
  const {
    search = '',
    tag = null,
    sortBy = 'recent',
    filterMode = 'active',
    page = 1,
    pageSize = 12,
  } = params

  const client = requireSupabase()
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = client
    .from('people')
    .select('*', { count: 'exact' })

  if (filterMode === 'archived') {
    query = query.eq('is_archived', true)
  } else if (filterMode === 'favorites') {
    query = query.eq('is_archived', false).eq('is_favorite', true)
  } else {
    query = query.eq('is_archived', false)
  }

  if (tag && tag.trim()) {
    query = query.contains('tags', [tag.trim()])
  }

  const trimmedSearch = search.trim()
  if (trimmedSearch) {
    query = query.or(
      `full_name.ilike.%${trimmedSearch}%,nickname.ilike.%${trimmedSearch}%,email.ilike.%${trimmedSearch}%,mobile_number.ilike.%${trimmedSearch}%,home_address.ilike.%${trimmedSearch}%,country.ilike.%${trimmedSearch}%,short_description.ilike.%${trimmedSearch}%,last_met_location.ilike.%${trimmedSearch}%`,
    )
  }

  if (sortBy === 'name') {
    query = query.order('full_name', { ascending: true })
  } else if (sortBy === 'last_met') {
    query = query.order('last_met_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  query = query.range(from, to)

  const { data, error, count } = await query
  if (error) throw error

  return {
    items: (data as Person[]) ?? [],
    totalCount: count ?? 0,
    page,
    pageSize,
  }
}

export async function listPeopleLight(): Promise<
  Array<Pick<Person, 'id' | 'full_name' | 'nickname' | 'main_photo_path'>>
> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('people')
    .select('id, full_name, nickname, main_photo_path')
    .eq('is_archived', false)
    .order('full_name', { ascending: true })
    .limit(200)

  if (error) throw error
  return (data ?? []) as Array<Pick<Person, 'id' | 'full_name' | 'nickname' | 'main_photo_path'>>
}

export async function listAllTags(): Promise<string[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('people')
    .select('tags')
    .eq('is_archived', false)
    .limit(300)

  if (error) throw error
  const tagSet = new Set<string>()
  for (const row of (data ?? []) as Array<{ tags: string[] | null }>) {
    for (const tag of row.tags ?? []) {
      if (tag.trim()) tagSet.add(tag.trim())
    }
  }
  return Array.from(tagSet).sort((a, b) => a.localeCompare(b))
}

export interface UpsertPersonInput {
  owner_id: string
  full_name: string
  nickname?: string | null
  email?: string | null
  phone_country_code?: string | null
  phone_country_name?: string | null
  mobile_number?: string | null
  home_address?: string | null
  country?: string | null
  short_description?: string | null
  physical_traits?: string[]
  tags?: string[]
  main_photo_path?: string | null
  is_favorite?: boolean
  is_archived?: boolean
}

export async function createPerson(input: UpsertPersonInput): Promise<Person> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('people')
    .insert({
      owner_id: input.owner_id,
      full_name: input.full_name.trim(),
      nickname: input.nickname?.trim() || null,
      email: input.email?.trim() || null,
      phone_country_code: input.phone_country_code?.trim() || null,
      phone_country_name: input.phone_country_name?.trim() || null,
      mobile_number: input.mobile_number?.trim() || null,
      home_address: input.home_address?.trim() || null,
      country: input.country?.trim() || null,
      short_description: input.short_description?.trim() || null,
      physical_traits: input.physical_traits ?? [],
      tags: input.tags ?? [],
      main_photo_path: input.main_photo_path ?? null,
      is_favorite: input.is_favorite ?? false,
      is_archived: input.is_archived ?? false,
    })
    .select('*')
    .single()

  if (error) throw error
  return data as Person
}

export async function updatePerson(
  personId: string,
  updates: Partial<Omit<UpsertPersonInput, 'owner_id'>>,
): Promise<Person> {
  const client = requireSupabase()
  const payload: Record<string, unknown> = { ...updates }
  if (typeof updates.full_name === 'string') {
    payload.full_name = updates.full_name.trim()
  }
  const trimNullableKeys = [
    'nickname',
    'email',
    'phone_country_code',
    'phone_country_name',
    'mobile_number',
    'home_address',
    'country',
    'short_description',
  ] as const
  for (const key of trimNullableKeys) {
    if (updates[key] !== undefined) {
      payload[key] = updates[key]?.trim() || null
    }
  }

  const { data, error } = await client
    .from('people')
    .update(payload)
    .eq('id', personId)
    .select('*')
    .single()

  if (error) throw error
  return data as Person
}

export async function deletePerson(personId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('people').delete().eq('id', personId)
  if (error) throw error
}

export async function getPersonFullDetails(personId: string): Promise<PersonFullDetails> {
  const client = requireSupabase()

  const [
    personRes,
    photosRes,
    linksRes,
    meetingsRes,
    notesRes,
    prefsRes,
    datesRes,
    memoriesRes,
  ] = await Promise.all([
    client.from('people').select('*').eq('id', personId).single(),
    client
      .from('person_photos')
      .select('*')
      .eq('person_id', personId)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: false }),
    client
      .from('person_links')
      .select('*')
      .eq('person_id', personId)
      .order('created_at', { ascending: true }),
    client
      .from('meetings')
      .select('*')
      .eq('person_id', personId)
      .order('met_at', { ascending: false }),
    client
      .from('conversation_notes')
      .select('*')
      .eq('person_id', personId)
      .order('created_at', { ascending: false }),
    client
      .from('person_preferences')
      .select('*')
      .eq('person_id', personId)
      .order('created_at', { ascending: true }),
    client
      .from('important_dates')
      .select('*')
      .eq('person_id', personId)
      .order('date_value', { ascending: true }),
    client
      .from('memories')
      .select('*')
      .eq('person_id', personId)
      .order('memory_date', { ascending: false }),
  ])

  if (personRes.error) throw personRes.error
  if (photosRes.error) throw photosRes.error
  if (linksRes.error) throw linksRes.error
  if (meetingsRes.error) throw meetingsRes.error
  if (notesRes.error) throw notesRes.error
  if (prefsRes.error) throw prefsRes.error
  if (datesRes.error) throw datesRes.error
  if (memoriesRes.error) throw memoriesRes.error

  return {
    person: personRes.data as Person,
    photos: (photosRes.data ?? []) as PersonPhoto[],
    links: (linksRes.data ?? []) as PersonLink[],
    meetings: (meetingsRes.data ?? []) as Meeting[],
    conversationNotes: (notesRes.data ?? []) as ConversationNote[],
    preferences: (prefsRes.data ?? []) as PersonPreference[],
    importantDates: (datesRes.data ?? []) as ImportantDate[],
    memories: memoriesRes.data ?? [],
  }
}

export async function addPersonPhoto(input: {
  owner_id: string
  person_id: string
  storage_path: string
  caption?: string | null
  is_primary?: boolean
}): Promise<PersonPhoto> {
  const client = requireSupabase()
  if (input.is_primary) {
    await client
      .from('person_photos')
      .update({ is_primary: false })
      .eq('person_id', input.person_id)
    await client
      .from('people')
      .update({ main_photo_path: input.storage_path })
      .eq('id', input.person_id)
  }

  const { data, error } = await client
    .from('person_photos')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      storage_path: input.storage_path,
      caption: input.caption?.trim() || null,
      is_primary: input.is_primary ?? false,
    })
    .select('*')
    .single()

  if (error) throw error
  return data as PersonPhoto
}

export async function setPrimaryPersonPhoto(personId: string, photo: PersonPhoto): Promise<void> {
  const client = requireSupabase()
  await client.from('person_photos').update({ is_primary: false }).eq('person_id', personId)
  const { error: photoErr } = await client
    .from('person_photos')
    .update({ is_primary: true })
    .eq('id', photo.id)
  if (photoErr) throw photoErr
  const { error: personErr } = await client
    .from('people')
    .update({ main_photo_path: photo.storage_path })
    .eq('id', personId)
  if (personErr) throw personErr
}

export async function deletePersonPhotoRecord(photoId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('person_photos').delete().eq('id', photoId)
  if (error) throw error
}

export async function addPersonLink(input: {
  owner_id: string
  person_id: string
  platform: string
  label?: string | null
  url: string
}): Promise<PersonLink> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('person_links')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      platform: input.platform,
      label: input.label?.trim() || null,
      url: input.url.trim(),
    })
    .select('*')
    .single()
  if (error) throw error
  return data as PersonLink
}

export async function deletePersonLink(linkId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('person_links').delete().eq('id', linkId)
  if (error) throw error
}

export async function addPersonPreference(input: {
  owner_id: string
  person_id: string
  category: string
  label: string
  value: string
}): Promise<PersonPreference> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('person_preferences')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      category: input.category,
      label: input.label.trim(),
      value: input.value.trim(),
    })
    .select('*')
    .single()
  if (error) throw error
  return data as PersonPreference
}

export async function deletePersonPreference(prefId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('person_preferences').delete().eq('id', prefId)
  if (error) throw error
}

export async function addConversationNote(input: {
  owner_id: string
  person_id: string
  title?: string | null
  notes: string
  memorable_quote?: string | null
  topics?: string[]
  follow_up_at?: string | null
}): Promise<ConversationNote> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('conversation_notes')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      title: input.title?.trim() || null,
      notes: input.notes.trim(),
      memorable_quote: input.memorable_quote?.trim() || null,
      topics: input.topics ?? [],
      follow_up_at: input.follow_up_at || null,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as ConversationNote
}

export async function toggleConversationFollowUp(noteId: string, done: boolean): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('conversation_notes')
    .update({ follow_up_done: done })
    .eq('id', noteId)
  if (error) throw error
}

export async function deleteConversationNote(noteId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('conversation_notes').delete().eq('id', noteId)
  if (error) throw error
}

export async function addImportantDate(input: {
  owner_id: string
  person_id: string
  date_type: string
  label: string
  date_value: string
  recurring?: boolean
  remind_days_before?: number
  notes?: string | null
}): Promise<ImportantDate> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('important_dates')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      date_type: input.date_type,
      label: input.label.trim(),
      date_value: input.date_value,
      recurring: input.recurring ?? true,
      remind_days_before: input.remind_days_before ?? 7,
      notes: input.notes?.trim() || null,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as ImportantDate
}

export async function deleteImportantDate(dateId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('important_dates').delete().eq('id', dateId)
  if (error) throw error
}

export async function addMeeting(input: {
  owner_id: string
  person_id: string
  met_at: string
  location_name: string
  location_address?: string | null
  google_place_id?: string | null
  latitude?: number | null
  longitude?: number | null
  event_name?: string | null
  notes?: string | null
}): Promise<Meeting> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('meetings')
    .insert({
      owner_id: input.owner_id,
      person_id: input.person_id,
      met_at: input.met_at,
      location_name: input.location_name.trim(),
      location_address: input.location_address?.trim() || null,
      google_place_id: input.google_place_id || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      event_name: input.event_name?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as Meeting
}

export async function deleteMeeting(meetingId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.from('meetings').delete().eq('id', meetingId)
  if (error) throw error
}

export async function listMeetings(page = 1, pageSize = 20): Promise<{
  items: MeetingWithPerson[]
  totalCount: number
}> {
  const client = requireSupabase()
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const { data, error, count } = await client
    .from('meetings')
    .select('*, people(id, full_name, nickname, main_photo_path)', { count: 'exact' })
    .order('met_at', { ascending: false })
    .range(from, to)

  if (error) throw error
  return {
    items: (data ?? []) as MeetingWithPerson[],
    totalCount: count ?? 0,
  }
}

export async function getPersonBirthdayDate(personId: string): Promise<ImportantDate | null> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('important_dates')
    .select('*')
    .eq('person_id', personId)
    .eq('date_type', 'birthday')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data as ImportantDate | null
}

export async function upsertPersonBirthday(params: {
  owner_id: string
  person_id: string
  birthday: string | null
}): Promise<void> {
  const client = requireSupabase()
  const existing = await getPersonBirthdayDate(params.person_id)
  const cleanDate = params.birthday?.trim() || ''

  if (!cleanDate) {
    if (existing) {
      await deleteImportantDate(existing.id)
    }
    return
  }

  if (existing) {
    const { error } = await client
      .from('important_dates')
      .update({ date_value: cleanDate, recurring: true })
      .eq('id', existing.id)
    if (error) throw error
    return
  }

  await addImportantDate({
    owner_id: params.owner_id,
    person_id: params.person_id,
    date_type: 'birthday',
    label: 'Birthday',
    date_value: cleanDate,
    recurring: true,
    remind_days_before: 7,
  })
}
