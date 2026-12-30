#!/usr/bin/env bash
# Tests for allocation/supabase_setup.sql against a local PostgreSQL 16.
# Usage: PGHOST=<socket dir> PGPORT=<port> ./db_test.sh
#   Needs: a database "vf" with roles anon, authenticated (nologin) and anon_tester (login, member of anon),
#   which stand in for Supabase's web roles. Runs pgbench for the simultaneous-arrival tests.
set -euo pipefail
cd "$(dirname "$0")"
SQL=../supabase_setup.sql
PSQL="psql -X -q -v ON_ERROR_STOP=1 -d vf -U postgres"
ASANON="psql -X -q -At -d vf -U anon_tester"
WORK=$(mktemp -d)
trap 'rm -r "$WORK"' EXIT
pass=0; fail=0
check() { # name, expected, actual
  if [ "$2" == "$3" ]; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1: expected [$2] got [$3]"; fail=$((fail+1)); fi
}

echo "== Setup (run twice: must be repeatable)"
$PSQL -f $SQL
$PSQL -f $SQL
check "72 configurations" "72" "$($PSQL -At -c 'select count(*) from vf_alloc.configs')"
check "configurations are all distinct" "72" "$($PSQL -At -c 'select count(distinct (grp, store_order, list_order)) from vf_alloc.configs')"
check "36 per group" "A:36 B:36" "$($PSQL -At -c "select string_agg(grp||':'||n, ' ' order by grp) from (select grp, count(*) n from vf_alloc.configs group by 1) s")"

echo "== Web role (anon) can only call the functions"
out=$($ASANON -c 'select count(*) from vf_alloc.allocations' 2>&1 || true)
check "anon cannot read allocations" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "update vf_alloc.counters set next_seq = 1" 2>&1 || true)
check "anon cannot change the counter" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "insert into vf_alloc.allocations (pool, seq, block_no, slot, config_id) values ('live', 1, 1, 1, 1)" 2>&1 || true)
check "anon cannot insert allocations" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "select vf_alloc.cleanup()" 2>&1 || true)
check "anon cannot call the clean-up directly" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "select public.vf_allocate(repeat('a',64), 'live')" 2>&1 || true)
check "a non-random key (e.g. a coded ID) is refused" "1" "$(grep -c 'invalid token' <<<"$out")"
out=$($ASANON -c "select public.vf_allocate(gen_random_uuid()::text, 'other')" 2>&1 || true)
check "unknown pool is refused" "1" "$(grep -c 'invalid pool' <<<"$out")"
check "nothing allocated by refused calls" "0" "$($PSQL -At -c 'select count(*) from vf_alloc.allocations')"
check "no identifier column in the table" "token" "$($PSQL -At -c "select string_agg(column_name, ',') from information_schema.columns where table_schema='vf_alloc' and table_name='allocations' and column_name ~ 'pid|hash|token|ip'")"

echo "== 576 new participants arriving at once (64 simultaneous connections, 8 full blocks)"
cat > "$WORK/new.sql" <<'EOF2'
select public.vf_allocate(gen_random_uuid()::text, 'live');
EOF2
pgbench -n -U anon_tester -d vf -c 64 -j 16 -t 9 -f "$WORK/new.sql" > "$WORK/pgbench1.txt" 2>&1
check "all 576 transactions succeeded" "576" "$(grep -oP 'number of transactions actually processed: \K[0-9]+' "$WORK/pgbench1.txt")"
check "no failed transactions" "0" "$(grep -oP 'number of failed transactions: \K[0-9]+' "$WORK/pgbench1.txt" || echo 0)"
check "576 allocations, 576 distinct tokens, all open" "576|576|576" "$($PSQL -At -c "select count(*)||'|'||count(distinct token)||'|'||count(*) filter (where state='open') from vf_alloc.allocations where pool='live'")"
check "sequence numbers 1..576, no gaps or repeats" "1|576|576" "$($PSQL -At -c "select min(seq)||'|'||max(seq)||'|'||count(distinct seq) from vf_alloc.allocations where pool='live'")"
check "live counter moved to 577" "577" "$($PSQL -At -c "select next_seq from vf_alloc.counters where pool='live'")"
check "8 blocks, each with all 72 configurations once" "8|8" "$($PSQL -At -c "select count(*)||'|'||count(*) filter (where n = 72 and d = 72) from (select block_no, count(*) n, count(distinct config_id) d from vf_alloc.allocations where pool='live' group by 1) s")"
check "every configuration used exactly 8 times" "8|8" "$($PSQL -At -c "select min(n)||'|'||max(n) from (select config_id, count(*) n from vf_alloc.allocations where pool='live' group by 1) s")"
check "per block: 36 per group, 12 per store order, 12 per list order" "0" "$($PSQL -At -c "
  select count(*) from (
    select block_no, 'g'||grp k, count(*) n from vf_alloc.allocations join vf_alloc.configs using (config_id) where pool='live' group by 1, 2 having count(*) <> 36
    union all
    select block_no, 's'||store_order, count(*) from vf_alloc.allocations join vf_alloc.configs using (config_id) where pool='live' group by 1, 2 having count(*) <> 12
    union all
    select block_no, 'l'||list_order, count(*) from vf_alloc.allocations join vf_alloc.configs using (config_id) where pool='live' group by 1, 2 having count(*) <> 12
  ) bad")"
check "each block is shuffled independently (8 different orders)" "8" "$($PSQL -At -c "select count(distinct o) from (select block_no, string_agg(config_id::text, ',' order by slot) o from vf_alloc.blocks where pool='live' group by 1) s")"
check "blocks are not in configuration order" "0" "$($PSQL -At -c "select count(*) from (select block_no, string_agg(config_id::text, ',' order by slot) o from vf_alloc.blocks where pool='live' group by 1) s where o = (select string_agg(i::text, ',' order by i) from generate_series(1, 72) i)")"

echo "== The same browser asking again keeps its slot; the counter does not move"
T1=11111111-1111-4111-8111-111111111111
first=$($ASANON -c "select public.vf_allocate('$T1', 'live')")
second=$($ASANON -c "select public.vf_allocate('$T1', 'live')")
strip() { sed 's/"returning" : [a-z]*//' <<<"$1"; }
check "same configuration and sequence number on asking again" "$(strip "$first")" "$(strip "$second")"
check "second call is marked returning" "1" "$(grep -c '"returning" : true' <<<"$second")"
check "counter moved once (577 -> 578)" "578" "$($PSQL -At -c "select next_seq from vf_alloc.counters where pool='live'")"

echo "== The same browser in 32 tabs at once gets one slot"
cat > "$WORK/same.sql" <<'EOF2'
select public.vf_allocate('22222222-2222-4222-8222-222222222222', 'live');
EOF2
pgbench -n -U anon_tester -d vf -c 32 -j 8 -t 5 -f "$WORK/same.sql" > "$WORK/pgbench2.txt" 2>&1
check "160 calls succeeded" "160" "$(grep -oP 'number of transactions actually processed: \K[0-9]+' "$WORK/pgbench2.txt")"
check "only one slot for that token" "1" "$($PSQL -At -c "select count(*) from vf_alloc.allocations where pool='live' and token = '22222222-2222-4222-8222-222222222222'")"
check "counter moved once (578 -> 579)" "579" "$($PSQL -At -c "select next_seq from vf_alloc.counters where pool='live'")"

echo "== Finished check"
f1=$($ASANON -c "select public.vf_finish('$T1', 'live')")
check "finishing marks the slot done" "1|done" "$(grep -c '"finished" : true' <<<"$f1")|$($PSQL -At -c "select state from vf_alloc.allocations where token='$T1'")"
check "finished time recorded" "1" "$($PSQL -At -c "select count(*) from vf_alloc.allocations where token='$T1' and finished_at is not null")"
f2=$($ASANON -c "select public.vf_finish('$T1', 'live')")
check "finishing twice is harmless" "1" "$(grep -c '"finished" : true' <<<"$f2")"
f3=$($ASANON -c "select public.vf_finish('33333333-3333-4333-8333-333333333333', 'live')")
check "an unknown token is not finished" "1" "$(grep -c '"finished" : false' <<<"$f3")"
out=$($ASANON -c "select public.vf_finish('nope', 'live')" 2>&1 || true)
check "finish refuses a bad token" "1" "$(grep -c 'invalid token' <<<"$out")"
$PSQL -c "update vf_alloc.allocations set state='done', finished_at=now() where pool='live' and seq <= 500 and token <> '$T1'"

echo "== Not finished within 40 minutes: the entry is cleared and the slot goes to the next participant"
# slots 501-503 started 41 minutes ago (unfinished), slot 504 39 minutes ago, slot 10 (done) 2 hours ago
$PSQL -c "update vf_alloc.allocations set assigned_at = now() - interval '41 minutes' where pool='live' and seq in (501, 502, 503)"
$PSQL -c "update vf_alloc.allocations set assigned_at = now() - interval '39 minutes' where pool='live' and seq = 504"
$PSQL -c "update vf_alloc.allocations set assigned_at = now() - interval '2 hours' where pool='live' and seq = 10"
OLD502=$($PSQL -At -c "select token from vf_alloc.allocations where pool='live' and seq=502")
CFG501=$($PSQL -At -c "select config_id from vf_alloc.allocations where pool='live' and seq=501")
st=$($ASANON -c "select public.vf_status()")
check "the daily check clears 3 entries" "1" "$(grep -c '"cleared" : 3' <<<"$st")"
check "cleared entries keep no token and no times" "3|0" "$($PSQL -At -c "select count(*)||'|'||count(token) + count(assigned_at) from vf_alloc.allocations where pool='live' and state='free'")"
check "the 39-minute entry and finished entries are kept" "open|done" "$($PSQL -At -c "select (select state from vf_alloc.allocations where pool='live' and seq=504)||'|'||(select state from vf_alloc.allocations where pool='live' and seq=10)")"
T4=44444444-4444-4444-8444-444444444444
r4=$($ASANON -c "select public.vf_allocate('$T4', 'live')")
check "the next participant gets the earliest cleared slot (seq 501, same configuration)" "501|$CFG501" "$($PSQL -At -c "select seq||'|'||config_id from vf_alloc.allocations where token='$T4'")"
check "its reply says seq 501" "1" "$(grep -c '"seq" : 501' <<<"$r4")"
check "counter unchanged (579)" "579" "$($PSQL -At -c "select next_seq from vf_alloc.counters where pool='live'")"
check "the slot is open again, reused once" "open|1" "$($PSQL -At -c "select state||'|'||reuses from vf_alloc.allocations where token='$T4'")"
f5=$($ASANON -c "select public.vf_finish('$OLD502', 'live')")
check "a late finisher whose slot was cleared is not counted" "1|free" "$(grep -c '"finished" : false' <<<"$f5")|$($PSQL -At -c "select state from vf_alloc.allocations where pool='live' and seq=502")"
$PSQL -c "update vf_alloc.allocations set assigned_at = now() - interval '45 minutes' where pool='live' and seq = 505"
r6=$($ASANON -c "select public.vf_allocate(gen_random_uuid()::text, 'live')")
check "without the daily check, allocation clears and reuses expired slots itself (502)" "1" "$(grep -c '"seq" : 502' <<<"$r6")"

echo "== 20 participants arriving at once while 12 slots are free (503, 505 and 10 expired): 12 reuse them, 8 get new slots"
$PSQL -c "update vf_alloc.allocations set assigned_at = now() - interval '50 minutes' where pool='live' and state='open' and seq between 506 and 515"
cat > "$WORK/mix.sql" <<'EOF2'
select public.vf_allocate(gen_random_uuid()::text, 'live');
EOF2
pgbench -n -U anon_tester -d vf -c 20 -j 10 -t 1 -f "$WORK/mix.sql" > "$WORK/pgbench4.txt" 2>&1
check "20 calls succeeded" "20" "$(grep -oP 'number of transactions actually processed: \K[0-9]+' "$WORK/pgbench4.txt")"
check "12 slots reused, 8 new (counter 579 -> 587), none left free" "0|587" "$($PSQL -At -c "select count(*) filter (where state='free')||'|'||(select next_seq from vf_alloc.counters where pool='live') from vf_alloc.allocations where pool='live' and seq between 501 and 515")"

echo "== Test sessions use their own pool and never touch live allocations"
before=$($PSQL -At -c "select next_seq||'|'||(select count(*) from vf_alloc.allocations where pool='live')||'|'||(select count(*) from vf_alloc.blocks where pool='live') from vf_alloc.counters where pool='live'")
cat > "$WORK/test.sql" <<'EOF2'
select public.vf_allocate(gen_random_uuid()::text, 'test');
EOF2
pgbench -n -U anon_tester -d vf -c 16 -j 4 -t 10 -f "$WORK/test.sql" > "$WORK/pgbench3.txt" 2>&1
after=$($PSQL -At -c "select next_seq||'|'||(select count(*) from vf_alloc.allocations where pool='live')||'|'||(select count(*) from vf_alloc.blocks where pool='live') from vf_alloc.counters where pool='live'")
check "live counter, allocations and blocks unchanged" "$before" "$after"
check "160 test allocations, test seq 1..160" "160|1|160" "$($PSQL -At -c "select count(*)||'|'||min(seq)||'|'||max(seq) from vf_alloc.allocations where pool='test'")"
check "test pool has its own blocks: 72 + 72 + 16 distinct configurations" "72|72|16" "$($PSQL -At -c "select string_agg(n::text, '|' order by block_no) from (select block_no, count(distinct config_id) n from vf_alloc.allocations where pool='test' group by 1) s")"

echo "== No slot is held by two participants at once"
check "one row per slot" "0" "$($PSQL -At -c "select count(*) from (select pool, block_no, slot from vf_alloc.allocations group by 1, 2, 3 having count(*) > 1) s")"

echo "== Upgrade from the earlier version (coded Prolific IDs): IDs removed, slots kept"
psql -X -q -U postgres -d postgres -c "drop database if exists vf_up" -c "create database vf_up" >/dev/null
git -C .. show 492ca3d:allocation/supabase_setup.sql > "$WORK/old.sql"
psql -X -q -U postgres -d vf_up -f "$WORK/old.sql" >/dev/null 2>&1
psql -X -q -U postgres -d vf_up -c "select public.vf_allocate(repeat('a',64),'live'), public.vf_allocate(repeat('b',64),'live')" >/dev/null
psql -X -q -v ON_ERROR_STOP=1 -U postgres -d vf_up -f $SQL >/dev/null 2>&1
check "after the upgrade: no pid_hash column, 2 slots kept as done" "0|2" "$(psql -X -At -U postgres -d vf_up -c "select (select count(*) from information_schema.columns where table_schema='vf_alloc' and column_name='pid_hash')||'|'||(select count(*) from vf_alloc.allocations where state='done')")"
check "after the upgrade: the next slot is 3" "3" "$(psql -X -At -U postgres -d vf_up -c "select (public.vf_allocate(gen_random_uuid()::text,'live')->>'seq')")"
psql -X -q -U postgres -d postgres -c "drop database vf_up" >/dev/null

echo
echo "passed $pass, failed $fail"
[ "$fail" -eq 0 ]
