-- Vegan filter study: balanced block allocation (study.html, version 2)
--
-- Run this once in the Supabase SQL editor (Dashboard > SQL Editor > New query > paste > Run).
-- It is safe to run again: it only creates what is missing and replaces the function.
--
-- What it does
--   * 72 configurations = 6 store orders x 6 shopping-list orders x 2 groups (A = vegan labels, B = vegan category).
--   * Configurations are handed out in blocks: each block is an independent random shuffle of all 72,
--     given to participants in arrival order. When a block is used up, the next one is shuffled.
--   * One locked transaction per call: the pool's counter row is locked (SELECT ... FOR UPDATE), so two
--     participants arriving at the same moment can never receive the same slot.
--   * A participant is identified by a SHA-256 hash of their Prolific ID (the browser sends only the hash).
--     The same participant always gets the same configuration back, and the counter does not move.
--   * Two separate pools: 'live' (real Prolific participants) and 'test' (everything else). Tests never
--     touch the live counter or live blocks.
--   * Configurations of participants who drop out are never reused.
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

-- One row per participant and pool. pid_hash = SHA-256 of 'vfstudy:' + Prolific ID, in lowercase hex.
create table if not exists vf_alloc.allocations (
  pool         text not null references vf_alloc.counters (pool),
  pid_hash     text not null check (pid_hash ~ '^[0-9a-f]{64}$'),
  seq          bigint not null check (seq >= 1),
  block_no     integer not null,
  slot         smallint not null,
  config_id    smallint not null references vf_alloc.configs (config_id),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  visits       integer not null default 1,
  primary key (pool, pid_hash),
  unique (pool, seq),
  foreign key (pool, block_no, slot) references vf_alloc.blocks (pool, block_no, slot)
);

alter table vf_alloc.configs     enable row level security;
alter table vf_alloc.counters    enable row level security;
alter table vf_alloc.blocks      enable row level security;
alter table vf_alloc.allocations enable row level security;

revoke all on all tables in schema vf_alloc from public;

-- The only entry point for the website.
create or replace function public.vf_allocate(p_pid_hash text, p_pool text default 'live')
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seq   bigint;
  v_block integer;
  v_slot  smallint;
  v_old   record;
  v_out   json;
begin
  if p_pool is null or p_pool not in ('live', 'test') then
    raise exception 'invalid pool' using errcode = '22023';
  end if;
  if p_pid_hash is null or p_pid_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid participant key' using errcode = '22023';
  end if;

  -- Lock this pool's counter row until the transaction ends: allocations in a pool happen one at a time.
  select c.next_seq into v_seq
  from vf_alloc.counters as c
  where c.pool = p_pool
  for update;
  if not found then
    raise exception 'allocation pool % is not set up', p_pool using errcode = '55000';
  end if;

  -- Returning participant: same configuration as before, counter unchanged.
  select a.seq, a.block_no, a.slot, a.config_id into v_old
  from vf_alloc.allocations as a
  where a.pool = p_pool and a.pid_hash = p_pid_hash;
  if found then
    update vf_alloc.allocations
    set last_seen_at = now(), visits = visits + 1
    where pool = p_pool and pid_hash = p_pid_hash;

    select json_build_object(
             'pool', p_pool, 'seq', v_old.seq, 'block', v_old.block_no, 'slot', v_old.slot,
             'config', k.config_id, 'group', k.grp, 'store_order', k.store_order,
             'list_order', k.list_order, 'returning', true)
    into v_out
    from vf_alloc.configs as k
    where k.config_id = v_old.config_id;
    return v_out;
  end if;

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

  insert into vf_alloc.allocations (pool, pid_hash, seq, block_no, slot, config_id)
  select p_pool, p_pid_hash, v_seq, v_block, v_slot, b.config_id
  from vf_alloc.blocks as b
  where b.pool = p_pool and b.block_no = v_block and b.slot = v_slot;
  if not found then
    raise exception 'block % slot % is missing', v_block, v_slot using errcode = '55000';
  end if;

  update vf_alloc.counters set next_seq = v_seq + 1 where pool = p_pool;

  select json_build_object(
           'pool', p_pool, 'seq', v_seq, 'block', v_block, 'slot', v_slot,
           'config', k.config_id, 'group', k.grp, 'store_order', k.store_order,
           'list_order', k.list_order, 'returning', false)
  into v_out
  from vf_alloc.blocks as b
  join vf_alloc.configs as k on k.config_id = b.config_id
  where b.pool = p_pool and b.block_no = v_block and b.slot = v_slot;
  return v_out;
end;
$$;

revoke all on function public.vf_allocate(text, text) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'grant execute on function public.vf_allocate(text, text) to anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant execute on function public.vf_allocate(text, text) to authenticated';
  end if;
end $$;

-- Ask the Supabase web API to pick up the new function straight away.
notify pgrst, 'reload schema';
