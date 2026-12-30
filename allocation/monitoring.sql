-- Vegan filter study: checking the database. Run any of these in the Supabase SQL editor
-- (select the lines of one query and press Run, or paste just that query).
-- They only read data, except sections 7, B6, B7 and B8, which delete data (marked DELETES).
--
-- ===== A. Allocation =====

-- 1. Participants allocated so far, per pool, and the block now being filled
select pool,
       next_seq - 1                      as participants,
       greatest(next_seq - 2, 0) / 72 + 1 as current_block
from vf_alloc.counters
order by pool;

-- 2. Progress through each live block: slots finished, still open (under 40 minutes) and cleared (waiting for
--    the next participant). A block is complete when all 72 slots are finished.
select block_no,
       count(*) filter (where state = 'done') as finished,
       count(*) filter (where state = 'open') as open_now,
       count(*) filter (where state = 'free') as cleared_waiting,
       count(distinct config_id) filter (where state = 'done') as distinct_configurations_finished
from vf_alloc.allocations
where pool = 'live'
group by block_no
order by block_no;

-- 3. Balance among live participants who FINISHED: group, store order and list order
select 'group' as factor, k.grp as level, count(*) as participants
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live' and a.state = 'done' group by k.grp
union all
select 'store order (c = regular, f = filter, a = labels/category)', k.store_order, count(*)
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live' and a.state = 'done' group by k.store_order
union all
select 'list order (lists in stores 1, 2, 3)', k.list_order, count(*)
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live' and a.state = 'done' group by k.list_order
order by factor, level;

-- 4. One row per live slot, for analysis (join with the Zoho export on seq). No participant identifiers are stored.
select a.seq, a.block_no, a.slot, a.config_id, k.grp, k.store_order, k.list_order,
       a.state, a.assigned_at, a.finished_at, a.reuses
from vf_alloc.allocations a join vf_alloc.configs k using (config_id)
where a.pool = 'live'
order by a.seq;

-- 5. Drop-outs: how many slots were cleared after 40 minutes without finishing and given to someone else
select sum(reuses) as slots_given_again, count(*) filter (where reuses > 0) as slots_affected
from vf_alloc.allocations
where pool = 'live';

-- 6. Clear unfinished slots older than 40 minutes now (this also happens automatically at every new
--    participant and in the daily check)
select vf_alloc.cleanup() as cleared;

-- 7. DELETES: clear the TEST pool (your own test sessions). Live data are not touched.
--    Never reset the live pool during data collection.
begin;
delete from vf_alloc.allocations where pool = 'test';
delete from vf_alloc.blocks where pool = 'test';
update vf_alloc.counters set next_seq = 1 where pool = 'test';
commit;

-- ===== B. Backup of the survey data (everything the website sent to Zoho, with timestamps) =====

-- B1. One row per session (its latest record), with the same column names as Zoho.
--     To download: Run, then Export > Download CSV. The settings page (mod.html, "Put the Prolific IDs back")
--     turns the codes in pid_hash / session_hash back into Prolific IDs, using your Prolific export.
select * from vf_data.export order by received_at;

-- B2. Live participants who reached the survey
select * from vf_data.export where pool = 'live' and stage = 'survey' order by received_at;

-- B3. How far live sessions got (stage of their latest record: store1..store3, done, survey)
select stage, count(*) as sessions from vf_data.latest where pool = 'live' group by stage order by stage;

-- B4. Sessions and records per day
select date_trunc('day', received_at) as day, pool, count(distinct session_id) as sessions, count(*) as records
from vf_data.saves group by 1, 2 order by 1, 2;

-- B5. One participant: replace PASTE_PROLIFIC_ID_HERE
select * from vf_data.saves
where pid_hash = encode(sha256(convert_to('vfstudy:' || 'PASTE_PROLIFIC_ID_HERE', 'UTF8')), 'hex')
order by id;

-- B6. DELETES one participant's backup records (e.g. a withdrawal request): replace PASTE_PROLIFIC_ID_HERE
delete from vf_data.saves
where pid_hash = encode(sha256(convert_to('vfstudy:' || 'PASTE_PROLIFIC_ID_HERE', 'UTF8')), 'hex');

-- B7. DELETES all records of TEST sessions (your own tests). Live records are not touched.
delete from vf_data.saves where pool = 'test';

-- B8. DELETES the whole backup: only at the end, when identifiable records are due for deletion
--     (remove the two dashes to run it).
-- truncate vf_data.saves;
