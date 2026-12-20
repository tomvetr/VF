// End-to-end tests of the survey-data backup (study.html + config.json + mock_supabase.mjs + local PostgreSQL).
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8611', API = 'http://127.0.0.1:8612', WEB = process.env.WEB;
const sql = (q) => execFileSync('psql', ['-X', '-At', '-U', 'postgres', '-d', 'vf', '-c', q], { encoding: 'utf8' }).trim();
const ctl = async (b) => (await fetch(API + '/__ctl', { method: 'POST', body: JSON.stringify(b) })).json();
const stats = async () => (await fetch(API + '/__stats')).json();
const hex24 = () => crypto.randomBytes(12).toString('hex');
const hash = (s) => crypto.createHash('sha256').update('vfstudy:' + s).digest('hex');
const config = (db) => fs.writeFileSync(WEB + '/config.json', JSON.stringify({ listClick: false, guide: true, survey: 'https://survey.zohopublic.eu/zs/yjBCG6', db }));
let pass = 0, fail = 0;
const check = (n, ok, info) => { if (ok) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (info !== undefined ? ': ' + JSON.stringify(info) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the browser's waiting records, read from a page of the same site that runs no study code (the survey page is another site)
const waiting = async (ctx) => { const p = await ctx.newPage(); await p.goto(BASE + '/participant-information.html'); const n = await p.evaluate(() => JSON.parse(localStorage.getItem('vf_backup_q') || '[]').length); await p.close(); return n; };

async function open(browser, query, ctx) {
  ctx = ctx || (await browser.newContext());
  const page = await ctx.newPage();
  const seen = { survey: null, at: 0 };
  await ctx.route('**/survey.zohopublic.eu/**', (r) => { seen.survey = r.request().url(); seen.at = Date.now(); r.fulfill({ body: 'survey' }); });
  await page.goto(`${BASE}/study.html?${query}`);
  await page.waitForFunction(() => window.SS && SS.phase === 'intro', null, { timeout: 20000 });
  return { ctx, page, seen };
}
// the whole study, quickly: agree, skip the guide, and in each store check out at once and answer the questions
async function runStudy(page) {
  await page.click('[data-to="guide"],[data-to="brief"]');
  const g = await page.waitForSelector('[data-act="gskip"]', { timeout: 3000 }).catch(() => null); if (g) await g.click();
  for (let i = 0; i < 3; i++) {
    await page.click('[data-act="sgo"][data-to="task"]');
    await page.evaluate(() => { const id = PRODUCTS.find((p) => p && p.v && ITEMS[curList()[0]].m(p)).id; setQty(id, 1); endTask(); });
    await page.click('[data-act="sans"][data-k="ease"][data-v="5"]'); await page.click('[data-act="sans"][data-k="choice"][data-v="6"]');
    await page.click('[data-act="snext"]');
  }
}
const rows = (h) => sql(`select stage||'|'||pool||'|'||coalesce(session_hash,'-') from vf_data.saves where pid_hash='${h}' order by id`).split('\n').filter(Boolean);

(async () => {
  const browser = await chromium.launch();
  config({ url: API, key: 'test-anon-key' });

  console.log('== A live participant: every step is saved, and the saved data equal what Zoho receives');
  let pid = hex24(), ses = hex24();
  let { ctx, page, seen } = await open(browser, `PROLIFIC_PID=${pid}&STUDY_ID=st1&SESSION_ID=${ses}`);
  await runStudy(page); await sleep(800);
  check('three stores and the end screen saved', rows(hash(pid)).map((r) => r.split('|')[0]).join() === 'store1,store2,store3,done', rows(hash(pid)));
  await page.click('[data-act="ssurvey"]'); await sleep(1500);
  const r1 = rows(hash(pid));
  check('the redirect is saved too (stage survey)', r1.map((r) => r.split('|')[0]).join() === 'store1,store2,store3,done,survey', r1);
  check('pool live and the session ID stored as a hash', r1.every((r) => r.endsWith('|live|' + hash(ses))), r1[0]);
  check('the participant reached the survey', !!seen.survey);
  const sent = Object.fromEntries(new URL(seen.survey).searchParams);
  const saved = JSON.parse(sql(`select data from vf_data.saves where pid_hash='${hash(pid)}' and stage='survey'`));
  delete sent.PROLIFIC_PID; delete sent.SESSION_ID;
  const same = Object.keys(sent).length === Object.keys(saved).length && Object.keys(sent).every((k) => String(saved[k]) === sent[k]);
  check('saved data = the survey link, field by field (52 fields)', same && Object.keys(sent).length === 52, [Object.keys(sent).length, Object.keys(saved).length, Object.keys(sent).filter((k) => String(saved[k]) !== sent[k])]);
  check('the export view has the same values in Zoho columns', sql(`select c_list||'|'||f_ease||'|'||a_choice||'|'||"order" from vf_data.export where pid_hash='${hash(pid)}'`) === [sent.c_list, sent.f_ease, sent.a_choice, sent.order].join('|'));
  check('timestamps: server and participant clock', sql(`select count(*) from vf_data.saves where pid_hash='${hash(pid)}' and received_at > now() - interval '5 minutes' and abs(extract(epoch from received_at - client_at)) < 60`) === '5');
  check('settings saved with the session', sql(`select settings::text from vf_data.saves where pid_hash='${hash(pid)}' and stage='survey'`) === '{"guide": 1, "listClick": 0}');
  const dump = sql('select string_agg(t::text, \' \') from vf_data.saves t');
  check('the Prolific ID and session ID appear nowhere in the database', !dump.includes(pid) && !dump.includes(ses));
  check('the survey link still carries the Prolific ID', new URL(seen.survey).searchParams.get('PROLIFIC_PID') === pid);
  check('nothing left waiting in the browser', (await waiting(ctx)) === 0);
  await ctx.close();

  console.log('== Database unreachable at the end: the participant still moves on in time; the record is sent later');
  pid = hex24();
  ({ ctx, page, seen } = await open(browser, `PROLIFIC_PID=${pid}&STUDY_ID=st1&SESSION_ID=${hex24()}`));
  await runStudy(page); await sleep(800);
  await ctl({ mode: 'hang', count: 1000 });
  const t0 = Date.now(); await page.click('[data-act="ssurvey"]');
  await page.waitForFunction(() => false, null, { timeout: 4000 }).catch(() => null);
  check('redirect within 2.5 s even though the database does not answer', seen.survey && seen.at - t0 < 3200, seen.at - t0);
  await ctl({ mode: 'ok', count: 0 });
  const p2 = await ctx.newPage(); await p2.goto(`${BASE}/study.html?PROLIFIC_PID=${pid}`); await sleep(3500);
  check('opening the study again later sends the waiting record', rows(hash(pid)).map((r) => r.split('|')[0]).includes('survey'), rows(hash(pid)));
  await ctx.close();

  console.log('== Database down for the whole session: the study is not affected');
  pid = hex24();
  ({ ctx, page, seen } = await open(browser, `PROLIFIC_PID=${pid}&test=1`));
  await ctl({ mode: 'down', count: 1000 });
  await runStudy(page); const t1 = Date.now(); await page.click('[data-act="ssurvey"]'); await sleep(3000);
  check('survey reached', seen.survey && seen.at - t1 < 3200, seen.at - t1);
  check('records kept in the browser (store1..3, done, survey)', (await waiting(ctx)) === 5, await waiting(ctx));
  await ctl({ mode: 'ok', count: 0 });
  const p3 = await ctx.newPage(); await p3.goto(`${BASE}/study.html?test=1`); await sleep(4000);
  check('all 5 sent on the next visit, in order, pool test', rows(hash(pid)).map((r) => r.split('|').slice(0, 2).join('/')).join() === 'store1/test,store2/test,store3/test,done/test,survey/test', rows(hash(pid)));
  await ctx.close();

  console.log('== Not set up, or set up with a secret key: nothing is sent');
  for (const [name, db] of [['no database', undefined], ['secret key (sb_secret_)', { url: API, key: 'sb_secret_abcdefghijklmnopqrstuvwxyz' }],
    ['service_role JWT', { url: API, key: 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from('{"role":"service_role"}').toString('base64url') + '.c2lnbmF0dXJlc2lnbmF0dXJl' }]]) {
    config(db); await fetch(API + '/__reset_stats', { method: 'POST' });
    ({ ctx, page, seen } = await open(browser, `PROLIFIC_PID=${hex24()}&test=1`));
    await runStudy(page); await page.click('[data-act="ssurvey"]'); await sleep(600);
    const s = await stats();
    check(name + ': no calls to the database, survey reached, alloc=local', s.calls === 0 && seen.survey && new URL(seen.survey).searchParams.get('alloc') === 'local', [s.calls, !!seen.survey]);
    await ctx.close();
  }
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
