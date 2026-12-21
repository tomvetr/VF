# Study database: setup (allocation; the survey-data backup is switched off)

**Current use: allocation only.** The backup (job 2 below) is switched off in the website (`BACKUP=false` in
`osog-tools/study.js`): no survey or shopping data are sent to the database; everything goes to Zoho only. The
database parts for the backup still exist but stay empty; the sections about the backup apply only if it is
switched back on. If the database does not answer within 5 seconds (one try), the participant gets a random
configuration at once (`alloc=local`), with no error screen. A daily GitHub job
(`.github/workflows/keep-db-awake.yml`) calls `vf_status` so the free project does not pause; if that fails,
GitHub emails the repository owner.

`study.html` (version 2) uses one small database for two jobs:

1. **Balanced allocation.** Each participant gets one of 72 configurations:
   6 store orders × 6 shopping-list orders × 2 groups (A = vegan labels, B = vegan category).
   The configurations are shuffled into blocks of 72 and handed out in arrival order. When a block is used up,
   the next one is shuffled independently. The shared counter makes sure participants who arrive at the same
   moment never get the same slot.
2. **Backup of the survey data.** Everything the website passes to the Zoho survey in the survey link is also
   saved in the database, with timestamps. It is saved after each store's questions, when the end screen
   appears, and when the participant clicks through to the survey. If the survey link reaches Zoho without its
   parameters (as happened once in a pilot), the data are still here. Prolific IDs are stored only as codes
   (see Data protection).

The allocation starts working as soon as the database's address and public key are saved on the settings page
(`mod.html`). Until then, each browser draws its own configuration (`alloc=local`).

Version 1 stays available unchanged at `study_v1.html` (old survey `9fCd5d`, each browser randomises on its own).

## What you need to set up (once, about 10 minutes)

The database runs on **Supabase** (hosted PostgreSQL; the free plan is enough).

1. Create an account at supabase.com and a **New project**. Name it, for example, `vegan-filter-study`.
   Region: **West EU (London)**, as the information page says. Save the database password somewhere safe;
   the website does not need it.
2. In the project, open **SQL Editor → New query**, paste the whole of `allocation/supabase_setup.sql`, and
   press **Run**. It should finish with "Success". (Running it again later is harmless and deletes nothing.)
3. Open **Project Settings → API Keys** (or **Connect** at the top) and copy:
   - the **Project URL** (`https://<something>.supabase.co`), and
   - the **public** key: labelled *Publishable key* (starts `sb_publishable_`) or *anon public* (starts `eyJ`).

   Never copy the *secret* or *service_role* key into the website. The settings page refuses those, and the
   study ignores them.
4. Open `https://tomvetr.github.io/VF/mod.html`, paste both into **Study database**, press **Check database**
   (it should say "✓ Connected"), then **Save to the live site**. The page does not save a database that does
   not answer or has not been set up.
   The public key is designed to sit in web pages: with this setup it can only ask for an allocation and add
   backup records. It cannot read, change or delete anything.
5. Check it works: open `https://tomvetr.github.io/VF/study.html?test=1&reset=1`, go through one store (the
   "Skip store" button works too) and answer its questions. In Supabase, run `select * from vf_data.export;`:
   your test session should be there with `pool` = `test`. Section 1 of `allocation/monitoring.sql` should
   show 1 participant in the `test` pool and 0 in `live`.

## The backup

- **When:** after each store's questions (`store1`, `store2`, `store3`), when the end screen appears (`done`)
  and when the participant clicks through to the survey (`survey`; the click waits at most 2.5 s for it).
  Every record holds everything known at that moment, so a session's latest record is the most complete.
- **What:** the survey link's fields (the same names as in Zoho), plus:
  - `received_at` (server time, UTC) and `client_at` (the participant's clock),
  - `stage`, `pool` (`live`/`test`) and `session_id` (random, one per browser session),
  - `survey` (the survey link the data were for),
  - `settings` (clickable shopping list, guide),
  - `pid_hash` and `session_hash` (codes of the Prolific ID and Prolific session ID).
- **If the database cannot be reached:** the records wait in the participant's browser and are sent with the
  next record or the next time the study page opens in that browser. The study itself is never held up.
- **Download:** Supabase → SQL Editor → `select * from vf_data.export order by received_at;` → Run → Export →
  Download CSV. That gives one row per session, with Zoho's column names. More queries are in
  `allocation/monitoring.sql`, section B.
- **Prolific IDs back:** the settings page's "Put the Prolific IDs back" tool takes that CSV and your Prolific
  export and adds the IDs, in your browser only.

## Zoho

- The new survey is `https://survey.zohopublic.eu/zs/yjBCG6`. It needs the same hidden variables as before.
- Two new values are sent; add them as hidden variables if you want them in the survey data (optional):
  - `alloc`: `live` (real participant, database), `test` (test session, database) or `local` (drawn in the
    browser because the database was not set up or could not be reached),
  - `seq`: the participant's allocation number (block = ⌊(seq − 1) / 72⌋ + 1).

## Prolific

- Study URL: `https://tomvetr.github.io/VF/study.html`, with URL parameters on (`PROLIFIC_PID`, `STUDY_ID`,
  `SESSION_ID`).
- When you test the study yourself, add `&test=1` (or `&reset=1`) to the link. Test sessions use a separate
  test pool and never use up live configurations. Prolific's own preview or test participants have
  Prolific-style IDs and count as live, so keep those to a minimum or add `&test=1`.
- Free Supabase projects are paused after about a week without use. Before each batch on Prolific, open the
  Supabase dashboard and press **Restore** if the project shows as paused.

## Live and test sessions

| Link | Pool |
|---|---|
| Real Prolific ID (24 hexadecimal characters), no test settings | `live` |
| `test=1` or `reset=1` | `test` |
| No Prolific ID, or another ID such as `pid=sim-001` | `test` |
| `group=A` or `group=B` | none: configuration drawn in the browser (`alloc=local`) |

## What participants experience

- **New participant:** the consent screen at once; the allocation runs in the background meanwhile. Only if they agree before it is done do they see "Preparing the study…" (at most about 5 s).
- **Refresh, or reopening the link on the same device:** continues where they were; the database is not asked
  again.
- **Same Prolific ID on another device or browser:** the database returns the same configuration; the counter
  does not move. Progress restarts, because progress is kept in the browser.
- **Drop-outs:** their configuration is never given to anyone else.
- **Database slow or unreachable:** the page tries 3 times, waiting up to 8 seconds each time, then shows
  "Connection problem" with a **Try again** button. After a second failed attempt it also offers **Continue
  anyway**. That participant then gets a configuration drawn in the browser, marked `alloc=local`, so you can
  see them in the data.

## Monitoring

`allocation/monitoring.sql` has ready-made queries. Section A (allocation):
1. participants per pool;
2. progress per block;
3. balance by group, store order and list order;
4. a full list for analysis;
5. looking up one participant by Prolific ID;
6. returning participants;
7. clearing the test pool.

Section B (backup): the export with Zoho column names (B1), live participants who reached the survey (B2), how
far sessions got (B3), records per day (B4), one participant (B5), deleting one participant (B6), deleting test
records (B7) and deleting everything at the end (B8).

## Data protection

The database stores, per participant:
- codes of the Prolific ID and Prolific session ID: SHA-256 hashes of `vfstudy:` + ID, never the IDs
  themselves. A code can be matched to an ID only by someone who already has that ID (e.g. from the Prolific
  export). The backup refuses any record that contains a raw Prolific ID;
- the allocation: pool, allocation number, block and configuration, first and last visit times and the number
  of visits;
- the backup: the study data that also go to Zoho, with timestamps, the stage, the survey link and the settings.

It stores no IP address, browser details or location. Supabase's own access logs (kept for a short time)
record the IP addresses of requests, as Zoho does.

Access:
- The website's public key can only call `vf_allocate`, `vf_save` (add a record) and `vf_status` (is it set
  up?).
- The tables live in schemas the web API does not expose, with row-level security on and no policies, and the
  web roles have no rights on them.
- Only people with access to the Supabase project can read the data. Keep that to the research team, and turn
  on two-factor authentication for the Supabase account.

The information page (`participant-information.html`) says that a backup copy with a coded Prolific ID is kept
in a database hosted by Supabase in London, together with the assigned order. Check with your institution
whether Supabase needs to be named as a processor and whether you need its data processing agreement.

Retention and withdrawal:
- Delete the backup with the other identifiable records (`allocation/monitoring.sql`, B8).
- One participant's records can be deleted by Prolific ID (B6, or the settings page's "Find or delete one
  participant").

## Tests

`allocation/tests/` holds the tests used to check this setup against a local PostgreSQL 16:

- `backup_db_test.sh`: the backup on its own: the web role can only add records, bad records are refused (raw
  Prolific IDs, nested values, oversize, wrong pool or stage), the limits, and the export view.
- `backup_browser_test.sh`: the backup in Chromium: every stage saved, the saved fields equal the survey link
  field by field, no raw ID anywhere in the database, the redirect when the database hangs or is down, waiting
  records sent on the next visit, and nothing sent when the database is not set up or a secret key is used.

- `db_test.sh`: the database function on its own. It covers repeatable setup, web-role permissions, 576
  participants through 64 simultaneous connections, returning participants, one participant in 32 tabs at once,
  and test-pool separation.
- `browser_test.sh`: the full website in Chromium. It covers 144 participants in simultaneous waves, block
  balance, returning participants, refreshes, test sessions, server errors, outages and time-outs, the survey
  redirect, the information link, the page before setup, and that version 1 is unchanged. It uses
  `mock_supabase.mjs`, a local stand-in for Supabase's web API that calls the same SQL function.
