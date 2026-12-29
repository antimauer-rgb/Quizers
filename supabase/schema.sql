-- Quizers: run once in Supabase Dashboard -> SQL Editor. Safe to re-run.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  created_at timestamptz not null default now()
);

create table if not exists public.game_results (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category text not null check (category ~ '^[a-z]{2,20}$'),
  level smallint not null check (level between 0 and 3),
  score integer not null check (score between 0 and 1500),
  correct smallint not null check (correct between 0 and 10),
  total smallint not null check (total = 10),
  created_at timestamptz not null default now(),
  -- 100 points per correct answer plus at most 50 for speed.
  constraint score_matches_correct check (score between correct * 100 and correct * 150)
);

create index if not exists game_results_user_idx on public.game_results (user_id, created_at desc);
create index if not exists game_results_board_idx on public.game_results (category, level, user_id, score desc);

-- Path of the picture in the "avatars" bucket: always inside the player's own folder.
alter table public.profiles add column if not exists avatar text;
alter table public.profiles drop constraint if exists own_avatar;
alter table public.profiles add constraint own_avatar check (avatar ~ ('^' || id::text || '/[0-9]{1,16}\.jpg$'));

alter table public.profiles enable row level security;
alter table public.game_results enable row level security;

drop policy if exists "own profile select" on public.profiles;
create policy "own profile select" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own results select" on public.game_results;
create policy "own results select" on public.game_results
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own results insert" on public.game_results;
create policy "own results insert" on public.game_results
  for insert to authenticated with check ((select auth.uid()) = user_id);

revoke all on public.profiles, public.game_results from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nickname, avatar) on public.profiles to authenticated;
grant select on public.game_results to authenticated;
grant insert (category, level, score, correct, total) on public.game_results to authenticated;

-- A profile is created for every new account (e-mail or Google).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  nick text;
begin
  -- The Google full name is deliberately not used: nicknames are shown in the ranking.
  nick := left(trim(coalesce(new.raw_user_meta_data ->> 'nickname', '')), 24);
  if char_length(nick) < 2 then nick := 'Player-' || left(new.id::text, 4); end if;
  insert into public.profiles (id, nickname) values (new.id, nick)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts created before this script was run.
insert into public.profiles (id, nickname)
select id, 'Player-' || left(id::text, 4) from auth.users
on conflict (id) do nothing;

-- Ranking: sum of each player's best score per category and level (no e-mails exposed).
drop function if exists public.leaderboard(text);
create function public.leaderboard(p_category text default null)
returns table (nickname text, points bigint, games bigint, is_me boolean, avatar text)
language sql stable security definer set search_path = '' as $$
  with best as (
    select r.user_id, r.category, r.level, max(r.score) as score, count(*) as games
    from public.game_results r
    where p_category is null or r.category = p_category
    group by r.user_id, r.category, r.level
  )
  select p.nickname, sum(b.score)::bigint, sum(b.games)::bigint, p.id = (select auth.uid()), p.avatar
  from best b
  join public.profiles p on p.id = b.user_id
  group by p.id, p.nickname, p.avatar
  order by 2 desc, 3 asc
  limit 50;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.leaderboard(text) from public, anon;
grant execute on function public.leaderboard(text) to authenticated;

-- Avatars: small JPEGs, readable by link, writable only in the owner's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 102400, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 102400, allowed_mime_types = array['image/jpeg'];

drop policy if exists "own avatar select" on storage.objects;
create policy "own avatar select" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own avatar insert" on storage.objects;
create policy "own avatar insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own avatar delete" on storage.objects;
create policy "own avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
