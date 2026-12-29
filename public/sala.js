// Faz o papel da sala do Claude usando o servidor deste site. Se a conexão cai, volta sozinha com a mesma identidade.
(() => {
  const rnd = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  // Fechou a aba (ou o celular derrubou o navegador) no meio da partida? A aba nova assume a mesma identidade e volta ao lugar.
  // A trava garante que duas abas abertas ao mesmo tempo nunca sejam a mesma pessoa.
  let s; const trava = (n, o) => new Promise(ok => { try { navigator.locks.request('papo-' + n, o, l => { ok(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => ok(false)); } catch { ok(false); } });
  const pronto = (async () => {
    try {
      if (!sessionStorage.papoSegredo) { const v = JSON.parse(localStorage.getItem('papo.volta')); if (v?.s && Date.now() - v.t < 6 * 36e5 && await trava(v.s, { ifAvailable: true })) { sessionStorage.papoSegredo = v.s; sessionStorage.papo = v.c; sessionStorage.papoMesa = v.m; } }
      s = sessionStorage.papoSegredo ??= rnd(); trava(s, {});
    } catch { s ??= rnd(); }
  })();
  const aba = rnd(), rooms = new Map(); let ws, me = '', up = false, tries = 0; const conn = new Set();
  const send = m => { if (ws?.readyState === 1 && me) ws.send(JSON.stringify(m)); };
  const flag = v => { if (v !== up) { up = v; conn.forEach(f => f(v)); } };
  // ranking: cada aparelho guarda uma cópia e devolve ao servidor o que ele não tem mais
  const RK = 'papo.rank', rkF = new Set(); let rk = new Map();
  const rkLe = () => { try { for (const m of JSON.parse(localStorage.getItem(RK)) || []) rk.set(m.i, m); } catch { /* sem armazenamento */ } };
  const rkPoe = l => { rkLe(); for (const m of l) rk.set(m.i, m); if (rk.size > 1500) rk = new Map([...rk.values()].sort((a, b) => b.t - a.t).slice(0, 1500).map(m => [m.i, m])); try { localStorage.setItem(RK, JSON.stringify([...rk.values()])); } catch { /* sem armazenamento */ } rkF.forEach(f => f()); };
  const rkManda = l => { for (let k = 0; k < l.length; k += 30) send({ t: 'mais', l: l.slice(k, k + 30) }); };
  rkLe();
  function link() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/sala`); const w = ws;
    w.onopen = () => w.send(JSON.stringify({ t: 'oi', s, a: aba }));
    w.onmessage = e => {
      const m = JSON.parse(e.data), r = rooms.get(m.r);
      if (m.t === 'eu') { me = m.p; tries = 0; for (const x of rooms.values()) x.enter(); flag(true); }
      else if (m.t === 'rank') { const tem = new Set(m.l.map(x => x.i)); rkPoe(m.l); rkManda([...rk.values()].filter(x => !tem.has(x.i))); }
      else if (m.t === 'mais') rkPoe(m.l);
      else if (!r) return;
      else if (m.t === 'todos') { r.all.clear(); m.l.forEach(([p, by, d]) => r.put(p, by, p === me ? r.mine : d)); r.ok(); }
      else if (m.t === 'p') { r.put(m.p, m.by, m.d); }
      else if (m.t === 'x') { r.all.delete(m.p); r.fire(); }
      else if (m.t === 'nao') r.no();
    };
    w.onclose = () => { flag(false); setTimeout(link, Math.min(8000, 400 * 2 ** tries++) + Math.random() * 300); };
  }
  addEventListener('pagehide', () => ws?.close()); // saiu da página: avisa a mesa na hora
  function room(name) {
    const hs = new Set(), all = new Map(); let q = 0, dirty = 0, snap = Object.freeze([]), ok, no; const ready = new Promise((a, b) => { ok = a; no = b; }); ready.catch(() => {});
    const r = {
      all, mine: {}, ok, no: () => no({ code: 'limit_reached' }),
      put(p, by, d) { all.set(p, Object.freeze({ peer: p, by, isMe: p === me, sameTab: p === me, kind: 'viewer', guest: false, presence: Object.freeze(d), updatedAt: Date.now() })); r.fire(); },
      fire() { snap = Object.freeze([...all.values()]); if (!q) q = setTimeout(() => { q = 0; hs.forEach(f => f({ peers: snap, joined: [], left: [], updated: [] })); }, 16); },
      enter() { send({ t: 'entra', r: name, d: r.mine }); },
    };
    rooms.set(name, r); r.enter();
    return { ready, api: {
      name, peers: () => snap, connected: () => up, onConnection: f => { conn.add(f); setTimeout(() => f(up)); return () => conn.delete(f); },
      onPeers: f => { hs.add(f); r.fire(); return () => hs.delete(f); },
      async presence(patch) {
        const n = { ...r.mine, ...patch }; for (const k in n) if (n[k] === null) delete n[k]; if (new TextEncoder().encode(JSON.stringify(n)).length > 4096) throw { code: 'invalid_argument' };
        r.mine = structuredClone(n); if (me) r.put(me, all.get(me)?.by ?? null, r.mine); if (!dirty) dirty = setTimeout(() => { dirty = 0; if (rooms.get(name) === r) send({ t: 'p', r: name, d: r.mine }); }, 25);
      },
      async leave() { send({ t: 'sai', r: name }); hs.clear(); rooms.delete(name); },
    } };
  }
  const lobby = room('salao').api; pronto.then(link);
  const lim = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n({ code: 'upstream_error' }), ms))]);
  window.PAPO = { pronto, rank: { lista: () => [...rk.values()], poe: m => { rkPoe([m]); rkManda([m]); }, on: f => rkF.add(f) }, link: location.origin + location.pathname, fora: 'Não deu para conectar ao boteco. Confira a internet: o jogo continua tentando sozinho. Enquanto isso, dá para jogar contra o computador.' };
  window.claude = { use: async n => n === 'room' ? { ...lobby, join: async name => { const x = room(name); try { await lim(x.ready, 10000); } catch (e) { x.api.leave(); throw e; } return x.api; } } : null };
})();
