-- Vegan filter study: checking the allocation. Run any of these in the Supabase SQL editor.
-- They only read data, except section 7, which clears the TEST pool.

-- 1. Participants allocated so far, per pool, and the block now being filled
select pool,
       next_seq - 1                      as participants,
       greatest(next_seq - 2, 0) / 72 + 1 as current_block
from vf_alloc.counters
order by pool;

-- 2. Progress through each live block (a complete block has 72 participants and 72 distinct configurations)
select block_no,
       count(*)                  as participants,
       count(distinct config_id) as distinct_configurations,
       min(created_at)           as first_arrival,
       max(created_at)           as last_arrival
from vf_alloc.allocations
where pool = 'live'
group by block_no
order by block_no;

-- 3. Balance: group, store order and list order for all live participants
select 'group' as factor, k.grp as level, count(*) as participants
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live' group by k.grp
union all
select 'store order (c = regular, f = filter, a = labels/category)', k.store_order, count(*)
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live' group by k.store_order
union all
select 'list order (lists in stores 1, 2, 3)', k.list_order, count(*)
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live' group by k.list_order
order by factor, level;

-- 4. One row per live participant, for analysis (join with the Zoho export on seq, or on the hash in section 5)
select a.seq, a.block_no, a.slot, a.config_id, k.grp, k.store_order, k.list_order,
       a.created_at, a.last_seen_at, a.visits
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live'
order by a.seq;

-- 5. Look up one participant (for example someone who messages you on Prolific): replace PASTE_PROLIFIC_ID_HERE
select a.pool, a.seq, a.block_no, a.slot, k.grp, k.store_order, k.list_order, a.created_at, a.visits
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pid_hash = encode(sha256(convert_to('vfstudy:' || 'PASTE_PROLIFIC_ID_HERE', 'UTF8')), 'hex');

-- 6. Participants who opened the study again on another device or after clearing their browser
select seq, visits, created_at, last_seen_at
from vf_alloc.allocations
where pool = 'live' and visits > 1
order by seq;

-- 7. Clear the TEST pool (your own test sessions). Live data are not touched.
--    Never reset the live pool during data collection.
begin;
delete from vf_alloc.allocations where pool = 'test';
delete from vf_alloc.blocks where pool = 'test';
update vf_alloc.counters set next_seq = 1 where pool = 'test';
commit;
