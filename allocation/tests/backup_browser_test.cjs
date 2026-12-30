// End-to-end tests with the study database set in config.json (study.html + mock_supabase.mjs + local PostgreSQL):
// the database only does the allocation; the backup of the survey data is switched off (BACKUP=false in study.js).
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
  await page.waitForSelector('#study [data-to="brief"]', { timeout: 20000 }); // the consent screen
  return { ctx, page, seen };
}
// the whole study, quickly: agree, skip the guide, and in each store check out at once and answer the questions
async function runStudy(page) {
  await page.click('[data-to="guide"],[data-to="brief"]');
  await page.waitForFunction(() => window.SS && SS.phase !== 'intro', null, { timeout: 20000 });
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

  console.log('== Database set: live allocation, but no survey data are saved (backup off)');
  await fetch(API + '/__reset_stats', { method: 'POST' });
  const pid = hex24(), ses = hex24();
  let { ctx, page, seen } = await open(browser, `PROLIFIC_PID=${pid}&STUDY_ID=st1&SESSION_ID=${ses}`);
  await runStudy(page); await sleep(800);
  check('live allocation', await page.evaluate(() => SS.alloc.mode === 'live'));
  const t0 = Date.now(); await page.click('[data-act="ssurvey"]'); await sleep(1500);
  const s = await stats();
  check('no calls to vf_save (only vf_allocate and the finished check)', !s.vf_save && s.vf_allocate === 1 && s.vf_finish === 1, s);
  check('nothing in vf_data.saves', sql('select count(*) from vf_data.saves') === '0');
  check('no waiting backup records in the browser', (await waiting(ctx)) === 0);
  check('the participant reached the survey without delay', !!seen.survey && seen.at - t0 < 1000, seen.at - t0);
  const sent = new URL(seen.survey).searchParams;
  check('the survey link has the Prolific IDs and all fields (53)', sent.get('PROLIFIC_PID') === pid && sent.get('SESSION_ID') === ses && [...sent.keys()].length === 53, [...sent.keys()].length);
  check('the survey link says alloc=live with a sequence number', sent.get('alloc') === 'live' && /^\d+$/.test(sent.get('seq')));
  await ctx.close();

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
