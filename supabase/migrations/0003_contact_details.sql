-- Memento Personal CRM & Memory Directory
-- Migration 0003: Contact Details (Mobile Number + Country Details, Home Address, Email ID)

-- 1. Add contact detail columns to people
alter table public.people
  add column if not exists email text,
  add column if not exists phone_country_code text,
  add column if not exists phone_country_name text,
  add column if not exists mobile_number text,
  add column if not exists home_address text,
  add column if not exists country text;

-- 2. Add contact detail columns to profiles (user's own profile)
alter table public.profiles
  add column if not exists phone_country_code text,
  add column if not exists phone_country_name text,
  add column if not exists mobile_number text,
  add column if not exists home_address text,
  add column if not exists country text;

-- 3. Update search_memento to index & match contact details (email, phone, country, address)
create or replace function public.search_memento(
  search_query text,
  include_archived boolean default false,
  result_limit integer default 25
)
returns table (
  person_id uuid,
  full_name text,
  nickname text,
  short_description text,
  main_photo_path text,
  tags text[],
  physical_traits text[],
  last_met_at date,
  last_met_location text,
  is_favorite boolean,
  matched_fields text[],
  matched_snippet text,
  rank real
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  cleaned text;
  tokens text[];
  or_tsquery_str text;
  tsq tsquery;
begin
  cleaned := trim(regexp_replace(coalesce(search_query, ''), '[^\w\s@.+_-]', ' ', 'g'));
  if cleaned = '' then
    return;
  end if;

  select array_agg(tok)
  into tokens
  from (
    select lower(w) as tok
    from unnest(regexp_split_to_array(cleaned, '\s+')) as w
    where length(w) > 1
      and lower(w) not in (
        'who', 'what', 'where', 'when', 'which', 'did', 'do', 'does',
        'i', 'me', 'my', 'we', 'met', 'meet', 'person', 'people', 'someone',
        'with', 'and', 'or', 'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for',
        'from', 'of', 'is', 'was', 'are', 'likes', 'like', 'has', 'have'
      )
  ) sub;

  if tokens is null or array_length(tokens, 1) is null then
    tokens := regexp_split_to_array(lower(cleaned), '\s+');
  end if;

  select string_agg(quote_literal(t) || ':*', ' | ')
  into or_tsquery_str
  from unnest(tokens) as t
  where length(t) > 0;

  if or_tsquery_str is null or or_tsquery_str = '' then
    return;
  end if;

  tsq := to_tsquery('english', or_tsquery_str);

  return query
  with person_docs as (
    select
      p.id,
      p.full_name,
      p.nickname,
      p.short_description,
      p.main_photo_path,
      p.tags,
      p.physical_traits,
      p.last_met_at,
      p.last_met_location,
      p.is_favorite,
      concat_ws(
        ' ',
        p.email,
        p.phone_country_code,
        p.phone_country_name,
        p.mobile_number,
        p.home_address,
        p.country
      ) as contact_text,
      coalesce((
        select string_agg(
          concat_ws(' ', m.location_name, m.location_address, m.event_name, m.notes, m.met_at::text),
          ' '
        )
        from public.meetings m
        where m.person_id = p.id and m.owner_id = auth.uid()
      ), '') as meetings_text,
      coalesce((
        select string_agg(
          concat_ws(' ', cn.title, cn.notes, cn.memorable_quote, array_to_string(cn.topics, ' ')),
          ' '
        )
        from public.conversation_notes cn
        where cn.person_id = p.id and cn.owner_id = auth.uid()
      ), '') as notes_text,
      coalesce((
        select string_agg(concat_ws(' ', pr.category, pr.label, pr.value), ' ')
        from public.person_preferences pr
        where pr.person_id = p.id and pr.owner_id = auth.uid()
      ), '') as prefs_text,
      coalesce((
        select string_agg(concat_ws(' ', idt.date_type, idt.label, idt.notes, idt.date_value::text), ' ')
        from public.important_dates idt
        where idt.person_id = p.id and idt.owner_id = auth.uid()
      ), '') as dates_text,
      coalesce((
        select string_agg(
          concat_ws(' ', mem.title, mem.description, mem.location_name, mem.memory_date::text),
          ' '
        )
        from public.memories mem
        where mem.person_id = p.id and mem.owner_id = auth.uid()
      ), '') as memories_text
    from public.people p
    where p.owner_id = auth.uid()
      and (include_archived or p.is_archived = false)
  ),
  scored as (
    select
      d.*,
      (
        setweight(to_tsvector('english', concat_ws(' ', d.full_name, d.nickname)), 'A') ||
        setweight(to_tsvector('english', concat_ws(' ', d.short_description, d.contact_text, array_to_string(d.physical_traits, ' '), array_to_string(d.tags, ' '))), 'B') ||
        setweight(to_tsvector('english', concat_ws(' ', d.prefs_text, d.meetings_text)), 'B') ||
        setweight(to_tsvector('english', concat_ws(' ', d.notes_text, d.memories_text, d.dates_text)), 'C')
      ) as doc_vector,
      concat_ws(
        ' | ',
        nullif(d.short_description, ''),
        nullif(d.contact_text, ''),
        nullif(array_to_string(d.physical_traits, ', '), ''),
        nullif(d.prefs_text, ''),
        nullif(d.meetings_text, ''),
        nullif(d.notes_text, ''),
        nullif(d.memories_text, '')
      ) as full_blob
    from person_docs d
  )
  select
    s.id as person_id,
    s.full_name,
    s.nickname,
    s.short_description,
    s.main_photo_path,
    s.tags,
    s.physical_traits,
    s.last_met_at,
    s.last_met_location,
    s.is_favorite,
    array_remove(array[
      case when to_tsvector('english', concat_ws(' ', s.full_name, s.nickname)) @@ tsq
             or s.full_name ilike '%' || cleaned || '%'
             or coalesce(s.nickname, '') ilike '%' || cleaned || '%' then 'Identity' end,
      case when to_tsvector('english', s.contact_text) @@ tsq
             or s.contact_text ilike '%' || cleaned || '%' then 'Contact' end,
      case when to_tsvector('english', array_to_string(s.physical_traits, ' ')) @@ tsq then 'Traits' end,
      case when to_tsvector('english', array_to_string(s.tags, ' ')) @@ tsq then 'Tags' end,
      case when to_tsvector('english', s.prefs_text) @@ tsq then 'Preferences' end,
      case when to_tsvector('english', s.meetings_text) @@ tsq then 'Meetings' end,
      case when to_tsvector('english', s.notes_text) @@ tsq then 'Conversations' end,
      case when to_tsvector('english', s.memories_text) @@ tsq then 'Memories' end,
      case when to_tsvector('english', s.dates_text) @@ tsq then 'Dates' end
    ], null) as matched_fields,
    left(
      coalesce(
        nullif(ts_headline('english', s.full_blob, tsq, 'MaxWords=18, MinWords=6, StartSel=**, StopSel=**'), ''),
        s.short_description
      ),
      180
    ) as matched_snippet,
    (
      ts_rank_cd(s.doc_vector, tsq)
      + case when s.full_name ilike '%' || cleaned || '%' then 1.5 else 0.0 end
      + case when s.contact_text ilike '%' || cleaned || '%' then 0.8 else 0.0 end
      + (
        select count(*)::real * 0.35
        from unnest(tokens) tok
        where s.full_blob ilike '%' || tok || '%' or s.full_name ilike '%' || tok || '%'
      )
    )::real as rank
  from scored s
  where
    s.doc_vector @@ tsq
    or s.full_name ilike '%' || cleaned || '%'
    or coalesce(s.nickname, '') ilike '%' || cleaned || '%'
    or s.contact_text ilike '%' || cleaned || '%'
    or exists (
      select 1
      from unnest(tokens) tok
      where s.full_blob ilike '%' || tok || '%'
    )
  order by rank desc, s.is_favorite desc, s.last_met_at desc nulls last
  limit greatest(1, least(result_limit, 100));
end;
$$;
