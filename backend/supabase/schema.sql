create type mood_kind as enum ('joy','calm','sad','angry','anxious','love','tired');

create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  theme        text not null default 'dawn' check (theme in ('dawn','dusk','midnight','glasshouse')),
  created_at   timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mood       mood_kind not null,
  intensity  smallint not null default 3 check (intensity between 1 and 5),
  note       text check (char_length(note) <= 1000),
  image_path text,
  plot_x     real not null default random(),
  planted_at timestamptz not null default now()
);
create index entries_user_time on public.entries (user_id, planted_at desc);

alter table public.profiles enable row level security;
alter table public.entries  enable row level security;

create policy "own profile read"   on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid());
create policy "own entries read"   on public.entries  for select using (user_id = auth.uid());
create policy "own entries insert" on public.entries  for insert with check (user_id = auth.uid());
create policy "own entries update" on public.entries  for update using (user_id = auth.uid());
create policy "own entries delete" on public.entries  for delete using (user_id = auth.uid());

create function public.plant_mood(p_mood mood_kind, p_intensity smallint, p_note text default null, p_image_path text default null)
returns public.entries language sql security invoker as $$
  insert into public.entries (mood, intensity, note, image_path)
  values (p_mood, p_intensity, nullif(trim(p_note),''), p_image_path)
  returning *;
$$;

create function public.current_streak() returns int language sql stable security invoker as $$
  with days as (select distinct (planted_at at time zone 'utc')::date d from public.entries where user_id = auth.uid()),
  runs as (select d, d - (row_number() over (order by d))::int g from days)
  select coalesce((select count(*)::int from runs
     where g = (select g from runs order by d desc limit 1)
       and (select max(d) from days) >= (now() at time zone 'utc')::date - 1), 0);
$$;

create function public.garden_summary() returns jsonb language sql stable security invoker as $$
  select jsonb_build_object(
    'total',    (select count(*) from public.entries where user_id = auth.uid()),
    'streak',   public.current_streak(),
    'dominant', (select mood from public.entries where user_id = auth.uid()
                 and planted_at > now() - interval '30 days'
                 group by mood order by count(*) desc limit 1),
    'by_mood',  coalesce((select jsonb_object_agg(mood, n) from
                 (select mood, count(*) n from public.entries where user_id = auth.uid() group by mood) t), '{}'::jsonb)
  );
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garden-photos','garden-photos', false, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

create policy "photos read own"   on storage.objects for select
  using (bucket_id = 'garden-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos upload own" on storage.objects for insert
  with check (bucket_id = 'garden-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own" on storage.objects for delete
  using (bucket_id = 'garden-photos' and (storage.foldername(name))[1] = auth.uid()::text);
