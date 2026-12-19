// End-to-end tests of study.html (v2) allocation in Chromium, against mock_supabase.mjs + a local PostgreSQL.
// Started by browser_test.sh, which prepares the database, the test copy of the page and the mock server.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');

const BASE = 'http://127.0.0.1:8601', API = 'http://127.0.0.1:8602';
const sql = (q) => execFileSync('psql', ['-X', '-At', '-U', 'postgres', '-d', 'vf', '-c', q], { encoding: 'utf8' }).trim();
const ctl = async (b) => (await fetch(API + '/__ctl', { method: 'POST', body: JSON.stringify(b) })).json();
const stats = async () => (await fetch(API + '/__stats')).json();
const hex24 = () => crypto.randomBytes(12).toString('hex');
const liveNext = () => Number(sql("select next_seq from vf_alloc.counters where pool='live'"));
const VKEY = { control: 'c', filter: 'f', label: 'a', category: 'a' };
const cfgOf = (ss) => ss.group + ss.order.map((v) => VKEY[v]).join('') + ss.lists.map((i) => i + 1).join('');

let pass = 0, fail = 0;
function check(name, ok, info) {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (info !== undefined ? ': ' + JSON.stringify(info) : '')); }
}

async function open(browser, file, query, context) {
  const ctx = context || (await browser.newContext());
  const page = await ctx.newPage();
  const seen = { survey: null };
  await ctx.route('**/survey.zohopublic.eu/**', (r) => { seen.survey = r.request().url(); r.fulfill({ body: 'survey' }); });
  await page.goto(`${BASE}/${file}?${query}`);
  await page.waitForFunction(() => window.SS || document.querySelector('[data-act=aretry]'), null, { timeout: 30000 });
  return { ctx, page, seen };
}
// agree on the consent screen; the first time, the quick guide follows: skip it to reach the store briefing
const agree = async (page) => { await page.click('[data-to="guide"],[data-to="brief"]'); const g = await page.waitForSelector('[data-act="gskip"]', { timeout: 3000 }).catch(() => null); if (g) await g.click(); await page.waitForFunction(() => SS.phase === 'brief'); };
const ssOf = (page) => page.evaluate(() => (window.SS ? { group: SS.group, alt: SS.alt, order: SS.order, lists: SS.lists, alloc: SS.alloc, pid: SS.pid } : null));

(async () => {
  const browser = await chromium.launch();

  console.log('== 144 live participants arriving in 6 waves of 24 at the same moment');
  const people = [];
  for (let w = 0; w < 6; w++) {
    const wave = await Promise.all(Array.from({ length: 24 }, async () => {
      const pid = hex24();
      const { ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${pid}&STUDY_ID=study1&SESSION_ID=${hex24()}`);
      const ss = await ssOf(page);
      await ctx.close();
      return { pid, ss };
    }));
    people.push(...wave);
  }
  check('all 144 got a live allocation from the database', people.every((p) => p.ss && p.ss.alloc.mode === 'live'), people.filter((p) => !p.ss || p.ss.alloc.mode !== 'live').length);
  const seqs = people.map((p) => p.ss.alloc.seq).sort((a, b) => a - b);
  check('sequence numbers 1..144, each once', seqs.length === 144 && seqs.every((s, i) => s === i + 1), seqs.slice(0, 5));
  check('live counter moved to 145', liveNext() === 145, liveNext());
  const dbRows = Object.fromEntries(sql("select seq, grp||store_order||list_order from vf_alloc.allocations a join vf_alloc.configs k using (config_id) where pool='live' order by seq").split('\n').map((l) => l.split('|')));
  check("each participant's stores and lists match their database configuration", people.every((p) => dbRows[p.ss.alloc.seq] === cfgOf(p.ss)), people.filter((p) => dbRows[p.ss.alloc.seq] !== cfgOf(p.ss)).slice(0, 2));
  for (const b of [1, 2]) {
    const inBlock = people.filter((p) => p.ss.alloc.block === b).map((p) => cfgOf(p.ss));
    check(`block ${b}: 72 participants, all 72 configurations once`, inBlock.length === 72 && new Set(inBlock).size === 72, [inBlock.length, new Set(inBlock).size]);
  }
  const count = (f) => people.reduce((m, p) => ((m[f(p)] = (m[f(p)] || 0) + 1), m), {});
  const flat = (m) => Object.values(m);
  check('groups balanced: 72 A, 72 B', JSON.stringify(count((p) => p.ss.group)) === JSON.stringify({ A: 72, B: 72 }) || (count((p) => p.ss.group).A === 72 && count((p) => p.ss.group).B === 72), count((p) => p.ss.group));
  check('store orders balanced: 24 each of 6', flat(count((p) => p.ss.order.map((v) => VKEY[v]).join(''))).every((n) => n === 24) && flat(count((p) => p.ss.order.map((v) => VKEY[v]).join(''))).length === 6);
  check('list orders balanced: 24 each of 6', flat(count((p) => p.ss.lists.join(''))).every((n) => n === 24) && flat(count((p) => p.ss.lists.join(''))).length === 6);
  check('each list used equally often in each store type: 48 each', ['c', 'f', 'a'].every((k) => [0, 1, 2].every((li) => people.filter((p) => p.ss.lists[p.ss.order.findIndex((v) => VKEY[v] === k)] === li).length === 48)));
  check('the two blocks were shuffled differently', people.filter((p) => p.ss.alloc.block === 1).sort((a, b) => a.ss.alloc.slot - b.ss.alloc.slot).map((p) => cfgOf(p.ss)).join() !== people.filter((p) => p.ss.alloc.block === 2).sort((a, b) => a.ss.alloc.slot - b.ss.alloc.slot).map((p) => cfgOf(p.ss)).join());

  console.log('== A returning participant (new device or cleared browser) keeps the configuration');
  {
    const p = people[17], before = liveNext();
    const { ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${p.pid}&STUDY_ID=study1&SESSION_ID=${hex24()}`);
    const ss = await ssOf(page);
    check('same configuration and sequence number', cfgOf(ss) === cfgOf(p.ss) && ss.alloc.seq === p.ss.alloc.seq, [cfgOf(ss), cfgOf(p.ss)]);
    check('marked as returning', ss.alloc.returning === true);
    check('counter did not move', liveNext() === before, [before, liveNext()]);
    await ctx.close();
  }

  console.log('== Refreshing or reopening the page does not call the database again');
  {
    const pid = hex24();
    const { ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${pid}&STUDY_ID=study1&SESSION_ID=s`);
    const first = await ssOf(page), calls = (await stats()).calls, next = liveNext();
    await agree(page); // agree, so there is progress to keep
    await page.reload();
    await page.waitForFunction(() => window.SS);
    const again = await ssOf(page);
    const page2 = await ctx.newPage(); // reopen in a new tab
    await page2.goto(`${BASE}/study.html?PROLIFIC_PID=${pid}&STUDY_ID=study1&SESSION_ID=s`);
    await page2.waitForFunction(() => window.SS);
    const again2 = await ssOf(page2);
    check('same configuration after refresh and reopening', cfgOf(again) === cfgOf(first) && cfgOf(again2) === cfgOf(first));
    check('progress kept after refresh (past the consent screen)', (await page2.evaluate(() => SS.phase)) === 'brief', await page2.evaluate(() => SS.phase));
    check('no new database calls', (await stats()).calls === calls, [(await stats()).calls, calls]);
    check('counter did not move', liveNext() === next);
    await ctx.close();
  }

  console.log('== Test sessions do not touch live allocations');
  {
    const before = liveNext(), testBefore = Number(sql("select count(*) from vf_alloc.allocations where pool='test'"));
    const cases = [
      ['test=1 with a Prolific ID', `test=1&PROLIFIC_PID=${hex24()}`, 'test'],
      ['reset=1 with a Prolific ID', `reset=1&PROLIFIC_PID=${hex24()}`, 'test'],
      ['no Prolific ID', ``, 'test'],
      ['simulated participant (pid=sim-001)', `pid=sim-001`, 'test'],
      ['forced group (group=A)', `group=A&PROLIFIC_PID=${hex24()}`, 'local'],
    ];
    for (const [name, q, want] of cases) {
      const { ctx, page } = await open(browser, 'study.html', q);
      const ss = await ssOf(page);
      check(`${name}: allocation from the ${want} ${want === 'local' ? 'browser' : 'pool'}`, ss.alloc.mode === want, ss.alloc);
      if (name.startsWith('forced')) check('forced group is respected', ss.group === 'A');
      await ctx.close();
    }
    check('live counter unchanged', liveNext() === before, [before, liveNext()]);
    check('4 test-pool allocations recorded', Number(sql("select count(*) from vf_alloc.allocations where pool='test'")) - testBefore === 4);
  }

  console.log('== Connection failures');
  {
    // a) two server errors, then the third automatic try succeeds
    await ctl({ mode: 'fail503', count: 2 });
    const c0 = (await stats()).calls;
    let { ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${hex24()}`);
    let ss = await ssOf(page);
    check('two 503 errors: allocated on the third automatic try', ss && ss.alloc.mode === 'live' && (await stats()).calls - c0 === 3, [(await stats()).calls - c0, ss && ss.alloc]);
    await ctx.close();

    // b) server unreachable: error screen, nothing allocated; "Try again" works once it is back
    await ctl({ mode: 'down', count: 1e9 });
    let next = liveNext();
    ({ ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${hex24()}`));
    check('unreachable: error screen with Try again', !!(await page.$('[data-act=aretry]')) && (await page.textContent('#study h2')) === 'Connection problem');
    check('unreachable: no "Continue anyway" on the first failure', !(await page.$('[data-act=alocal]')));
    check('unreachable: nothing allocated', liveNext() === next);
    await ctl({ mode: 'ok' });
    await page.click('[data-act=aretry]');
    await page.waitForFunction(() => window.SS);
    ss = await ssOf(page);
    check('server back + Try again: live allocation', ss.alloc.mode === 'live' && liveNext() === next + 1);
    await ctx.close();

    // c) still unreachable after Try again: "Continue anyway" appears and gives a marked local configuration
    await ctl({ mode: 'down', count: 1e9 });
    next = liveNext();
    ({ ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${hex24()}`));
    await page.click('[data-act=aretry]');
    await page.waitForSelector('[data-act=alocal]', { timeout: 30000 });
    check('second failure: "Continue anyway" offered', !!(await page.$('[data-act=alocal]')));
    await page.click('[data-act=alocal]');
    await page.waitForFunction(() => window.SS);
    ss = await ssOf(page);
    check('"Continue anyway": local configuration, marked as such', ss.alloc.mode === 'local' && ss.alloc.reason === 'connection');
    check('"Continue anyway": counter unchanged', liveNext() === next);
    await ctx.close();
    await ctl({ mode: 'ok' });

    // d) server hangs: each try times out (2 s in this test copy), then the error screen; the wait screen shows meanwhile
    await ctl({ mode: 'hang', count: 3 });
    ctx = await browser.newContext();
    page = await ctx.newPage();
    await page.goto(`${BASE}/study.html?PROLIFIC_PID=${hex24()}`);
    await page.waitForSelector('#study .spinner');
    check('waiting screen while the server is slow', (await page.textContent('#study h2')) === 'Preparing the study…');
    await page.waitForSelector('[data-act=aretry]', { timeout: 30000 });
    check('time-outs end in the error screen', true);
    await page.click('[data-act=aretry]');
    await page.waitForFunction(() => window.SS);
    check('after time-outs, Try again allocates', (await ssOf(page)).alloc.mode === 'live');
    await ctx.close();

    // e) the error screen in Hebrew and Chinese
    for (const [l, want] of [['he', 'בעיית חיבור'], ['zh', '连接出现问题']]) {
      await ctl({ mode: 'down', count: 3 });
      ({ ctx, page } = await open(browser, 'study.html', `PROLIFIC_PID=${hex24()}&lang=${l}`));
      check(`error screen in ${l}`, (await page.textContent('#study h2')) === want, await page.textContent('#study h2'));
      await ctx.close();
    }
    await ctl({ mode: 'ok' });
  }

  console.log('== A live participant completes the study and is sent to the new survey');
  {
    const pid = hex24(), sess = hex24();
    const { ctx, page, seen } = await open(browser, 'study.html', `PROLIFIC_PID=${pid}&STUDY_ID=study1&SESSION_ID=${sess}`);
    const info = await page.$('#study a[href="participant-information.html"]');
    check('"Additional information" link on the first screen, opens in a new tab', !!info && (await info.textContent()) === 'Additional information' && (await info.getAttribute('target')) === '_blank');
    const r = await fetch(`${BASE}/participant-information.html`);
    check('the information page loads', r.status === 200 && (await r.text()).includes('Online Grocery Shopping Study'));
    await agree(page);
    for (let s = 0; s < 3; s++) {
      await page.click('[data-to="task"]');
      await page.waitForTimeout(400);
      await page.evaluate(() => { curList().forEach((k) => { const id = Object.keys(PRODUCTS).find((i) => PRODUCTS[i].v && ITEMS[k].m(PRODUCTS[i])); setQty(id, 1); }); });
      await page.waitForTimeout(300);
      await page.click('.finbtn:visible');
      await page.click('[data-act="sans"][data-k="ease"][data-v="4"]');
      await page.click('[data-act="sans"][data-k="choice"][data-v="5"]');
      await page.click('[data-act="snext"]');
    }
    const ss = await ssOf(page); // read before the page leaves for the survey
    await page.click('[data-act="ssurvey"]');
    await page.waitForTimeout(800);
    const u = seen.survey ? new URL(seen.survey) : null, q = u ? u.searchParams : new URLSearchParams();
    check('redirected to the new survey (yjBCG6)', !!u && u.origin + u.pathname === 'https://survey.zohopublic.eu/zs/yjBCG6', seen.survey && seen.survey.slice(0, 60));
    check('Prolific IDs passed on', q.get('PROLIFIC_PID') === pid && q.get('STUDY_ID') === 'study1' && q.get('SESSION_ID') === sess);
    check('group, alt and store order match the allocation', q.get('group') === ss.group && q.get('alt') === ss.alt && q.get('order') === ss.order.map((v) => VKEY[v]).join(''));
    check('shopping lists per store match the allocation', ['c', 'f', 'a'].every((k) => Number(q.get(k + '_list')) === ss.lists[ss.order.findIndex((v) => VKEY[v] === k)] + 1));
    check('alloc=live and seq passed on', q.get('alloc') === 'live' && Number(q.get('seq')) === ss.alloc.seq);
    check('all 4 items found in every store, ease 4 and choice 5 recorded', ['c', 'f', 'a'].every((k) => q.get(k + '_found') === '4' && q.get(k + '_ease') === '4' && q.get(k + '_choice') === '5'));
    check('database row matches what was sent', sql(`select grp||store_order||list_order from vf_alloc.allocations join vf_alloc.configs using (config_id) where pool='live' and seq=${ss.alloc.seq}`) === cfgOf(ss));
    await ctx.close();
  }

  console.log('== The published page before the database is set up');
  {
    const c0 = (await stats()).calls;
    const { ctx, page, seen } = await open(browser, 'study_unconfigured.html', `PROLIFIC_PID=${hex24()}`);
    const ss = await ssOf(page);
    check('works without the database: local configuration, marked not-set-up', ss.alloc.mode === 'local' && ss.alloc.reason === 'not-set-up');
    check('no calls made', (await stats()).calls === c0);
    await page.evaluate(() => { SS.phase = 'done'; studyRender(); });
    await page.click('[data-act="ssurvey"]');
    await page.waitForTimeout(500);
    check('survey link says alloc=local', !!seen.survey && new URL(seen.survey).searchParams.get('alloc') === 'local');
    await ctx.close();
  }

  console.log('== Version 1 is unchanged');
  {
    const ctx = await browser.newContext(), page = await ctx.newPage();
    await page.goto(`${BASE}/study_v1.html?PROLIFIC_PID=${hex24()}`);
    await page.waitForFunction(() => window.SS);
    check('study_v1.html starts as before, with the old survey and storage', (await page.evaluate(() => SURVEY_URL)) === 'https://survey.zohopublic.eu/zs/9fCd5d' && (await page.evaluate(() => !!localStorage.getItem('vf_study'))));
    await ctx.close();
  }

  await browser.close();
  console.log(`\npassed ${pass}, failed ${fail}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
