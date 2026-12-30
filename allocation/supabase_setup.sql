-- Vegan filter study: the study database (study.html, version 2)
--   Part 1: balanced block allocation (vf_allocate)
--   Part 2: backup of the data sent to the Zoho survey (vf_save)
--
-- Run this once in the Supabase SQL editor (Dashboard > SQL Editor > New query > paste > Run).
-- It is safe to run again: it only creates what is missing and replaces the functions. No data are deleted.
--
-- Part 1: what it does
--   * 72 configurations = 6 store orders x 6 shopping-list orders x 2 groups (A = vegan labels, B = vegan category).
--   * Configurations are handed out in blocks: each block is an independent random shuffle of all 72,
--     given to participants in arrival order. When a block is used up, the next one is shuffled.
--   * One locked transaction per call: the pool's counter row is locked (SELECT ... FOR UPDATE), so two
--     participants arriving at the same moment can never receive the same slot.
--   * No participant identifier is stored. The browser asks for a slot only after the participant agrees to
--     take part, with a random code (token) that is not linked to the Prolific ID. A reload in the same browser
--     keeps the slot (the browser remembers it).
--   * Two separate pools: 'live' (real Prolific participants) and 'test' (everything else). Tests never
--     touch the live counter or live blocks.
--   * Finished check: at the end of the third store the browser marks its slot as finished (vf_finish). A slot
--     that is not finished within 40 minutes is cleared and handed to the next participant, so blocks are
--     filled by participants who finished.
--   * The website can only call public.vf_allocate(). The tables live in a schema the web API does not
--     expose, have row-level security on and no policies, and the web roles have no rights on them.

create schema if not exists vf_alloc;
revoke all on schema vf_alloc from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema vf_alloc from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on schema vf_alloc from authenticated';
  end if;
end $$;

-- The 72 configurations. store_order: c = regular store, f = vegan filter, a = labels or category.
-- list_order: which shopping list (1, 2, 3) is used in the 1st, 2nd and 3rd store.
create table if not exists vf_alloc.configs (
  config_id   smallint primary key check (config_id between 1 and 72),
  grp         text not null check (grp in ('A', 'B')),
  store_order text not null check (store_order in ('cfa', 'caf', 'fca', 'fac', 'acf', 'afc')),
  list_order  text not null check (list_order in ('123', '132', '213', '231', '312', '321')),
  unique (grp, store_order, list_order)
);

insert into vf_alloc.configs (config_id, grp, store_order, list_order)
select (row_number() over (order by g.grp, s.ord, l.ord))::smallint, g.grp, s.ord, l.ord
from (values ('A'), ('B')) as g (grp)
cross join (values ('cfa'), ('caf'), ('fca'), ('fac'), ('acf'), ('afc')) as s (ord)
cross join (values ('123'), ('132'), ('213'), ('231'), ('312'), ('321')) as l (ord)
on conflict do nothing;

-- One counter per pool: the next sequence number to hand out.
create table if not exists vf_alloc.counters (
  pool     text primary key check (pool in ('live', 'test')),
  next_seq bigint not null default 1 check (next_seq >= 1)
);

insert into vf_alloc.counters (pool) values ('live'), ('test') on conflict do nothing;

-- The shuffled blocks: slot 1..72 of block n holds one configuration; each configuration once per block.
create table if not exists vf_alloc.blocks (
  pool       text not null references vf_alloc.counters (pool),
  block_no   integer not null check (block_no >= 1),
  slot       smallint not null check (slot between 1 and 72),
  config_id  smallint not null references vf_alloc.configs (config_id),
  created_at timestamptz not null default now(),
  primary key (pool, block_no, slot),
  unique (pool, block_no, config_id)
);

-- One row per handed-out slot (pool + seq). No participant identifier is stored: the browser makes a random code
-- (token, a UUID) when the participant agrees to take part, and uses it only to collect its configuration and,
-- at the end of the third store, to mark the slot as finished. The token is not linked to the Prolific ID.
--   state 'open'  = handed out, the participant has not finished the simulation yet
--   state 'done'  = the participant finished the simulation (vf_finish)
--   state 'free'  = handed out but not finished within 40 minutes: the entry is cleared (token and times
--                   removed) and the slot goes to the next participant, so every block of 72 is filled by
--                   participants who finished. A late finisher whose slot was already given away is not
--                   counted again (vf_finish answers finished = false).
create table if not exists vf_alloc.allocations (
  pool        text not null references vf_alloc.counters (pool),
  seq         bigint not null check (seq >= 1),
  block_no    integer not null,
  slot        smallint not null,
  config_id   smallint not null references vf_alloc.configs (config_id),
  token       text check (token ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  state       text not null default 'open' check (state in ('open', 'done', 'free')),
  assigned_at timestamptz default now(),
  finished_at timestamptz,
  reuses      integer not null default 0,
  primary key (pool, seq),
  unique (pool, token),
  foreign key (pool, block_no, slot) references vf_alloc.blocks (pool, block_no, slot)
);

-- Upgrade from the earlier version, which kept a coded Prolific ID (pid_hash) per participant: the coded IDs
-- are deleted, and the slots handed out so far are kept as finished ('done').
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'vf_alloc' and table_name = 'allocations' and column_name = 'pid_hash') then
    alter table vf_alloc.allocations drop constraint if exists allocations_pkey;
    alter table vf_alloc.allocations drop constraint if exists allocations_pool_seq_key;
    alter table vf_alloc.allocations drop column pid_hash;
    alter table vf_alloc.allocations drop column if exists last_seen_at;
    alter table vf_alloc.allocations drop column if exists visits;
    alter table vf_alloc.allocations add column token text
      check (token ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');
    alter table vf_alloc.allocations add column state text not null default 'done'
      check (state in ('open', 'done', 'free'));
    alter table vf_alloc.allocations alter column state set default 'open';
    alter table vf_alloc.allocations add column assigned_at timestamptz;
    update vf_alloc.allocations set assigned_at = created_at;
    alter table vf_alloc.allocations alter column assigned_at set default now();
    alter table vf_alloc.allocations drop column created_at;
    alter table vf_alloc.allocations add column finished_at timestamptz;
    alter table vf_alloc.allocations add column reuses integer not null default 0;
    alter table vf_alloc.allocations add primary key (pool, seq);
    alter table vf_alloc.allocations add constraint allocations_pool_token_key unique (pool, token);
  end if;
end $$;

drop function if exists public.vf_allocate(text, text);

alter table vf_alloc.configs     enable row level security;
alter table vf_alloc.counters    enable row level security;
alter table vf_alloc.blocks      enable row level security;
alter table vf_alloc.allocations enable row level security;

revoke all on all tables in schema vf_alloc from public;

-- Clears unfinished entries older than 40 minutes (state 'free'). Called by vf_allocate and vf_status
-- (the daily keep-awake job), not by the website directly.
create or replace function vf_alloc.cleanup()
returns integer
language sql
security definer
set search_path = ''
as $$
  with c as (
    update vf_alloc.allocations
    set state = 'free', token = null, assigned_at = null
    where state = 'open' and assigned_at < now() - interval '40 minutes'
    returning 1)
  select count(*)::integer from c;
$$;
revoke all on function vf_alloc.cleanup() from public;

-- The website's entry point: called once the participant has agreed to take part.
create or replace function public.vf_allocate(p_token text, p_pool text default 'live')
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seq   bigint;
  v_block integer;
  v_slot  smallint;
  v_row   record;
  v_new   boolean := true;
begin
  if p_pool is null or p_pool not in ('live', 'test') then
    raise exception 'invalid pool' using errcode = '22023';
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'invalid token' using errcode = '22023';
  end if;

  -- Lock this pool's counter row until the transaction ends: allocations in a pool happen one at a time.
  select c.next_seq into v_seq
  from vf_alloc.counters as c
  where c.pool = p_pool
  for update;
  if not found then
    raise exception 'allocation pool % is not set up', p_pool using errcode = '55000';
  end if;

  -- The same browser asking again (e.g. the answer was lost on the way): the same slot, nothing changes.
  select a.seq, a.block_no, a.slot, a.config_id into v_row
  from vf_alloc.allocations as a
  where a.pool = p_pool and a.token = p_token;
  if found then
    v_new := false;
  else
    perform vf_alloc.cleanup();
    -- A cleared slot (not finished within 40 minutes) goes to this participant, earliest first.
    select a.seq, a.block_no, a.slot, a.config_id into v_row
    from vf_alloc.allocations as a
    where a.pool = p_pool and a.state = 'free'
    order by a.seq
    limit 1;
    if found then
      update vf_alloc.allocations
      set token = p_token, state = 'open', assigned_at = now(), finished_at = null, reuses = reuses + 1
      where pool = p_pool and seq = v_row.seq;
    else
      v_block := ((v_seq - 1) / 72)::integer + 1;
      v_slot  := ((v_seq - 1) % 72)::smallint + 1;
      -- First participant of a new block: shuffle all 72 configurations into it (gen_random_uuid() is a
      -- cryptographically strong random source, so ordering by it is a uniform random permutation).
      if not exists (
        select 1 from vf_alloc.blocks as b where b.pool = p_pool and b.block_no = v_block
      ) then
        insert into vf_alloc.blocks (pool, block_no, slot, config_id)
        select p_pool, v_block, (row_number() over (order by gen_random_uuid()))::smallint, k.config_id
        from vf_alloc.configs as k;
      end if;
      insert into vf_alloc.allocations (pool, seq, block_no, slot, config_id, token)
      select p_pool, v_seq, v_block, v_slot, b.config_id, p_token
      from vf_alloc.blocks as b
      where b.pool = p_pool and b.block_no = v_block and b.slot = v_slot
      returning seq, block_no, slot, config_id into v_row;
      if not found then
        raise exception 'block % slot % is missing', v_block, v_slot using errcode = '55000';
      end if;
      update vf_alloc.counters set next_seq = v_seq + 1 where pool = p_pool;
    end if;
  end if;

  return (select json_build_object(
           'pool', p_pool, 'seq', v_row.seq, 'block', v_row.block_no, 'slot', v_row.slot,
           'config', k.config_id, 'group', k.grp, 'store_order', k.store_order,
           'list_order', k.list_order, 'returning', not v_new)
         from vf_alloc.configs as k where k.config_id = v_row.config_id);
end;
$$;

-- Called by the website when the participant finishes the third store.
create or replace function public.vf_finish(p_token text, p_pool text default 'live')
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state text;
begin
  if p_pool is null or p_pool not in ('live', 'test') then
    raise exception 'invalid pool' using errcode = '22023';
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'invalid token' using errcode = '22023';
  end if;
  update vf_alloc.allocations
  set state = 'done', finished_at = coalesce(finished_at, now())
  where pool = p_pool and token = p_token and state in ('open', 'done')
  returning state into v_state;
  return json_build_object('ok', true, 'finished', v_state is not null);
end;
$$;

revoke all on function public.vf_allocate(text, text) from public;
revoke all on function public.vf_finish(text, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'grant execute on function public.vf_allocate(text, text) to anon';
    execute 'grant execute on function public.vf_finish(text, text) to anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function public.vf_allocate(text, text) to authenticated';
    execute 'grant execute on function public.vf_finish(text, text) to authenticated';
  end if;
end $$;

-- ======================================================================================================
-- Part 2: backup of the data sent to the Zoho survey
--
-- Why: the website passes the study data to Zoho in the survey link. If that link loses its parameters on
-- the way (or a survey is missing its hidden variables), the data would be gone. So the website also saves a
-- copy here: after each store, when the end screen appears, and when the participant leaves for the survey.
--
-- Privacy
--   * The Prolific ID and Prolific session ID are never stored. The browser sends SHA-256 hashes of them
--     ('vfstudy:' + ID, the same coding as the allocation). A hash can be matched to a Prolific ID only by
--     someone who already has that ID (e.g. you, from the Prolific export). vf_save() refuses any record that
--     contains a raw PROLIFIC_PID or SESSION_ID field.
--   * No IP address, browser details or location are stored in these tables.
--   * The website can only ADD records, through public.vf_save(). It cannot read, change or delete anything:
--     the table lives in a schema the web API does not expose, has row-level security on and no policies,
--     and the web roles have no rights on it. Only you (the Supabase dashboard) can read it.
--   * Limits against misuse: at most 40 records per session, 3,000 per hour in total, 16 kB per record.
--
-- Reading the data: see allocation/monitoring.sql, section B (latest record per participant, as CSV with the
-- same column names as Zoho).

create schema if not exists vf_data;
revoke all on schema vf_data from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema vf_data from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on schema vf_data from authenticated';
  end if;
end $$;

-- One row per save. Each row holds everything known at that moment, so the latest row of a session is complete.
create table if not exists vf_data.saves (
  id           bigint generated always as identity primary key,
  received_at  timestamptz not null default now(),         -- server time (UTC) when the record arrived
  client_at    timestamptz,                                 -- the participant's clock when it was sent
  session_id   uuid not null,                               -- random ID of one study session (one browser)
  pool         text not null check (pool in ('live', 'test')),
  pid_hash     text not null check (pid_hash ~ '^[0-9a-f]{64}$'),           -- SHA-256 of 'vfstudy:' + Prolific ID
  session_hash text check (session_hash is null or session_hash ~ '^[0-9a-f]{64}$'), -- same for Prolific session ID
  stage        text not null check (stage in ('store1', 'store2', 'store3', 'done', 'survey')),
  survey       text,                                        -- survey link (without parameters) the data are for
  settings     jsonb,                                       -- {"listClick": 0/1, "guide": 0/1} for this session
  data         jsonb not null                               -- the survey link's parameters (without the two IDs)
);
create index if not exists saves_session_idx  on vf_data.saves (session_id, id);
create index if not exists saves_pid_idx      on vf_data.saves (pid_hash);
create index if not exists saves_received_idx on vf_data.saves (received_at);

alter table vf_data.saves enable row level security;
revoke all on all tables in schema vf_data from public;

-- The only entry point for the website: add one record.
create or replace function public.vf_save(p_save jsonb)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_data jsonb := p_save -> 'data';
  v_id   bigint;
  v_at   timestamptz;
begin
  if p_save is null or jsonb_typeof(p_save) <> 'object' or octet_length(p_save::text) > 16000 then
    raise exception 'invalid record' using errcode = '22023';
  end if;
  if coalesce(p_save ->> 'pool', '') not in ('live', 'test') then
    raise exception 'invalid pool' using errcode = '22023';
  end if;
  if coalesce(p_save ->> 'pid_hash', '') !~ '^[0-9a-f]{64}$'
     or (p_save ? 'session_hash' and jsonb_typeof(p_save -> 'session_hash') <> 'null'
         and coalesce(p_save ->> 'session_hash', '') !~ '^[0-9a-f]{64}$') then
    raise exception 'invalid participant key' using errcode = '22023';
  end if;
  if coalesce(p_save ->> 'session', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'invalid session' using errcode = '22023';
  end if;
  if coalesce(p_save ->> 'stage', '') not in ('store1', 'store2', 'store3', 'done', 'survey') then
    raise exception 'invalid stage' using errcode = '22023';
  end if;
  -- the data: an object of at most 80 plain values; never a raw Prolific ID
  if v_data is null or jsonb_typeof(v_data) <> 'object'
     or (select count(*) from jsonb_object_keys(v_data)) > 80
     or exists (select 1 from jsonb_each(v_data) e
                where jsonb_typeof(e.value) not in ('string', 'number', 'null') or length(e.key) > 40)
     or v_data ?| array['PROLIFIC_PID', 'SESSION_ID', 'pid', 'prolific_pid'] then
    raise exception 'invalid data' using errcode = '22023';
  end if;
  if p_save ? 'settings' and jsonb_typeof(p_save -> 'settings') not in ('object', 'null') then
    raise exception 'invalid settings' using errcode = '22023';
  end if;
  if length(coalesce(p_save ->> 'survey', '')) > 500 then
    raise exception 'invalid survey link' using errcode = '22023';
  end if;
  begin
    v_at := (p_save ->> 'client_at')::timestamptz;
  exception when others then
    v_at := null;
  end;

  if (select count(*) from vf_data.saves s where s.session_id = (p_save ->> 'session')::uuid) >= 40 then
    raise exception 'too many records for this session' using errcode = '54000';
  end if;
  if (select count(*) from vf_data.saves s where s.received_at > now() - interval '1 hour') >= 3000 then
    raise exception 'too many records' using errcode = '54000';
  end if;

  insert into vf_data.saves (client_at, session_id, pool, pid_hash, session_hash, stage, survey, settings, data)
  values (v_at, (p_save ->> 'session')::uuid, p_save ->> 'pool', p_save ->> 'pid_hash',
          nullif(p_save ->> 'session_hash', ''), p_save ->> 'stage', nullif(p_save ->> 'survey', ''),
          case when jsonb_typeof(p_save -> 'settings') = 'object' then p_save -> 'settings' end, v_data)
  returning id into v_id;
  return json_build_object('ok', true, 'id', v_id);
end;
$$;

revoke all on function public.vf_save(jsonb) from public;

-- For the settings page's "Check database" button: says which parts are set up. Reveals no data.
drop function if exists public.vf_status();
create function public.vf_status()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cleared integer;
begin
  v_cleared := vf_alloc.cleanup(); -- the daily keep-awake job also clears unfinished entries older than 40 minutes
  return json_build_object(
    'ok', true,
    'allocation', to_regprocedure('public.vf_allocate(text,text)') is not null,
    'finish', to_regprocedure('public.vf_finish(text,text)') is not null,
    'backup', to_regprocedure('public.vf_save(jsonb)') is not null,
    'cleared', v_cleared);
end;
$$;

revoke all on function public.vf_status() from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'grant execute on function public.vf_save(jsonb) to anon';
    execute 'grant execute on function public.vf_status() to anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function public.vf_save(jsonb) to authenticated';
    execute 'grant execute on function public.vf_status() to authenticated';
  end if;
end $$;

-- For you (dashboard / SQL editor only; not reachable from the website):
-- the latest record of each session, and the same with one column per survey variable (Zoho names).
create or replace view vf_data.latest as
select distinct on (session_id) *
from vf_data.saves
order by session_id, id desc;

create or replace view vf_data.export as
select l.received_at, l.client_at, l.stage, l.pool, l.session_id, l.pid_hash, l.session_hash, l.survey,
       l.settings ->> 'listClick' as setting_list_click, l.settings ->> 'guide' as setting_guide,
       d."STUDY_ID", d."group", d.alt, d."order", d.lang, d.total, d.c_list, d.c_pos, d.c_time, d.c_clicks, d.c_pages, d.c_search, d.c_feature, d.c_items, d.c_found, d.c_nonvegan, d.c_offlist, d.c_ease, d.c_choice, d.c_cart, d.c_paused, d.f_list, d.f_pos, d.f_time, d.f_clicks, d.f_pages, d.f_search, d.f_feature, d.f_items, d.f_found, d.f_nonvegan, d.f_offlist, d.f_ease, d.f_choice, d.f_cart, d.a_list, d.a_pos, d.a_time, d.a_clicks, d.a_pages, d.a_search, d.a_feature, d.a_items, d.a_found, d.a_nonvegan, d.a_offlist, d.a_ease, d.a_choice, d.a_cart, d.alloc, d.seq
from vf_data.latest as l,
  jsonb_to_record(l.data) as d (
    "STUDY_ID" text,
    "group" text,
    alt text,
    "order" text,
    lang text,
    total text,
    c_list text,
    c_pos text,
    c_time text,
    c_clicks text,
    c_pages text,
    c_search text,
    c_feature text,
    c_items text,
    c_found text,
    c_nonvegan text,
    c_offlist text,
    c_ease text,
    c_choice text,
    c_cart text,
    c_paused text,
    f_list text,
    f_pos text,
    f_time text,
    f_clicks text,
    f_pages text,
    f_search text,
    f_feature text,
    f_items text,
    f_found text,
    f_nonvegan text,
    f_offlist text,
    f_ease text,
    f_choice text,
    f_cart text,
    a_list text,
    a_pos text,
    a_time text,
    a_clicks text,
    a_pages text,
    a_search text,
    a_feature text,
    a_items text,
    a_found text,
    a_nonvegan text,
    a_offlist text,
    a_ease text,
    a_choice text,
    a_cart text,
    alloc text,
    seq text
  );

revoke all on all tables in schema vf_data from public;

-- Ask the Supabase web API to pick up the new functions straight away.
notify pgrst, 'reload schema';
