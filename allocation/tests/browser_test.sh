#!/usr/bin/env bash
# End-to-end test of study.html v2 allocation: fresh local database, a test copy of the page pointed at
# mock_supabase.mjs, then browser_test.cjs in Chromium.
# Usage: PGHOST=<socket dir> PGPORT=<port> ./browser_test.sh   (same database setup as db_test.sh)
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd ../.. && pwd)
WEB=$(mktemp -d)
psql -X -q -U postgres -d postgres -c "drop database if exists vf" -c "create database vf"
psql -X -q -U postgres -d vf -v ON_ERROR_STOP=1 -f ../supabase_setup.sql > /dev/null 2>&1
sed "s#var ALLOC={url:'',key:'',timeout:5000,#var ALLOC={url:'http://127.0.0.1:8602',key:'test-anon-key',timeout:2000,#" "$ROOT/study.html" > "$WEB/study.html"
grep -q "url:'http://127.0.0.1:8602'" "$WEB/study.html"
cp "$ROOT/study.html" "$WEB/study_unconfigured.html"
cp "$ROOT/study_v1.html" "$ROOT/participant-information.html" "$WEB/"
node mock_supabase.mjs 8602 8601 "$WEB" & MOCK=$!
trap 'kill $MOCK 2>/dev/null; rm -r "$WEB"' EXIT
sleep 1
NODE_PATH= node browser_test.cjs
