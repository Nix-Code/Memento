export interface Profile {
  id: string
  full_name: string | null
  email: string | null
  avatar_path: string | null
  phone_country_code: string | null
  phone_country_name: string | null
  mobile_number: string | null
  home_address: string | null
  country: string | null
  timezone: string
  privacy_hide_sensitive_traits: boolean
  google_calendar_connected: boolean
  created_at: string
  updated_at: string
}

export interface Person {
  id: string
  owner_id: string
  full_name: string
  nickname: string | null
  email: string | null
  phone_country_code: string | null
  phone_country_name: string | null
  mobile_number: string | null
  home_address: string | null
  country: string | null
  short_description: string | null
  physical_traits: string[]
  tags: string[]
  main_photo_path: string | null
  is_favorite: boolean
  is_archived: boolean
  last_met_at: string | null
  last_met_location: string | null
  created_at: string
  updated_at: string
}

export interface PersonPhoto {
  id: string
  owner_id: string
  person_id: string
  storage_path: string
  caption: string | null
  is_primary: boolean
  created_at: string
}

export type SocialPlatform = 'instagram' | 'linkedin' | 'website' | 'portfolio' | 'custom'

export interface PersonLink {
  id: string
  owner_id: string
  person_id: string
  platform: SocialPlatform | string
  label: string | null
  url: string
  created_at: string
}

export interface Meeting {
  id: string
  owner_id: string
  person_id: string
  met_at: string
  location_name: string
  location_address: string | null
  google_place_id: string | null
  latitude: number | null
  longitude: number | null
  event_name: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface MeetingWithPerson extends Meeting {
  people?: Pick<Person, 'id' | 'full_name' | 'nickname' | 'main_photo_path'> | null
}

export interface ConversationNote {
  id: string
  owner_id: string
  person_id: string
  title: string | null
  notes: string
  memorable_quote: string | null
  topics: string[]
  follow_up_at: string | null
  follow_up_done: boolean
  created_at: string
  updated_at: string
}

export type PreferenceCategory = 'food' | 'color' | 'hobby' | 'interest' | 'custom'

export interface PersonPreference {
  id: string
  owner_id: string
  person_id: string
  category: PreferenceCategory | string
  label: string
  value: string
  created_at: string
}

export type ImportantDateType = 'birthday' | 'first_meeting' | 'anniversary' | 'custom'

export interface ImportantDate {
  id: string
  owner_id: string
  person_id: string
  date_type: ImportantDateType | string
  label: string
  date_value: string
  recurring: boolean
  remind_days_before: number
  notes: string | null
  created_at: string
}

export interface ImportantDateWithPerson extends ImportantDate {
  people?: Pick<Person, 'id' | 'full_name' | 'nickname' | 'main_photo_path'> | null
}

export interface Memory {
  id: string
  owner_id: string
  person_id: string
  meeting_id: string | null
  title: string
  description: string | null
  memory_date: string
  location_name: string | null
  location_address: string | null
  latitude: number | null
  longitude: number | null
  photo_path: string | null
  created_at: string
  updated_at: string
}

export interface MemoryWithPerson extends Memory {
  people?: Pick<Person, 'id' | 'full_name' | 'nickname' | 'main_photo_path'> | null
}

export interface SearchResult {
  person_id: string
  full_name: string
  nickname: string | null
  short_description: string | null
  main_photo_path: string | null
  tags: string[]
  physical_traits: string[]
  last_met_at: string | null
  last_met_location: string | null
  is_favorite: boolean
  matched_fields: string[]
  matched_snippet: string | null
  rank: number
}

export interface PersonFullDetails {
  person: Person
  photos: PersonPhoto[]
  links: PersonLink[]
  meetings: Meeting[]
  conversationNotes: ConversationNote[]
  preferences: PersonPreference[]
  importantDates: ImportantDate[]
  memories: Memory[]
}

export interface PlaceSelection {
  location_name: string
  location_address: string | null
  google_place_id: string | null
  latitude: number | null
  longitude: number | null
}
