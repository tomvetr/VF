#!/usr/bin/env bash
# Tests for part 2 of allocation/supabase_setup.sql (the survey-data backup) against a local PostgreSQL 16.
# Usage: PGHOST=<socket dir> PGPORT=<port> ./backup_db_test.sh   (same database and roles as db_test.sh)
set -euo pipefail
cd "$(dirname "$0")"
PSQL="psql -X -q -At -v ON_ERROR_STOP=1 -d vf -U postgres"
ASANON="psql -X -q -At -d vf -U anon_tester"
pass=0; fail=0
check() { if [ "$2" == "$3" ]; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1: expected [$2] got [$3]"; fail=$((fail+1)); fi; }
H=$(printf 'vfstudy:5f1a2b3c4d5e6f7a8b9c0d1e' | sha256sum | cut -d' ' -f1)
SID=11111111-2222-4333-8444-555555555555
rec() { # session, stage, extra data json fragment
  echo "{\"session\":\"$1\",\"pool\":\"live\",\"pid_hash\":\"$H\",\"session_hash\":null,\"stage\":\"$2\",\"client_at\":\"2026-12-19T10:00:00Z\",\"survey\":\"https://survey.zohopublic.eu/zs/yjBCG6\",\"settings\":{\"listClick\":0,\"guide\":1},\"data\":{\"STUDY_ID\":\"st1\",\"group\":\"A\",\"order\":\"fca\",\"c_time\":120,\"c_cart\":\"101-102\",\"f_time\":\"\"${3:-}}}"
}
save() { $ASANON -c "select public.vf_save('$1'::jsonb)" 2>&1 || true; }

$PSQL -c "truncate vf_data.saves"
echo "== The website (anon) can only add records"
check "a valid record is saved" "1" "$(save "$(rec $SID store1)" | grep -c '"ok" : true')"
check "it is in the table, with a server timestamp" "1|live|store1|fca|120" "$($PSQL -c "select count(*), max(pool), max(stage), max(data->>'order'), max(data->>'c_time') from vf_data.saves where received_at > now() - interval '1 minute'" )"
for q in "select count(*) from vf_data.saves" "select * from vf_data.latest" "select * from vf_data.export" \
         "insert into vf_data.saves (session_id,pool,pid_hash,stage,data) values ('$SID','live','$H','done','{}')" \
         "update vf_data.saves set pool='test'" "delete from vf_data.saves"; do
  check "anon refused: ${q:0:45}" "1" "$($ASANON -c "$q" 2>&1 | grep -c 'permission denied' || true)"
done
check "status says all parts are set up" '{"ok" : true, "allocation" : true, "finish" : true, "backup" : true}' "$($ASANON -c 'select public.vf_status()' | sed 's/, "cleared" : [0-9]*//')"

echo "== Bad records are refused"
bad() { check "refused: $1" "1" "$(save "$2" | grep -c 'ERROR' || true)"; }
bad "raw Prolific ID in the data" "$(rec $SID store2 ',"PROLIFIC_PID":"5f1a2b3c4d5e6f7a8b9c0d1e"')"
bad "raw session ID in the data" "$(rec $SID store2 ',"SESSION_ID":"abc"')"
bad "nested value" "$(rec $SID store2 ',"x":{"a":1}')"
bad "unknown pool" "$(rec $SID store2 | sed 's/"live"/"other"/')"
bad "unknown stage" "$(rec $SID store9)"
bad "participant key that is not a hash" "$(rec $SID store2 | sed "s/$H/5f1a2b3c4d5e6f7a8b9c0d1e/")"
bad "session that is not a UUID" "$(rec not-a-uuid store2)"
bad "record over 16 kB" "$(rec $SID store2 ",\"big\":\"$(head -c 17000 /dev/zero | tr '\0' x)\"")"
check "nothing was added by the refused records" "1" "$($PSQL -c 'select count(*) from vf_data.saves')"
check "an unreadable client clock is stored as empty, record kept" "1" "$(save "$(rec $SID store2 | sed 's/2026-12-19T10:00:00Z/nonsense/')" | grep -c '"ok" : true')"

echo "== Limits"
for i in $(seq 3 40); do save "$(rec $SID done)" > /dev/null; done
check "40 records per session are accepted" "40" "$($PSQL -c "select count(*) from vf_data.saves where session_id='$SID'")"
check "the 41st is refused" "1" "$(save "$(rec $SID survey)" | grep -c 'too many records for this session' || true)"

echo "== Export view (one row per session, Zoho column names)"
SID2=aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee
save "$(rec $SID2 store1)" >/dev/null; save "$(rec $SID2 survey ',"a_time":95,"c_paused":7')" >/dev/null
check "one row per session" "2" "$($PSQL -c 'select count(*) from vf_data.export')"
check "the latest record of a session is used" "survey|95|7|120|A|fca|0|1" "$($PSQL -c "select stage, a_time, c_paused, c_time, \"group\", \"order\", setting_list_click, setting_guide from vf_data.export where session_id='$SID2'")"
check "export has the 51 survey columns plus 10 others" "61" "$($PSQL -c "select count(*) from information_schema.columns where table_schema='vf_data' and table_name='export'")"
check "lookup by Prolific ID works" "2" "$($PSQL -c "select count(*) from vf_data.export where pid_hash = encode(sha256(convert_to('vfstudy:' || '5f1a2b3c4d5e6f7a8b9c0d1e', 'UTF8')), 'hex')")"

$PSQL -c "truncate vf_data.saves"
echo; echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
