import { requireSupabase } from '@/lib/supabase'

export async function exportUserMementoJson(userId: string) {
  const client = requireSupabase()

  const [
    profileRes,
    peopleRes,
    photosRes,
    linksRes,
    meetingsRes,
    notesRes,
    prefsRes,
    datesRes,
    memoriesRes,
  ] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client.from('people').select('*').order('created_at', { ascending: true }),
    client.from('person_photos').select('*').order('created_at', { ascending: true }),
    client.from('person_links').select('*').order('created_at', { ascending: true }),
    client.from('meetings').select('*').order('met_at', { ascending: false }),
    client.from('conversation_notes').select('*').order('created_at', { ascending: false }),
    client.from('person_preferences').select('*').order('created_at', { ascending: true }),
    client.from('important_dates').select('*').order('date_value', { ascending: true }),
    client.from('memories').select('*').order('memory_date', { ascending: false }),
  ])

  const responses = [
    profileRes,
    peopleRes,
    photosRes,
    linksRes,
    meetingsRes,
    notesRes,
    prefsRes,
    datesRes,
    memoriesRes,
  ]
  for (const res of responses) {
    if (res.error) throw res.error
  }

  return {
    exported_at: new Date().toISOString(),
    app: 'Memento',
    version: '1.0',
    profile: profileRes.data,
    people: peopleRes.data ?? [],
    person_photos: photosRes.data ?? [],
    person_links: linksRes.data ?? [],
    meetings: meetingsRes.data ?? [],
    conversation_notes: notesRes.data ?? [],
    person_preferences: prefsRes.data ?? [],
    important_dates: datesRes.data ?? [],
    memories: memoriesRes.data ?? [],
  }
}
