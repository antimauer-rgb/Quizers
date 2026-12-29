-- Online rooms: 1v1, 1v1v1, 1v1v1v1 and 2v2. Run after schema.sql.
-- Players never touch the tables directly, only the functions below.
-- Players are signed-in users or guests. A guest has no account: the browser keeps a secret
-- (p_guest), and the player id is a hash of it, so it can never equal a real user's id.

create table if not exists public.rooms (
  code text primary key,
  host uuid not null, -- player id, see player_id()
  size smallint not null check (size between 2 and 4),
  teams boolean not null default false,
  category text not null check (category ~ '^[a-z]{2,20}$'),
  level smallint not null check (level between 0 and 3),
  questions text[] not null check (cardinality(questions) = 10),
  created_at timestamptz not null default now(),
  starts_at timestamptz,
  next_code text,
  check (not teams or size = 4)
);
create index if not exists rooms_host_idx on public.rooms (host);
create index if not exists rooms_created_idx on public.rooms (created_at);

create table if not exists public.room_players (
  code text not null references public.rooms (code) on delete cascade,
  user_id uuid not null, -- player id, see player_id()
  nickname text check (char_length(nickname) between 2 and 24), -- guests only
  team smallint not null check (team between 1 and 4),
  joined_at timestamptz not null default clock_timestamp(),
  answered smallint not null default 0,
  correct smallint not null default 0,
  score integer not null default 0,
  primary key (code, user_id)
);
create index if not exists room_players_user_idx on public.room_players (user_id);

-- Upgrade of databases made before guests could play.
alter table public.rooms drop constraint if exists rooms_host_fkey;
alter table public.room_players drop constraint if exists room_players_user_id_fkey;
alter table public.room_players add column if not exists nickname text check (char_length(nickname) between 2 and 24);
drop function if exists public.room_json(public.rooms), public.seat_player(text, uuid, int),
  public.create_room(text, int, text[], int, boolean), public.join_room(text), public.room_state(text),
  public.switch_team(text), public.leave_room(text), public.report_progress(text, int, int, int), public.rematch(text, text[]);

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
revoke all on public.rooms, public.room_players from anon, authenticated;

-- The calling player: the signed-in user first, otherwise the guest with this secret.
create or replace function public.player_id(p_guest uuid)
returns uuid language sql stable set search_path = '' as $$
  select coalesce(auth.uid(), md5('guest:' || p_guest)::uuid);
$$;

-- A match ends when everyone answered everything, or 4 minutes after the start.
create or replace function public.room_json(r public.rooms, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'code', r.code, 'size', r.size, 'teams', r.teams, 'category', r.category, 'level', r.level, 'questions', r.questions,
    'status', case
      when r.starts_at is null then 'waiting'
      when bool_and(rp.answered = 10) or now() > r.starts_at + interval '4 minutes' then 'finished'
      else 'playing' end,
    'starts_in_ms', (extract(epoch from r.starts_at - now()) * 1000)::int,
    'next_code', r.next_code,
    'players', jsonb_agg(jsonb_build_object(
      'nickname', coalesce(p.nickname, rp.nickname, '?'), 'avatar', p.avatar, 'team', rp.team, 'is_me', rp.user_id = p_me,
      'answered', rp.answered, 'correct', rp.correct, 'score', rp.score) order by rp.joined_at))
  from public.room_players rp
  left join public.profiles p on p.id = rp.user_id
  where rp.code = r.code;
$$;

-- Internal: seats a player in a locked room and starts the match when the room is full.
create or replace function public.seat_player(p_code text, p_user uuid, p_nick text, p_team int default null)
returns public.rooms language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
  taken int;
  side int;
begin
  select * into r from public.rooms where code = p_code for update;
  if r.code is null then raise exception 'room_not_found'; end if;
  if exists (select 1 from public.room_players where code = p_code and user_id = p_user) then return r; end if;
  select count(*) into taken from public.room_players where code = p_code;
  if r.starts_at is not null or taken >= r.size then raise exception 'room_full'; end if;
  -- The wanted (or first) free side: 2 seats per team, otherwise 1 seat each.
  select s into side
  from generate_series(1, case when r.teams then 2 else r.size end) s
  where (select count(*) from public.room_players where code = p_code and team = s) < case when r.teams then 2 else 1 end
  order by (s = p_team) desc nulls last, (select count(*) from public.room_players where code = p_code and team = s), s
  limit 1;
  insert into public.room_players (code, user_id, team, nickname)
  values (p_code, p_user, side, case when auth.uid() is null then coalesce(nullif(left(trim(p_nick), 24), ''), 'Guest') end);
  if taken + 1 = r.size then
    update public.rooms set starts_at = now() + interval '5 seconds' where code = p_code returning * into r;
  end if;
  return r;
end;
$$;

create or replace function public.create_room(p_category text, p_level int, p_questions text[], p_size int, p_teams boolean,
  p_guest uuid default null, p_nick text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.player_id(p_guest);
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  new_code text;
  r public.rooms;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if (select count(distinct q) from unnest(p_questions) q where q ~ ('^' || p_category || '-[0-9]{1,4}$')) is distinct from 10 then
    raise exception 'bad_questions';
  end if;
  -- Guests need no account, so one cap for all of them keeps scripts from filling the table.
  if auth.uid() is null and (select count(*) from public.rooms where created_at > now() - interval '1 hour') >= 500 then
    raise exception 'too_many_rooms';
  end if;
  delete from public.rooms where created_at < now() - interval '1 day' or (host = me and starts_at is null);
  loop
    insert into public.rooms (code, host, size, teams, category, level, questions)
    values ((select string_agg(substr(letters, 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 5)),
            me, p_size, p_teams, p_category, p_level, p_questions)
    on conflict (code) do nothing
    returning code into new_code;
    exit when new_code is not null;
  end loop;
  -- Two statements on purpose: in one, room_json would not see the new player yet.
  r := public.seat_player(new_code, me, p_nick);
  return public.room_json(r, me);
end;
$$;

create or replace function public.join_room(p_code text, p_guest uuid default null, p_nick text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.player_id(p_guest);
  r public.rooms;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  r := public.seat_player(upper(p_code), me, p_nick);
  return public.room_json(r, me);
end;
$$;

create or replace function public.room_state(p_code text, p_guest uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  r public.rooms;
begin
  select * into r from public.rooms
  where code = p_code and exists (select 1 from public.room_players where code = p_code and user_id = public.player_id(p_guest));
  if r.code is null then raise exception 'room_not_found'; end if;
  return public.room_json(r, public.player_id(p_guest));
end;
$$;

-- 2v2 only, before the start: moves me to the other team if it has a free seat.
create or replace function public.switch_team(p_code text, p_guest uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
begin
  select * into r from public.rooms where code = p_code and teams and starts_at is null for update;
  if r.code is null then raise exception 'room_not_found'; end if;
  update public.room_players me set team = 3 - me.team
  where me.code = p_code and me.user_id = public.player_id(p_guest)
    and (select count(*) from public.room_players o where o.code = p_code and o.team = 3 - me.team) < 2;
  return public.room_state(p_code, p_guest);
end;
$$;

-- Leaving before the start frees the seat; when the host leaves, the room closes.
create or replace function public.leave_room(p_code text, p_guest uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
begin
  select * into r from public.rooms where code = p_code and starts_at is null for update;
  if r.code is null then return; end if;
  if r.host = public.player_id(p_guest) then delete from public.rooms where code = p_code;
  else delete from public.room_players where code = p_code and user_id = public.player_id(p_guest);
  end if;
end;
$$;

-- Sends the running total, so a lost request is repaired by the next one.
-- A signed-in player's finished match also counts in the ranking; guests have no place there.
create or replace function public.report_progress(p_code text, p_answered int, p_correct int, p_score int, p_guest uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_answered not between 0 and 10 or p_correct not between 0 and p_answered
     or p_score not between p_correct * 100 and p_correct * 150 then
    raise exception 'bad_progress';
  end if;
  with moved as (
    update public.room_players rp set answered = p_answered, correct = p_correct, score = p_score
    from public.rooms r
    where r.code = p_code and rp.code = p_code and rp.user_id = public.player_id(p_guest) and p_answered > rp.answered
      and now() between r.starts_at and r.starts_at + interval '4 minutes'
    returning r.category, r.level
  )
  -- The last answer happens once per player, so a finished match enters the ranking once.
  insert into public.game_results (user_id, category, level, score, correct, total)
  select auth.uid(), category, level, p_score, p_correct, 10
  from moved where p_answered = 10 and auth.uid() is not null;
  return public.room_state(p_code, p_guest);
end;
$$;

-- The first player to ask creates the new room, the others get the same room and keep their team.
create or replace function public.rematch(p_code text, p_questions text[], p_guest uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
  mine public.room_players;
  fresh jsonb;
begin
  select * into r from public.rooms where code = p_code for update;
  select * into mine from public.room_players where code = p_code and user_id = public.player_id(p_guest);
  if mine.code is null then raise exception 'room_not_found'; end if;
  if r.next_code is not null and exists (select 1 from public.rooms where code = r.next_code) then
    r := public.seat_player(r.next_code, mine.user_id, mine.nickname, mine.team);
    return public.room_json(r, mine.user_id);
  end if;
  fresh := public.create_room(r.category, r.level, p_questions, r.size, r.teams, p_guest, mine.nickname);
  update public.rooms set next_code = fresh ->> 'code' where code = p_code;
  if r.teams then update public.room_players set team = mine.team where code = fresh ->> 'code'; end if;
  return public.room_state(fresh ->> 'code', p_guest);
end;
$$;

revoke execute on function public.player_id(uuid), public.room_json(public.rooms, uuid), public.seat_player(text, uuid, text, int)
  from public, anon, authenticated;
revoke execute on function public.create_room(text, int, text[], int, boolean, uuid, text), public.join_room(text, uuid, text),
  public.room_state(text, uuid), public.switch_team(text, uuid), public.leave_room(text, uuid),
  public.report_progress(text, int, int, int, uuid), public.rematch(text, text[], uuid) from public;
grant execute on function public.create_room(text, int, text[], int, boolean, uuid, text), public.join_room(text, uuid, text),
  public.room_state(text, uuid), public.switch_team(text, uuid), public.leave_room(text, uuid),
  public.report_progress(text, int, int, int, uuid), public.rematch(text, text[], uuid) to anon, authenticated;
notify pgrst, 'reload schema';
