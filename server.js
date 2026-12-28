// Entrega o jogo e liga as pessoas da mesma sala. As salas somem quando esvaziam.
// O ranking fica só na memória: quando o servidor reinicia, os aparelhos da turma devolvem as partidas que guardaram.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { valida, poda } from './public/ranking.js';

const PORT = process.env.PORT || 3000, ROOT = path.join(import.meta.dirname, 'public');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const HEAD = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'",
};
// Só o que existe na pasta ao ligar pode ser pedido, então nenhum caminho escapa dela
const files = new Map();
for (const f of fs.readdirSync(ROOT, { recursive: true })) {
  const full = path.join(ROOT, f); if (!fs.statSync(full).isFile()) continue;
  const body = fs.readFileSync(full);
  files.set('/' + f.split(path.sep).join('/'), { body, gz: zlib.gzipSync(body), type: TYPE[path.extname(f)] || 'application/octet-stream', tag: '"' + createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' });
}
files.set('/', files.get('/index.html'));

const server = http.createServer((q, r) => {
  const url = q.url.split('?')[0];
  if (url === '/saude') return r.end('ok');
  const f = files.get(url);
  if (!f || (q.method !== 'GET' && q.method !== 'HEAD')) { r.writeHead(f ? 405 : 404, HEAD); return r.end(); }
  if (q.headers['if-none-match'] === f.tag) { r.writeHead(304, { ...HEAD, ETag: f.tag }); return r.end(); }
  const gz = /\bgzip\b/.test(q.headers['accept-encoding'] || '');
  r.writeHead(200, { ...HEAD, ETag: f.tag, 'Content-Type': f.type, ...(gz && { 'Content-Encoding': 'gzip' }) });
  r.end(q.method === 'HEAD' ? undefined : gz ? f.gz : f.body);
});

const LIM = { pessoas: 300, salas: 4, porSala: 60, estado: 4096, porSegundo: 60 };
const rooms = new Map(); // nome -> Map(peer -> { ws, by, d })
const id = s => createHash('sha256').update(s).digest('hex').slice(0, 16);
const say = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
const cast = (r, m, but) => { const s = JSON.stringify(m); for (const p of rooms.get(r)?.values() || []) if (p.ws !== but && p.ws.readyState === 1) p.ws.send(s); };
function leave(ws, r) {
  ws.rooms.delete(r); const m = rooms.get(r); if (m?.get(ws.peer)?.ws !== ws) return; // já voltou por outra conexão
  m.delete(ws.peer); if (m.size) cast(r, { t: 'x', r, p: ws.peer }); else rooms.delete(r);
}
let partidas = new Map(); // ranking: código -> partida
function recebe(l) { // só entra o que é novo e está inteiro; todo mundo fica sabendo na hora
  if (!Array.isArray(l)) return; const novas = l.slice(0, 40).map(m => valida(m)).filter(m => m && !partidas.has(m.i)); if (!novas.length) return;
  for (const m of novas) partidas.set(m.i, m); partidas = new Map(poda([...partidas.values()]).map(m => [m.i, m]));
  const s = JSON.stringify({ t: 'mais', l: novas }); for (const ws of wss.clients) if (ws.peer && ws.readyState === 1) ws.send(s);
}
const wss = new WebSocketServer({ server, path: '/sala', maxPayload: 8192 });
wss.on('connection', (ws, q) => {
  // páginas de outros endereços não usam este servidor
  let from = null; try { from = new URL(q.headers.origin).host; } catch { /* sem origem */ }
  if (from !== q.headers.host || wss.clients.size > LIM.pessoas) return ws.close(1008);
  ws.rooms = new Set(); ws.alive = true; ws.n = 0; ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
  ws.on('message', raw => {
    if (++ws.n > LIM.porSegundo * 5) return ws.close(1008);
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'oi') { if (!ws.peer && typeof m.s === 'string' && typeof m.a === 'string' && m.s.length >= 16) { ws.by = id('pessoa:' + m.s); ws.peer = id('aba:' + m.s + ':' + m.a); say(ws, { t: 'eu', p: ws.peer, by: ws.by }); say(ws, { t: 'rank', l: [...partidas.values()] }); } return; }
    if (m.t === 'mais') { if (ws.peer) recebe(m.l); return; }
    if (!ws.peer || typeof m.r !== 'string' || !/^[a-z0-9-]{1,40}$/.test(m.r)) return;
    if (m.t === 'entra') {
      const room = rooms.get(m.r) || new Map(); if (!ws.rooms.has(m.r) && (ws.rooms.size >= LIM.salas || (room.size >= LIM.porSala && !room.has(ws.peer)))) return say(ws, { t: 'nao', r: m.r });
      rooms.set(m.r, room); ws.rooms.add(m.r); room.set(ws.peer, { ws, by: ws.by, d: good(m.d) || {} });
      say(ws, { t: 'todos', r: m.r, l: [...room].map(([p, v]) => [p, v.by, v.d]) }); cast(m.r, { t: 'p', r: m.r, p: ws.peer, by: ws.by, d: room.get(ws.peer).d }, ws);
    } else if (m.t === 'p' && ws.rooms.has(m.r)) {
      const me = rooms.get(m.r)?.get(ws.peer), d = good(m.d); if (!me || me.ws !== ws || !d) return; me.d = d; cast(m.r, { t: 'p', r: m.r, p: ws.peer, by: ws.by, d }, ws);
    } else if (m.t === 'sai') leave(ws, m.r);
  });
  ws.on('close', () => { for (const r of [...ws.rooms]) leave(ws, r); });
});
const good = d => d && typeof d === 'object' && !Array.isArray(d) && Buffer.byteLength(JSON.stringify(d)) <= LIM.estado ? d : null;
setInterval(() => { for (const ws of wss.clients) ws.n = 0; }, 5000).unref();
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000).unref();
server.listen(PORT, () => console.log(`Papo Cabeça em http://localhost:${PORT}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { for (const ws of wss.clients) ws.terminate(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref(); });
