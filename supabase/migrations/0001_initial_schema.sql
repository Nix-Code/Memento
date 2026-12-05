-- Memento Personal CRM & Memory Directory
-- Migration 0001: Core Tables, Foreign Keys, Triggers, and Row Level Security

-- Enable required extensions
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_path text,
  timezone text not null default 'UTC',
  privacy_hide_sensitive_traits boolean not null default false,
  google_calendar_connected boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 2. People
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  nickname text,
  short_description text,
  physical_traits text[] not null default '{}',
  tags text[] not null default '{}',
  main_photo_path text,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  last_met_at date,
  last_met_location text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_people_owner_id on public.people(owner_id);
create index if not exists idx_people_owner_archived_fav on public.people(owner_id, is_archived, is_favorite);
create index if not exists idx_people_tags_gin on public.people using gin(tags);
create index if not exists idx_people_traits_gin on public.people using gin(physical_traits);

create trigger people_set_updated_at
before update on public.people
for each row execute function public.set_updated_at();

-- 3. Person Photos
create table if not exists public.person_photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  storage_path text not null,
  caption text,
  is_primary boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_person_photos_owner_person on public.person_photos(owner_id, person_id);

-- 4. Person Links
create table if not exists public.person_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  platform text not null,
  label text,
  url text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_person_links_owner_person on public.person_links(owner_id, person_id);

-- 5. Meetings
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  met_at date not null,
  location_name text not null,
  location_address text,
  google_place_id text,
  latitude double precision,
  longitude double precision,
  event_name text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_meetings_owner_person on public.meetings(owner_id, person_id);
create index if not exists idx_meetings_owner_date on public.meetings(owner_id, met_at desc);

create trigger meetings_set_updated_at
before update on public.meetings
for each row execute function public.set_updated_at();

-- Keep people.last_met_at and people.last_met_location synced when meetings change
create or replace function public.sync_person_last_meeting()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_person_id uuid;
  latest_meeting record;
begin
  target_person_id := coalesce(new.person_id, old.person_id);

  select met_at, location_name
  into latest_meeting
  from public.meetings
  where person_id = target_person_id
  order by met_at desc, created_at desc
  limit 1;

  update public.people
  set
    last_met_at = latest_meeting.met_at,
    last_met_location = latest_meeting.location_name
  where id = target_person_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists meetings_sync_person on public.meetings;
create trigger meetings_sync_person
after insert or update or delete on public.meetings
for each row execute function public.sync_person_last_meeting();

-- 6. Conversation Notes
create table if not exists public.conversation_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  title text,
  notes text not null,
  memorable_quote text,
  topics text[] not null default '{}',
  follow_up_at date,
  follow_up_done boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_conversation_notes_owner_person on public.conversation_notes(owner_id, person_id);
create index if not exists idx_conversation_notes_followup on public.conversation_notes(owner_id, follow_up_done, follow_up_at);

create trigger conversation_notes_set_updated_at
before update on public.conversation_notes
for each row execute function public.set_updated_at();

-- 7. Person Preferences
create table if not exists public.person_preferences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  category text not null default 'custom',
  label text not null,
  value text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_person_preferences_owner_person on public.person_preferences(owner_id, person_id);

-- 8. Important Dates
create table if not exists public.important_dates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  date_type text not null default 'custom',
  label text not null,
  date_value date not null,
  recurring boolean not null default true,
  remind_days_before integer not null default 7,
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_important_dates_owner_person on public.important_dates(owner_id, person_id);
create index if not exists idx_important_dates_owner_date on public.important_dates(owner_id, date_value);

-- 9. Memories
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  meeting_id uuid references public.meetings(id) on delete set null,
  title text not null,
  description text,
  memory_date date not null,
  location_name text,
  location_address text,
  latitude double precision,
  longitude double precision,
  photo_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_memories_owner_person on public.memories(owner_id, person_id);
create index if not exists idx_memories_owner_date on public.memories(owner_id, memory_date desc);

create trigger memories_set_updated_at
before update on public.memories
for each row execute function public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.people enable row level security;
alter table public.person_photos enable row level security;
alter table public.person_links enable row level security;
alter table public.meetings enable row level security;
alter table public.conversation_notes enable row level security;
alter table public.person_preferences enable row level security;
alter table public.important_dates enable row level security;
alter table public.memories enable row level security;

-- Profiles policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- People policies
create policy "Users can select own people"
  on public.people for select
  using (auth.uid() = owner_id);

create policy "Users can insert own people"
  on public.people for insert
  with check (auth.uid() = owner_id);

create policy "Users can update own people"
  on public.people for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own people"
  on public.people for delete
  using (auth.uid() = owner_id);

-- Helper macro pattern for child tables (verify both owner_id and person ownership)
create policy "Users can select own person_photos"
  on public.person_photos for select
  using (auth.uid() = owner_id);

create policy "Users can insert own person_photos"
  on public.person_photos for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own person_photos"
  on public.person_photos for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own person_photos"
  on public.person_photos for delete
  using (auth.uid() = owner_id);

-- person_links
create policy "Users can select own person_links"
  on public.person_links for select
  using (auth.uid() = owner_id);

create policy "Users can insert own person_links"
  on public.person_links for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own person_links"
  on public.person_links for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own person_links"
  on public.person_links for delete
  using (auth.uid() = owner_id);

-- meetings
create policy "Users can select own meetings"
  on public.meetings for select
  using (auth.uid() = owner_id);

create policy "Users can insert own meetings"
  on public.meetings for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own meetings"
  on public.meetings for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own meetings"
  on public.meetings for delete
  using (auth.uid() = owner_id);

-- conversation_notes
create policy "Users can select own conversation_notes"
  on public.conversation_notes for select
  using (auth.uid() = owner_id);

create policy "Users can insert own conversation_notes"
  on public.conversation_notes for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own conversation_notes"
  on public.conversation_notes for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own conversation_notes"
  on public.conversation_notes for delete
  using (auth.uid() = owner_id);

-- person_preferences
create policy "Users can select own person_preferences"
  on public.person_preferences for select
  using (auth.uid() = owner_id);

create policy "Users can insert own person_preferences"
  on public.person_preferences for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own person_preferences"
  on public.person_preferences for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own person_preferences"
  on public.person_preferences for delete
  using (auth.uid() = owner_id);

-- important_dates
create policy "Users can select own important_dates"
  on public.important_dates for select
  using (auth.uid() = owner_id);

create policy "Users can insert own important_dates"
  on public.important_dates for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own important_dates"
  on public.important_dates for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own important_dates"
  on public.important_dates for delete
  using (auth.uid() = owner_id);

-- memories
create policy "Users can select own memories"
  on public.memories for select
  using (auth.uid() = owner_id);

create policy "Users can insert own memories"
  on public.memories for insert
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.people p where p.id = person_id and p.owner_id = auth.uid())
  );

create policy "Users can update own memories"
  on public.memories for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can delete own memories"
  on public.memories for delete
  using (auth.uid() = owner_id);
