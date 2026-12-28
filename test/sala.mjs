// Confere o servidor: identidade, recados, limites e arquivos
import assert from 'node:assert'; import { spawn } from 'node:child_process'; import http from 'node:http'; import { WebSocket } from 'ws';
const PORT = 4100 + Math.random() * 800 | 0, B = `localhost:${PORT}`, p = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => p.stdout.once('data', r));
const open = (s, a = 'x', origin = `http://${B}`) => new Promise((ok, no) => { const w = new WebSocket(`ws://${B}/sala`, { origin }); w.log = []; w.on('open', () => w.send(JSON.stringify({ t: 'oi', s, a }))); w.on('message', m => { m = JSON.parse(m); w.log.push(m); if (m.t === 'eu') { w.me = m; ok(w); } }); w.on('close', c => no(c)); w.on('error', () => {}); w.go = m => w.send(JSON.stringify(m)); });
const z = ms => new Promise(r => setTimeout(r, ms)), get = (u, h = {}) => new Promise(r => http.get({ host: 'localhost', port: PORT, path: u, headers: h }, x => { x.resume(); r(x); }));
try {
  const a = await open('segredo-da-ana-123'), b = await open('segredo-do-bruno-1');
  a.go({ t: 'entra', r: 'mesa-1', d: { n: 1 } }); await z(60); b.go({ t: 'entra', r: 'mesa-1', d: {} }); await z(60);
  assert.deepEqual(b.log.find(m => m.t === 'todos').l.map(x => x[0]).sort(), [a.me.p, b.me.p].sort()); assert(!JSON.stringify(b.log).includes('segredo'), 'segredo vazou');
  a.go({ t: 'p', r: 'mesa-1', d: { n: 2 } }); await z(60); assert.equal(b.log.at(-1).d.n, 2);
  a.go({ t: 'p', r: 'mesa-1', d: { x: 'y'.repeat(5000) } }); a.go({ t: 'p', r: 'outra', d: { n: 9 } }); a.send('{lixo'); a.send('null'); await z(60); assert.equal(b.log.at(-1).d.n, 2, 'aceitou o que não devia');
  const a2 = await open('segredo-da-ana-123'); assert.equal(a2.me.p, a.me.p); a2.go({ t: 'entra', r: 'mesa-1', d: { n: 3 } }); await z(60); a.terminate(); await z(80); assert(!b.log.some(m => m.t === 'x'), 'reconexão virou saída');
  a2.terminate(); await z(80); assert.equal(b.log.at(-1).t, 'x');
  assert.equal(await open('segredo-de-fora-123', 'x', 'https://outro.site').catch(c => c), 1008);
  const h = await get('/'); assert.equal(h.statusCode, 200); assert(h.headers['content-security-policy']); assert.equal((await get('/', { 'if-none-match': h.headers.etag })).statusCode, 304);
  for (const u of ['/../server.js', '/%2e%2e/server.js', '/package.json']) assert.equal((await get(u)).statusCode, 404, u);
  // ranking: aceita a partida uma vez só, avisa todo mundo e entrega a quem chega depois
  const jogo = { i: 'mesa-abc1', t: Date.now(), g: 'poker', p: ['ana', 'vitor'], w: ['ana'], lixo: 1 }; const c = await open('segredo-da-carla-12'); c.go({ t: 'mais', l: [jogo, { ...jogo, i: 'mesa-abc2', p: ['ana'] }] }); c.go({ t: 'mais', l: [jogo] }); c.go({ t: 'mais', l: 'x' }); await z(80);
  assert.equal(b.log.filter(m => m.t === 'mais').length, 1); assert.equal(b.log.at(-1).l.length, 1); assert(!('lixo' in b.log.at(-1).l[0])); const d = await open('segredo-do-diego-12'); await z(60); assert.deepEqual(d.log.find(m => m.t === 'rank').l.map(x => x.i), ['mesa-abc1']);
  console.log('sala ok');
} finally { p.kill(); }
process.exit(0);
