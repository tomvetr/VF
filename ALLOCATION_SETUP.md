# Balanced allocation (study version 2): setup

`study.html` (version 2) assigns each participant one of 72 configurations:
6 store orders × 6 shopping-list orders × 2 groups (A = vegan labels, B = vegan category).
The configurations are shuffled into blocks of 72 and handed out in arrival order. When a block is used up,
the next one is shuffled independently. A small database keeps the shared counter, so participants who arrive
at the same moment never get the same slot.

Version 1 stays available unchanged at `study_v1.html` (old survey `9fCd5d`, each browser randomises on its own).

## What you need to set up (once, about 10 minutes)

The database runs on **Supabase** (hosted PostgreSQL; the free plan is enough).

1. Create an account at supabase.com and a **New project**. Name it, for example, `vegan-filter-study`.
   Region: **West EU (London)**, to match the UK information sheet. Save the database password somewhere safe;
   the website does not need it.
2. In the project, open **SQL Editor → New query**, paste the whole of `allocation/supabase_setup.sql`, and
   press **Run**. It should finish with "Success". (Running it again later is harmless.)
3. Open **Project Settings → API keys** and copy:
   - the **Project URL** (`https://<something>.supabase.co`), and
   - the **public** key: labelled *Publishable key* (starts `sb_publishable_`) or *anon public* (starts `eyJ`).

   Never copy the *secret* or *service_role* key into the website.
4. Send me the URL and the public key, and I will put them into the site and publish it. If you'd rather do it
   yourself, put them in `osog-tools/study.js` on the line `var ALLOC={url:'',key:'',…}` and rebuild.
   The public key is designed to sit in web pages: with this setup it can only ask for an allocation, not read
   or change any table.
5. Check it works: open `https://tomvetr.github.io/VF/study.html?test=1`. You should see the consent screen.
   In Supabase, run section 1 of `allocation/monitoring.sql`: the `test` pool should show 1 participant and
   `live` 0.

Until steps 1 to 4 are done, `study.html` still works, but each browser draws its own configuration, exactly
like version 1. The survey then receives `alloc=local`.

## Zoho

- The new survey is `https://survey.zohopublic.eu/zs/mMEGRZ`. It needs the same hidden variables as before.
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

- **New participant:** "Preparing the study…" for a moment, then the consent screen.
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

`allocation/monitoring.sql` has ready-made queries:
1. participants per pool;
2. progress per block;
3. balance by group, store order and list order;
4. a full list for analysis;
5. looking up one participant by Prolific ID;
6. returning participants;
7. clearing the test pool.

## Data protection

The database stores, per participant:
- a SHA-256 hash of the Prolific ID (not the ID itself),
- the pool,
- the allocation number, block and configuration,
- first and last visit times and the number of visits.

Supabase hosts it. The current information page says that Zoho hosts the study records and Prolific handles
recruitment, and does not mention this database. Consider adding a sentence such as:

> To assign the order of the stores and shopping lists, the study keeps a coded version of your Prolific ID,
> your assigned order and the time you started in a database hosted by Supabase in London.

Check with your institution whether Supabase needs to be named as a processor and whether you need its data
processing agreement.

## Tests

`allocation/tests/` holds the tests used to check this setup against a local PostgreSQL 16:

- `db_test.sh`: the database function on its own. It covers repeatable setup, web-role permissions, 576
  participants through 64 simultaneous connections, returning participants, one participant in 32 tabs at once,
  and test-pool separation.
- `browser_test.sh`: the full website in Chromium. It covers 144 participants in simultaneous waves, block
  balance, returning participants, refreshes, test sessions, server errors, outages and time-outs, the survey
  redirect, the information link, the page before setup, and that version 1 is unchanged. It uses
  `mock_supabase.mjs`, a local stand-in for Supabase's web API that calls the same SQL function.
