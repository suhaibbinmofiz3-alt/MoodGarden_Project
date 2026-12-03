alter table public.entries add column if not exists is_public boolean not null default false;
create index if not exists entries_public_time on public.entries (planted_at desc) where is_public;

create table if not exists public.reports (
  id         uuid primary key default gen_random_uuid(),
  entry_id   uuid not null references public.entries(id) on delete cascade,
  reporter   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason     text check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (entry_id, reporter)
);
alter table public.reports enable row level security;
create policy "own reports insert" on public.reports for insert with check (reporter = auth.uid());
create policy "own reports read"   on public.reports for select using (reporter = auth.uid());

drop function if exists public.plant_mood(mood_kind, smallint, text, text);
create function public.plant_mood(
  p_mood mood_kind, p_intensity smallint, p_note text default null,
  p_image_path text default null, p_public boolean default false
) returns public.entries language sql security invoker as $$
  insert into public.entries (mood, intensity, note, image_path, is_public)
  values (p_mood, p_intensity, nullif(trim(p_note),''), p_image_path, p_public)
  returning *;
$$;

create function public.public_feed(p_limit int default 50)
returns table (
  id uuid, mood mood_kind, intensity smallint, note text, image_path text,
  plot_x real, planted_at timestamptz, author text, mine boolean
) language sql stable security definer set search_path = public as $$
  select e.id, e.mood, e.intensity, e.note, e.image_path, e.plot_x, e.planted_at,
         coalesce(p.display_name, 'Gardener'), e.user_id = auth.uid()
  from public.entries e
  left join public.profiles p on p.id = e.user_id
  where e.is_public
    and auth.uid() is not null
    and not exists (select 1 from public.reports r where r.entry_id = e.id and r.reporter = auth.uid())
    and (select count(*) from public.reports r where r.entry_id = e.id) < 3
  order by e.planted_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

create function public.report_entry(p_entry uuid, p_reason text default null)
returns void language sql security definer set search_path = public as $$
  insert into public.reports (entry_id, reporter, reason)
  select e.id, auth.uid(), left(nullif(trim(p_reason), ''), 300)
  from public.entries e
  where e.id = p_entry and e.is_public and auth.uid() is not null
  on conflict (entry_id, reporter) do nothing;
$$;

create function public.is_public_photo(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.entries where image_path = p_path and is_public);
$$;

create policy "photos read public" on storage.objects for select to authenticated
  using (bucket_id = 'garden-photos' and public.is_public_photo(name));

revoke all on function public.public_feed(int), public.report_entry(uuid, text), public.is_public_photo(text) from public, anon;
grant execute on function public.public_feed(int), public.report_entry(uuid, text), public.is_public_photo(text) to authenticated;
