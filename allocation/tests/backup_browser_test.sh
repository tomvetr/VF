#!/usr/bin/env bash
# End-to-end test of the survey-data backup: fresh local database, a test copy of the site whose config.json
# points at mock_supabase.mjs, then backup_browser_test.cjs in Chromium.
# Usage: PGHOST=<socket dir> PGPORT=<port> ./backup_browser_test.sh   (same database setup as db_test.sh)
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd ../.. && pwd)
WEB=$(mktemp -d)
psql -X -q -U postgres -d postgres -c "drop database if exists vf" -c "create database vf"
psql -X -q -U postgres -d vf -v ON_ERROR_STOP=1 -f ../supabase_setup.sql > /dev/null 2>&1
cp "$ROOT/study.html" "$ROOT/participant-information.html" "$WEB/"
node mock_supabase.mjs 8612 8611 "$WEB" & MOCK=$!
trap 'kill $MOCK 2>/dev/null; rm -r "$WEB"' EXIT
sleep 1
WEB="$WEB" NODE_PATH= node backup_browser_test.cjs
