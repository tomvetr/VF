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

echo "== Web role (anon) can only call the function"
out=$($ASANON -c 'select count(*) from vf_alloc.allocations' 2>&1 || true)
check "anon cannot read allocations" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "update vf_alloc.counters set next_seq = 1" 2>&1 || true)
check "anon cannot change the counter" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "insert into vf_alloc.allocations values ('live', repeat('a',64), 1, 1, 1, 1)" 2>&1 || true)
check "anon cannot insert allocations" "1" "$(grep -c 'permission denied' <<<"$out")"
out=$($ASANON -c "select public.vf_allocate('not-a-hash', 'live')" 2>&1 || true)
check "bad participant key is refused" "1" "$(grep -c 'invalid participant key' <<<"$out")"
out=$($ASANON -c "select public.vf_allocate(repeat('a',64), 'other')" 2>&1 || true)
check "unknown pool is refused" "1" "$(grep -c 'invalid pool' <<<"$out")"
check "nothing allocated by refused calls" "0" "$($PSQL -At -c 'select count(*) from vf_alloc.allocations')"

echo "== 576 new participants arriving at once (64 simultaneous connections, 8 full blocks)"
cat > "$WORK/new.sql" <<'EOF'
select public.vf_allocate(encode(sha256((random()::text || clock_timestamp()::text || pg_backend_pid()::text)::bytea), 'hex'), 'live');
EOF
pgbench -n -U anon_tester -d vf -c 64 -j 16 -t 9 -f "$WORK/new.sql" > "$WORK/pgbench1.txt" 2>&1
check "all 576 transactions succeeded" "576" "$(grep -oP 'number of transactions actually processed: \K[0-9]+' "$WORK/pgbench1.txt")"
check "no failed transactions" "0" "$(grep -oP 'number of failed transactions: \K[0-9]+' "$WORK/pgbench1.txt" || echo 0)"
check "576 allocations, 576 distinct participants" "576|576" "$($PSQL -At -c "select count(*)||'|'||count(distinct pid_hash) from vf_alloc.allocations where pool='live'")"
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

echo "== A returning participant keeps their configuration; the counter does not move"
first=$($ASANON -c "select public.vf_allocate(repeat('c',64), 'live')")
second=$($ASANON -c "select public.vf_allocate(repeat('c',64), 'live')")
strip() { sed 's/"returning" : [a-z]*//' <<<"$1"; }
check "same configuration and sequence number on return" "$(strip "$first")" "$(strip "$second")"
check "second call is marked returning" "1" "$(grep -c '"returning" : true' <<<"$second")"
check "counter moved once (577 -> 578)" "578" "$($PSQL -At -c "select next_seq from vf_alloc.counters where pool='live'")"
check "visits counted" "2" "$($PSQL -At -c "select visits from vf_alloc.allocations where pool='live' and pid_hash = repeat('c',64)")"

echo "== The same participant opening the study in 32 tabs at once gets one allocation"
cat > "$WORK/same.sql" <<'EOF'
select public.vf_allocate(repeat('d',64), 'live');
EOF
pgbench -n -U anon_tester -d vf -c 32 -j 8 -t 5 -f "$WORK/same.sql" > "$WORK/pgbench2.txt" 2>&1
check "160 calls succeeded" "160" "$(grep -oP 'number of transactions actually processed: \K[0-9]+' "$WORK/pgbench2.txt")"
check "only one allocation for that participant" "1|160" "$($PSQL -At -c "select count(*)||'|'||sum(visits) from vf_alloc.allocations where pool='live' and pid_hash = repeat('d',64)")"
check "counter moved once (578 -> 579)" "579" "$($PSQL -At -c "select next_seq from vf_alloc.counters where pool='live'")"

echo "== Test sessions use their own pool and never touch live allocations"
before=$($PSQL -At -c "select next_seq||'|'||(select count(*) from vf_alloc.allocations where pool='live')||'|'||(select count(*) from vf_alloc.blocks where pool='live') from vf_alloc.counters where pool='live'")
cat > "$WORK/test.sql" <<'EOF'
select public.vf_allocate(encode(sha256((random()::text || clock_timestamp()::text || pg_backend_pid()::text)::bytea), 'hex'), 'test');
EOF
pgbench -n -U anon_tester -d vf -c 16 -j 4 -t 10 -f "$WORK/test.sql" > "$WORK/pgbench3.txt" 2>&1
after=$($PSQL -At -c "select next_seq||'|'||(select count(*) from vf_alloc.allocations where pool='live')||'|'||(select count(*) from vf_alloc.blocks where pool='live') from vf_alloc.counters where pool='live'")
check "live counter, allocations and blocks unchanged" "$before" "$after"
check "160 test allocations, test seq 1..160" "160|1|160" "$($PSQL -At -c "select count(*)||'|'||min(seq)||'|'||max(seq) from vf_alloc.allocations where pool='test'")"
check "test pool has its own blocks: 72 + 72 + 16 distinct configurations" "72|72|16" "$($PSQL -At -c "select string_agg(n::text, '|' order by block_no) from (select block_no, count(distinct config_id) n from vf_alloc.allocations where pool='test' group by 1) s")"

echo "== Drop-outs are not recycled"
check "no configuration slot was handed out twice" "0" "$($PSQL -At -c "select count(*) from (select pool, block_no, slot from vf_alloc.allocations group by 1, 2, 3 having count(*) > 1) s")"

echo
echo "passed $pass, failed $fail"
[ "$fail" -eq 0 ]
