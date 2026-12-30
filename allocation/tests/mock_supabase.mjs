// A stand-in for Supabase's web API, for local tests only.
// POST /rest/v1/rpc/vf_allocate, vf_finish, vf_save and vf_status run the real functions in a local PostgreSQL as the web role,
// with Supabase-like CORS, apikey checking and error codes. Failure modes can be switched on to test the site.
//   node mock_supabase.mjs <apiPort> <staticPort> <staticDir>
//   env: PGHOST, PGPORT (local Postgres), MOCK_KEY (the key the site must send)
// Control (tests only): POST /__ctl {"mode":"ok"|"fail503"|"down"|"hang","count":n}, GET /__stats, POST /__reset_stats
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [apiPort, staticPort, staticDir] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const KEY = process.env.MOCK_KEY || 'test-anon-key';
let mode = 'ok', left = 0;
const stats = { calls: 0, byStatus: {} };

function allocate(token, pool, fn = 'vf_allocate') {
  return new Promise((resolve) => {
    const ps = spawn('psql', ['-X', '-At', '-v', 'ON_ERROR_STOP=1', '-U', 'anon_tester', '-d', 'vf', '-v', `h=${token}`, '-v', `p=${pool}`]);
    let out = '', err = '';
    ps.stdout.on('data', (d) => (out += d));
    ps.stderr.on('data', (d) => (err += d));
    ps.on('close', (code) => resolve({ code, out: out.trim(), err: err.trim() }));
    ps.stdin.end(`select public.${fn}(:'h', :'p');\n`);
  });
}

function rpc(fn, a) {
  const q = { vf_save: "select public.vf_save(:'j'::jsonb);\n", vf_status: 'select public.vf_status();\n' }[fn];
  return new Promise((resolve) => {
    const ps = spawn('psql', ['-X', '-At', '-v', 'ON_ERROR_STOP=1', '-U', 'anon_tester', '-d', 'vf', '-v', `j=${JSON.stringify(a.p_save ?? null)}`]);
    let out = '', err = '';
    ps.stdout.on('data', (d) => (out += d));
    ps.stderr.on('data', (d) => (err += d));
    ps.on('close', (code) => resolve({ code, out: out.trim(), err: err.trim() }));
    ps.stdin.end(q);
  });
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
function send(res, status, body) {
  stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;
  res.writeHead(status, { ...cors, 'Content-Type': 'application/json' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', async () => {
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    if (req.url === '/__ctl') { const c = JSON.parse(body || '{}'); mode = c.mode || 'ok'; left = c.count ?? Infinity; return send(res, 200, { mode, left }); }
    if (req.url === '/__stats') return send(res, 200, stats);
    if (req.url === '/__reset_stats') { for (const k in stats) delete stats[k]; stats.calls = 0; stats.byStatus = {}; return send(res, 200, stats); }
    const fn = (req.url.match(/^\/rest\/v1\/rpc\/(vf_allocate|vf_finish|vf_save|vf_status)$/) || [])[1];
    if (req.method !== 'POST' || !fn) return send(res, 404, { message: 'not found' });
    stats.calls++; stats[fn] = (stats[fn] || 0) + 1;
    if (mode !== 'ok' && left > 0) {
      left--;
      if (mode === 'fail503') return send(res, 503, { message: 'service unavailable' });
      if (mode === 'down') { stats.byStatus.reset = (stats.byStatus.reset || 0) + 1; return req.socket.destroy(); }
      if (mode === 'hang') { stats.byStatus.hang = (stats.byStatus.hang || 0) + 1; return; } // never answers
    }
    if (req.headers.apikey !== KEY) return send(res, 401, { message: 'Invalid API key' });
    let a;
    try { a = JSON.parse(body); } catch { return send(res, 400, { message: 'bad json' }); }
    const r = fn === 'vf_allocate' || fn === 'vf_finish' ? await allocate(String(a.p_token ?? ''), String(a.p_pool ?? 'live'), fn) : await rpc(fn, a);
    if (r.code !== 0) return send(res, /invalid/.test(r.err) ? 400 : 500, { message: r.err });
    return send(res, 200, r.out);
  });
}).listen(apiPort, '127.0.0.1');

// Static server for the built test page and the participant information page.
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const file = path.join(staticDir, path.normalize(decodeURIComponent(u.pathname)).replace(/^([/\\])+/, ''));
  if (!file.startsWith(path.resolve(staticDir)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(staticPort, '127.0.0.1');

console.log(`mock api :${apiPort}, static :${staticPort}`);
