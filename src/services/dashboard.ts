import { requireSupabase } from '@/lib/supabase'
import { daysUntilNextOccurrence } from '@/lib/utils'
import type {
  ConversationNote,
  ImportantDateWithPerson,
  MeetingWithPerson,
  MemoryWithPerson,
  Person,
  PersonPreference,
} from '@/types/database'

export interface DashboardSummary {
  totalPeople: number
  recentPeople: Person[]
  recentMemories: MemoryWithPerson[]
  upcomingBirthdays: Array<ImportantDateWithPerson & { daysUntil: number }>
  allUpcomingDates: Array<ImportantDateWithPerson & { daysUntil: number }>
  recentMeetingsWithCoords: MeetingWithPerson[]
  featuredQuote: {
    quote: string
    personName: string
    personId: string
  } | null
  featuredPreferences: PersonPreference[]
  pendingFollowUps: Array<
    ConversationNote & {
      people?: Pick<Person, 'id' | 'full_name' | 'main_photo_path'> | null
    }
  >
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const client = requireSupabase()

  const [
    peopleCountRes,
    recentPeopleRes,
    recentMemoriesRes,
    importantDatesRes,
    meetingsRes,
    quoteRes,
    followUpsRes,
  ] = await Promise.all([
    client.from('people').select('id', { count: 'exact', head: true }).eq('is_archived', false),
    client
      .from('people')
      .select('*')
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
      .limit(4),
    client
      .from('memories')
      .select('*, people(id, full_name, nickname, main_photo_path)')
      .order('memory_date', { ascending: false })
      .limit(5),
    client
      .from('important_dates')
      .select('*, people(id, full_name, nickname, main_photo_path)')
      .limit(100),
    client
      .from('meetings')
      .select('*, people(id, full_name, nickname, main_photo_path)')
      .order('met_at', { ascending: false })
      .limit(12),
    client
      .from('conversation_notes')
      .select('id, person_id, memorable_quote, people(id, full_name)')
      .not('memorable_quote', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1),
    client
      .from('conversation_notes')
      .select('*, people(id, full_name, main_photo_path)')
      .eq('follow_up_done', false)
      .not('follow_up_at', 'is', null)
      .order('follow_up_at', { ascending: true })
      .limit(5),
  ])

  if (peopleCountRes.error) throw peopleCountRes.error
  if (recentPeopleRes.error) throw recentPeopleRes.error
  if (recentMemoriesRes.error) throw recentMemoriesRes.error
  if (importantDatesRes.error) throw importantDatesRes.error
  if (meetingsRes.error) throw meetingsRes.error
  if (quoteRes.error) throw quoteRes.error
  if (followUpsRes.error) throw followUpsRes.error

  const recentPeople = (recentPeopleRes.data ?? []) as Person[]
  const firstPersonId = recentPeople[0]?.id

  let featuredPreferences: PersonPreference[] = []
  if (firstPersonId) {
    const prefsRes = await client
      .from('person_preferences')
      .select('*')
      .eq('person_id', firstPersonId)
      .limit(4)
    if (!prefsRes.error && prefsRes.data) {
      featuredPreferences = prefsRes.data as PersonPreference[]
    }
  }

  const datesWithDays = ((importantDatesRes.data ?? []) as ImportantDateWithPerson[])
    .map((d) => ({
      ...d,
      daysUntil: daysUntilNextOccurrence(d.date_value, d.recurring),
    }))
    .filter((d) => d.daysUntil >= 0 && d.daysUntil <= 90)
    .sort((a, b) => a.daysUntil - b.daysUntil)

  const upcomingBirthdays = datesWithDays.filter((d) => d.date_type === 'birthday')

  const quoteRow = quoteRes.data?.[0] as
    | {
        person_id: string
        memorable_quote: string | null
        people: { id: string; full_name: string } | Array<{ id: string; full_name: string }> | null
      }
    | undefined

  const quotePerson = quoteRow
    ? Array.isArray(quoteRow.people)
      ? quoteRow.people[0]
      : quoteRow.people
    : null

  return {
    totalPeople: peopleCountRes.count ?? 0,
    recentPeople,
    recentMemories: (recentMemoriesRes.data ?? []) as MemoryWithPerson[],
    upcomingBirthdays,
    allUpcomingDates: datesWithDays,
    recentMeetingsWithCoords: (meetingsRes.data ?? []) as MeetingWithPerson[],
    featuredQuote:
      quoteRow && quoteRow.memorable_quote
        ? {
            quote: quoteRow.memorable_quote,
            personId: quoteRow.person_id,
            personName: quotePerson?.full_name ?? 'Friend',
          }
        : null,
    featuredPreferences,
    pendingFollowUps: (followUpsRes.data ?? []) as DashboardSummary['pendingFollowUps'],
  }
}

export async function listAllImportantDates(): Promise<ImportantDateWithPerson[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('important_dates')
    .select('*, people(id, full_name, nickname, main_photo_path)')
    .order('date_value', { ascending: true })
    .limit(250)

  if (error) throw error
  return (data ?? []) as ImportantDateWithPerson[]
}
