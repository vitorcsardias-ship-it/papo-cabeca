import { Table, score, cat, handName, decide, HANDS, VAL, SUIT } from './poker.js';
import { PEOPLE, BY, TAUNT } from './people.js';
import * as snd from './sound.js';
import { connect, seal, open, pub, cid } from './net.js';
import { voo } from './voo.js';
import { MODES, novaMesa, regra, ESP, DOSES, PONTOS, VIDAS } from './vazas.js';
import { rodadas } from './modos.js';
import { tabela, valida, VITORIA, PRESENCA } from './ranking.js';

const $ = id => document.getElementById(id), pick = a => a[Math.random() * a.length | 0];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('papo.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { v == null ? localStorage.removeItem('papo.' + k) : localStorage.setItem('papo.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
const START = 500, SBS = [5, 10, 15, 25, 40, 60, 100, 150, 250, 400], EVERY = 6;
const opt = Object.assign({ me: 'vitor', n: 4, mut: true, bots: true, turn: 20, nome: '', mode: 'poker', nt: 3, fx: true, music: true, fast: false, vib: true, reg: {} }, load('opt', {}));
// o cenário é sorteado a cada partida, sem cair mais de duas vezes seguidas no mesmo; no squad, vale o de quem comanda
const CENAS = ['praia', 'bar']; let onde = CENAS[Math.random() * 2 | 0];
function sorteia() { const u = load('cenas', []), o = CENAS.filter(c => !(u[0] === c && u[1] === c)), c = o[Math.random() * o.length | 0]; save('cenas', [c, u[0]]); return c; }
const rec = Object.assign({ v: 0, d: 0 }, load('rec', {}));
if (!MODES[opt.mode]) opt.mode = 'poker'; opt.reg = regra(opt.reg);
const MO = g => MODES[g] ? g : 'poker', TR = g => !!MODES[g]?.truco, N = () => TR(opt.mode) ? opt.nt : opt.n, setN = n => { if (TR(opt.mode)) opt.nt = n > 1 ? 3 : 1; else opt.n = Math.min(6, Math.max(1, n | 0)); };
// botões que trocam as regras da turma, e o resumo delas em uma linha
function regBtns(after) {
  const r = opt.reg, muda = o => { opt.reg = regra({ ...opt.reg, ...o }); save('opt', opt); after(); }, gira = (l, v) => l[(l.indexOf(v) + 1) % l.length], v = r.v || DOSES;
  return opt.mode === 'capote' ? [...[['Modo raiz', false], ['Com cartas especiais', true]].map(([n, e]) => { const b = btn(n, () => muda({ e })); b.setAttribute('aria-pressed', r.e === e); return b; }), btn(`Doses: ${v}`, () => muda({ v: gira(VIDAS, v) }))] : TR(opt.mode) ? [btn(`Vai até ${r.p} pontos`, () => muda({ p: gira(PONTOS, r.p) })), btn(`Carta virada: ${r.c ? 'vale' : 'não vale'}`, () => muda({ c: !r.c }))] : [];
}
const regTxt = (g, r, n) => { r = regra(r); return g === 'capote' ? ` ${r.v || DOSES} doses para cada um. ${r.e ? 'Com cartas especiais.' : 'Modo raiz, sem cartas especiais.'}` : TR(g) ? ` Vai até ${r.p} pontos${r.c ? '' : ', sem carta virada'}.` : ''; };
const VZ = () => G && G.mode !== 'poker', vivo = p => TR(G.mode) || p.stack > 0; // no truco ninguém sai da mesa por ficar zerado
let sc, img = {}, G = null, run = 0, skip = false;
const cardEl = (c, tag = 'div') => c == null ? `<${tag} class="card bk"></${tag}>` : `<${tag} class="card ${(c & 3) % 3 ? 'v' : ''}" aria-label="${VAL[c >> 2]} ${SUIT[c & 3]}"><b>${VAL[c >> 2]}</b><i>${SUIT[c & 3]}</i><em>${SUIT[c & 3]}</em></${tag}>`;
const STOP = Symbol('stop');
const speed = () => skip ? .22 : ONLINE() ? (G.lag ? .12 : 1) : opt.fast ? .55 : 1;
const guard = async p => { const r = run, v = await p; if (r !== run) throw STOP; return v; };
const wait = ms => guard(new Promise(r => setTimeout(r, ms * speed())));
const D = ms => ms * speed();

// ---------- etiquetas ----------
let tags = [], potTag;
const mk = cls => { const e = document.createElement('div'); e.className = 'tag ' + cls; e.innerHTML = '<div></div>'; $('labels').append(e); return e; };
function buildTags() {
  $('labels').replaceChildren(); tags = G.ids.slice(1).map((id, i) => {
    const t = { plate: mk('nome'), top: mk('top'), bet: mk('b') };
    t.plate.onclick = () => G?.onpick?.(i + 1); return t;
  });
  tags.me = { bet: mk('b') }; potTag = mk('p');
}
function frame() {
  if (!G) return;
  const put = (e, [x, y]) => { const w = e.firstChild.offsetWidth / 2 + 4; x = Math.max(w, Math.min(innerWidth - w, x)); e.style.transform = `translate(${x}px,${y}px)`; };
  const ocup = [], cabe = (e, [x, y]) => { // a aposta desce até não tapar nenhuma placa nem outra aposta
    const w = e.firstChild.offsetWidth / 2, h = e.firstChild.offsetHeight; for (let n = 0; n < 4; n++) { const o = ocup.find(o => Math.abs(o[0] - x) < o[2] + w + 3 && y < o[1] + o[3] + 3 && o[1] < y + h + 3); if (!o) break; y = o[1] + o[3] + 4; } ocup.push([x, y, w, h]); put(e, [x, y]);
  };
  // o que está preso no alto da tela: placar e faixa das cartas. O nome desvia para baixo
  const FIXO = ['tento', 'ordem'].map(k => { const e = $(k), r = e.hidden ? null : e.getBoundingClientRect(); return r && r.width && r.top < 110 ? { x: r.left + r.width / 2, w: r.width / 2, b: r.bottom } : null; }).filter(Boolean);
  // o nome fica em cima da cabeça, nunca na mesa; se duas placas se encostam, a de trás sobe
  const nomes = tags.map((t, i) => { const [x, y] = sc.screen(i, 'top'), w = t.plate.firstChild.offsetWidth / 2, h = t.plate.firstChild.offsetHeight; if (sc.S.voo && (x < -60 || x > innerWidth + 60)) return { t, w: 0, fora: true, y: -9999 }; return { t, w, h, x: Math.max(w + 4, Math.min(innerWidth - w - 4, x)), y: y - h }; }).sort((a, b) => b.y - a.y);
  nomes.forEach((a, k) => { if (a.fora) { put(a.t.plate, [-999, -999]); put(a.t.top, [-999, -999]); return; } if (a.w) for (let n = 0; n < 4; n++) { const o = nomes.slice(0, k).find(o => o.w && Math.abs(o.x - a.x) < o.w + a.w + 3 && a.y < o.y + o.h + 3 && o.y < a.y + a.h + 3); if (!o) break; a.y = o.y - a.h - 4; } for (const o of FIXO) if (Math.abs(o.x - a.x) < o.w + a.w + 4 && a.y < o.b + 4) a.y = o.b + 4; a.y = Math.max(50, a.y); put(a.t.plate, [a.x, a.y]); put(a.t.top, [a.x, a.y - 4]); });
  tags.forEach((t, i) => { if (t.bet.firstChild.firstChild) cabe(t.bet, sc.screen(i, 'bet')); });
  put(tags.me.bet, sc.screen(-1, 'bet')); put(potTag, sc.screen(0, VZ() ? 'vale' : 'pot'));
}
const line = (cls, s) => { const e = document.createElement('div'); e.className = cls; e.textContent = s; return e; };
function draw() {
  if (VZ()) return V.draw(); const t = G.t;
  tags.forEach((e, i) => {
    const p = t.p[i + 1], d = e.plate.firstChild; e.plate.hidden = !G.in[i + 1];
    d.innerHTML = '<div class="plate"><b></b><span></span></div>'; d.querySelector('b').textContent = nameOf(i + 1); d.querySelector('span').textContent = p.allin && G.live ? 'Tudo na mesa' : p.stack;
    e.plate.classList.toggle('vez', G.live && t.phase === 'bet' && t.turn === i + 1); e.plate.classList.toggle('fora', p.fold && G.live);
    if (G.open[i + 1]) d.insertAdjacentHTML('beforeend', '<div class="mini">' + G.open[i + 1].map(c => cardEl(c)).join('') + '</div>');
    e.bet.firstChild.replaceChildren(...(p.bet && G.live ? [line('bet', p.bet)] : []));
  });
  const me = t.p[0]; tags.me.bet.firstChild.replaceChildren(...(me.bet && G.live ? [line('bet', me.bet)] : []));
  potTag.firstChild.replaceChildren(...(G.live && G.pot ? [line('bet pote', 'Pote ' + G.pot)] : []));
  $('euFichas').textContent = me.allin && G.live ? 'Tudo na mesa' : me.stack;
  $('cartas').innerHTML = me.cards.map(c => cardEl(c, 'button')).join(''); $('cartas').classList.toggle('fold', me.fold);
  $('mao').textContent = G.espia ? 'Você está assistindo. Entra na próxima partida, ou antes se abrir lugar.' : !G.in[0] ? 'Suas tampinhas acabaram. Agora é só assistir.' : !me.cards.length ? '' : me.fold ? 'Você correu desta mão.' : handName(score([...me.cards, ...t.board])) + (G.nextCard != null ? `. Próxima na mesa: ${VAL[G.nextCard >> 2]}${SUIT[G.nextCard & 3]}` : '');
  if (!G.deadline) $('info').textContent = `Mão ${G.hand}, blinds ${t.sb}/${t.bb}`;
  const my = G.live && t.phase === 'bet' && t.turn === 0 && G.input;
  $('bMut').hidden = !G.mut; $('bMut').textContent = `Mutreta (${G.m[0]})`; $('bMut').disabled = !my || G.busy || !G.m[0] || G.used[0]; $('bPapo').disabled = G.espia || G.taunted || (!ONLINE() && (!G.live || me.fold));
}
let avT; function say(s, ms = 0) { clearTimeout(avT); $('aviso').textContent = s; if (ms) avT = setTimeout(() => $('aviso').textContent = '', ms); }
function talk(i, s, ms = 2300) {
  if (i === 0) { const e = $('euFala'); e.textContent = s; e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, ms); return; }
  const d = tags[i - 1]?.top.firstChild; if (!d) return; d.querySelector('.fala')?.remove(); const b = line('fala', s); d.prepend(b); sc.talk(i - 1, Math.min(1.3, s.length * .05)); setTimeout(() => b.remove(), ms);
}
function tique(i) {
  const p = BY[G.t.p[i].id]; sc.act(i - 1, p.tell, 2.3); const b = line('tique', p.tique); tags[i - 1].top.firstChild.append(b); setTimeout(() => b.remove(), 2900);
}

// ---------- partida ----------
// role: solo = contra o computador | host = esta aba comanda a mesa online | guest = repete o que a mesa manda
const nameOf = i => G.nm?.[i] || BY[G.ids[i]].n;
// segundos por jogada na mesa online; quem abre a mesa escolhe
const TURNS = [10, 15, 20], turnOk = n => TURNS.includes(n) ? n : 20, tempo = (g, n) => MO(g) === 'poker' ? turnOk(n) : 10, ONLINE = () => G && G.role !== 'solo';
function sit(s) {
  run++; skip = false; const mode = MO(s.mode), t = mode === 'poker' ? new Table(s.ids, START) : novaMesa(mode, s.ids, undefined, s.reg); s.stacks?.forEach((x, i) => t.p[i].stack = x); t.dealer = s.dealer ?? Math.random() * s.ids.length | 0; const d0 = s.d0;
  onde = CENAS.includes(s.cen) ? s.cen : s.role === 'guest' ? onde : sorteia();
  if (O) { O.fim = null; if (O.quer) { O.quer = false; O.room.presence({ rv: null }).catch(() => {}); } } $('festa').hidden = true; sc.solta();
  G = { mode, reg: regra(s.reg), espia: !!s.espia, est: s.est || s.ids.map(() => ({ g: 0, t: 0, c: 0, z: 0, x: 0 })), cen: onde, d0, gid: s.gid, extra: s.extra || [], turn: tempo(mode, s.turn), role: s.role || 'solo', who: s.who || [], nm: s.nm || null, rot: s.rot || 0, ids: s.ids, t, hand: s.hand || 0, mut: s.mut, m: s.m || s.ids.map(() => 1), notes: s.notes || {}, in: t.p.map(p => TR(mode) || p.stack > 0), open: {}, used: {}, live: false, pot: 0, n: 0, pos: 0 };
  if (dlg.open) dlg.close();
  document.body.dataset.modo = mode === 'poker' ? 'poker' : 'vaza'; $('tento').hidden = mode === 'poker'; $('ordem').hidden = true; $('ordem').dataset.k = ''; $('mesa').classList.remove('assiste'); sc.S.K = 2; $('cartas').dataset.n = 2; $('bReage').hidden = $('lado').hidden = G.espia; $('reacoes').hidden = true;
  sc.cenario(onde); sc.clear(); sc.doses(null); sc.S.pinga = mode === 'capote'; sc.S.pele = BY[s.ids[0]]?.skin; sc.seat(s.ids.slice(1).map(id => BY[id])); G.in.forEach((x, i) => { if (i && !x) (mode === 'capote' ? sc.capota : sc.gone)(i - 1, true); }); if (VZ()) V.pinga();
  $('menu').hidden = true; $('topo').hidden = $('mesa').hidden = false; $('euImg').src = img[s.ids[0]]; $('euNome').textContent = nameOf(0); $('acoes').replaceChildren(); buildTags(); ui(); draw();
  ({ solo: loop, host: hostLoop, guest: follow })[G.role]().catch(e => { if (e !== STOP) { console.error(e); say('Deu ruim nesta mão. Abra o menu para sair da mesa.'); } });
}
function keep() { if (G.role === 'solo') save('game', { mode: G.mode, ids: G.ids, stacks: G.t.p.map(p => p.stack), dealer: G.t.dealer, hand: G.hand, mut: G.mut, m: G.m, notes: G.notes, cen: G.cen, reg: G.reg, est: G.est }); }
function newGame() {
  const o = PEOPLE.map(p => p.id).filter(i => i !== opt.me).sort(() => Math.random() - .5).slice(0, N());
  save('game', null); sit({ mode: opt.mode, reg: opt.reg, ids: [opt.me, ...o], mut: opt.mode === 'poker' && opt.mut });
}
function revanche() { save('game', null); sit({ mode: G.mode, reg: G.reg, ids: G.ids, mut: G.mut }); } // mesma turma, tudo zerado
async function leaveSeat(i) { G.in[i] = false; if (G.mode === 'capote') return V.capota(i); if (!i) { snd.fx('lose'); G.t.p[0].cards = []; talk(0, 'Fiquei sem tampinha!', 4000); draw(); return; } talk(i, pick(['Fiquei sem tampinha. Fui!', 'Alguém paga meu pastel?', 'Vou pra casa, amanhã tem mais.']), 2200); sc.act(i - 1, 'triste', 2); await wait(1900); await guard(sc.gone(i - 1)); draw(); }
async function loop() {
  if (VZ()) return V.loop();
  for (;;) {
    keep(); await hand();
    const t = G.t;
    for (let i = 1; i < t.p.length; i++) if (G.in[i] && !t.p[i].stack) await leaveSeat(i);
    if (!t.p[0].stack) {
      snd.fx('lose');
      rec.d++; save('rec', rec); save('game', null);
      if (await ask('Acabaram suas tampinhas', `Você saiu da mesa na mão ${G.hand}. Quem fica sem tampinha não joga mais.`, 'Revanche', 'Voltar ao menu', resumo(1).l)) revanche(); else menu(); return;
    }
    if (t.p.filter(p => p.stack).length === 1) {
      rec.v++; save('rec', rec); save('game', null); const r = resumo(0); await festa(r, 3400);
      if (await ask('A mesa é sua!', `${r.sub} Você leva ${t.p[0].stack} tampinhas pra casa.`.replace('Limpou', 'Você limpou'), 'Revanche', 'Voltar ao menu', r.l)) revanche(); else menu(); return;
    }
  }
}
const fresh = () => { skip = false; Object.assign(G, { open: {}, tells: [], known: {}, heat: {}, taunted: false, used: {}, nextCard: null, pot: 0, n: 0, input: false, deadline: 0 }); sc.clear(); $('acoes').replaceChildren(); $('flagra').hidden = $('palco').hidden = true; };
async function hand() {
  if (VZ()) return V.hand();
  const t = G.t; G.hand++; const l = Math.min(SBS.length - 1, (G.hand - 1) / EVERY | 0), up = SBS[l] !== t.sb && G.hand > 1; t.sb = SBS[l]; t.bb = 2 * t.sb;
  if (G.hand > 1 && (G.hand - 1) % 4 === 0) G.m = G.m.map(x => Math.min(2, x + 1));
  fresh(); const st = t.p.map(p => p.stack); t.start(G.d0); G.d0 = undefined;
  if (G.role === 'host') {
    const cs = await guard(Promise.all(t.p.map((p, i) => G.who[i] && p.cards.length ? seal(G.who[i].pub, p.cards) : 0)));
    G.log = { k: G.gid + '.' + G.hand, hd: { h: G.hand, d: t.dealer, sb: t.sb, st, m: G.m, mut: G.mut, cs, cn: G.cen, rg: G.reg, ids: G.ids, nm: G.nm, w: whoList(), pub, up, tt: G.turn }, ev: [] }; publish();
    G.extra.splice(0).forEach(([i, s]) => speak(i, s));
  }
  await begin(t.p[0].cards, up);
  while (t.phase !== 'end') {
    if (t.phase === 'deal') { await street(); continue; }
    const i = t.turn; onTurn(); if (i === 0) await mine(); else if (G.who[i] && !gone(i)) await human(i); else await bot(i);
  }
  await end();
}
const onTurn = () => { const i = G.t.turn; sc.lookAt(i - 1); G.deadline = (ONLINE() || VZ()) && !(!i && G.espia) && (!i || G.who[i]) ? Date.now() + G.turn * 1000 : 0; draw(); };
// Distribui na tela; mine = minhas duas cartas
async function begin(mineCards, up) {
  const t = G.t, plays = t.p.map(p => !p.fold); G.live = true;
  G.ids.forEach((_, i) => i && sc.set(i - 1, { fold: 0, mood: 0 }));
  t.p[0].cards = []; draw(); if (up) say(`Os blinds subiram: ${t.sb}/${t.bb}`, 2400);
  await guard(sc.dealer(t.dealer - 1)); await blind();
  for (let k = 0; k < 2; k++) for (let n = 1; n <= t.p.length; n++) { const i = (t.dealer + n) % t.p.length; if (!plays[i]) continue; snd.fx('card'); const p = sc.dealTo(i - 1, k, D(300)); await wait(110); if (!i) guard(p).then(() => { t.p[0].cards = mineCards.slice(0, k + 1); draw(); }).catch(() => {}); }
  await wait(330); t.p[0].cards = mineCards; draw();
}
async function blind() { const t = G.t; snd.fx('caps'); await guard(Promise.all([t.sbi, t.bbi].map(i => sc.bet(i - 1, t.p[i].bet, t.bb, D(350))))); draw(); }
async function street(given) {
  const t = G.t; G.pot = t.pot; G.nextCard = null; G.deadline = 0; snd.fx('caps'); const c = t.deal(given); send(['d', c]); const ph = t.phase; t.phase = 'deal';
  draw(); await guard(sc.collect(G.pot, t.bb, D(380)));
  const b = t.board; t.board = b.slice(0, b.length - c.length); c.forEach((_, i) => setTimeout(() => snd.fx('card'), D(i * 200)));
  await guard(sc.board(c, D(420))); t.board = b; t.phase = ph; draw();
  if (t.live.filter(p => !p.allin).length < 2 && b.length < 5) await wait(900); else await wait(250);
}
const type = (r, l) => r.type === 'fold' ? 'Corri' : r.allin && r.type === 'raise' ? 'Tudo!' : r.type === 'raise' ? 'Aumentei para ' + r.to : l ? 'Paguei ' + r.paid : 'Mesa';
function apply(a, line2) {
  const t = G.t, i = t.turn, call = t.legal(i).call, r = t.act(a.type, a.to), s = i - 1; G.n++; G.deadline = 0;
  send(['a', i, r.type[0], r.to]);
  if (r.type === 'fold') { G.est[i].c++; snd.fx('fold'); sc.set(s, { fold: 1 }); sc.muck(s); }
  else if (r.type === 'raise' || call) { snd.fx('caps'); sc.act(s, 'aposta', .6); sc.bet(s, r.to, t.bb, D(330)); }
  else { snd.fx('knock'); sc.act(s, 'batuca', .5); }
  if (line2) speak(i, line2); draw();
  if (i || G.espia) say(`${nameOf(i)}: ${type(r, call)}`, 1900);
}
async function bot(i) {
  const t = G.t, p = BY[t.p[i].id]; await wait(500 + Math.random() * 500);
  if (G.mut && G.m[i] && !G.used[i] && Math.random() < .13) { const foes = t.live.filter(q => q !== t.p[i]).map(q => t.p.indexOf(q)), c = t.p[i].cards; await (Math.random() < .5 ? doTrick(i, 'pick', pick(foes)) : doTrick(i, 'troca', c[0] >> 2 < c[1] >> 2 ? 0 : 1)); }
  const d = decide(t, i, p, { heat: G.heat[i] || 0, known: G.known[i] || [] });
  if (d.type === 'raise' && Math.random() < (d.bluff ? .8 : .14)) { tique(i); send(['t', i]); G.tells.push({ i, bluff: d.bluff }); await wait(1500); }
  const l = t.legal(i), tudo = p.tudo && d.type === 'raise' && d.to >= t.p[i].stack + t.p[i].bet, quiet = d.type === 'call' && !l.call;
  apply(d, tudo ? p.tudo : !quiet && Math.random() < .5 ? pick(d.type === 'raise' ? p.up : d.type === 'fold' ? p.fold : p.call) : ''); await wait(750);
}

// ---------- mutretas ----------
// Quem é pego paga um blind grande a quem flagrou
function fine(from, to, n) { const a = G.t.p[from]; n ??= Math.min(G.t.bb, Math.max(0, a.stack - 1)); a.stack -= n; G.t.p[to].stack += n; return n; }
function flagra(i, f) { const b = $('flagra'), on = i !== 0 && G.in[0] && !G.espia; b.hidden = !on; b.onclick = () => { b.hidden = true; f(); }; if (i) { sc.act(i - 1, 'mesa', 2.2); say(`${nameOf(i)} mexeu embaixo da mesa...`, 2200); } }
async function doTrick(i, w, arg) {
  const t = G.t, p = t.p[i], host = G.role === 'host', rivals = t.p.map((_, j) => j).filter(j => j !== i && G.in[j] && !t.p[j].fold); let by = -1;
  G.m[i]--; G.used[i] = true;
  if (i || host) {
    send(['x', i]); const mark = G.log?.ev.length; let me = false; flagra(i, () => me = true); if (!i) { say('Mão embaixo da mesa... disfarça.', 2200); draw(); }
    try { for (let k = 0; k < 23 && by < 0; k++) { await guard(new Promise(r => setTimeout(r, 100))); if (me) by = 0; else if (host) by = G.who.findIndex((h, j) => { const q = h && j !== i && G.in[j] && pres(j)?.pega; return q && q.k === G.log.k && q.n === mark; }); } } finally { $('flagra').hidden = true; }
  }
  const eyes = rivals.filter(j => j && !G.who[j]);
  if (by < 0 && (!i || G.who[i]) && eyes.length && Math.random() < (host ? .15 : .25)) by = pick(eyes);
  const n = by >= 0 ? fine(i, by) : 0; let priv = null;
  if (by < 0) {
    if (w === 'pick') { const k = Math.random() * 2 | 0; priv = [t.p[arg].cards[k], k]; if (rivals.length === 1) G.known[i] = [priv[0]]; }
    else if (w === 'troca') { p.cards = p.cards.slice(); p.cards[arg] = t.deck.shift(); priv = [p.cards[arg]]; }
    else priv = [t.deck[t.deck.length - 1]];
  }
  if (host) send(['y', i, w, by, n, arg, priv && G.who[i] ? await guard(seal(G.who[i].pub, priv)) : 0]);
  await showTrick(i, w, by, n, arg, priv);
}
async function showTrick(i, w, by, n, arg, priv) {
  const t = G.t, nm = j => nameOf(j); snd.fx(by >= 0 ? 'caught' : 'trick');
  if (by >= 0) {
    if (by) { sc.act(by - 1, 'festa', 1.2); talk(by, 'Peguei no pulo!'); }
    say(!i && !G.espia ? `Te pegaram! Você pagou ${n} para ${nm(by)}.` : !by && !G.espia ? `Flagrante! ${nm(i)} pagou ${n} pra você.` : `${nm(by)} flagrou ${nm(i)} e levou ${n}.`, 2600);
    if (i) talk(i, pick(['Que isso, foi sem querer!', 'Caiu, gente!', 'Eu tava amarrando o tênis!']));
  } else if (!i) {
    if (!priv) say('Deu certo.', 1500);
    else if (w === 'pick') { G.open[arg] = priv[1] ? [null, priv[0]] : [priv[0], null]; say('Só você viu. Disfarça.', 2200); }
    else if (w === 'troca') { t.p[0].cards[arg] = priv[0]; say('Carta trocada. Ninguém viu.', 2200); }
    else { G.nextCard = priv[0]; say(`A próxima é ${VAL[priv[0] >> 2]}${SUIT[priv[0] & 3]}.`, 2600); }
  } else say(G.who[i] ? `${nm(i)} aprontou alguma e ninguém pegou.` : w === 'pick' ? `${nm(i)} espiou uma carta de ${arg || G.espia ? nm(arg) : 'você'}.` : `${nm(i)} trocou uma carta por baixo da mesa.`, 2300);
  draw(); if (i || G.role === 'host') await wait(1300);
}

// ---------- minha vez ----------
const btn = (t, f, c = '') => { const b = document.createElement('button'); b.className = c; b.textContent = t; b.onclick = f; return b; };
function shut() { G.input = false; G.onpick = null; G.main = null; clearTimeout(G.clock); $('palco').hidden = true; tags.forEach(e => e.plate.classList.remove('pick')); $('cartas').classList.remove('troca'); $('acoes').replaceChildren(); }
function openInput(done) {
  const t = G.t; G.input = true; snd.fx('turn'); zum(); draw(); const go = a => { shut(); draw(); done(a); };
  if (ONLINE()) G.clock = setTimeout(() => go({ type: t.legal(0).call ? 'fold' : 'call' }), G.turn * 1000);
  G.main = () => {
    const l = t.legal(0); G.onpick = null; tags.forEach(e => e.plate.classList.remove('pick')); $('cartas').classList.remove('troca');
    const a = [btn(l.call ? (l.call >= t.p[0].stack ? `Pagar tudo (${l.call})` : `Pagar ${l.call}`) : 'Passar', () => go({ type: 'call' }), 'sim')];
    if (l.call) a.unshift(btn('Correr', () => go({ type: 'fold' }), 'no')); if (l.raise) a.push(btn(l.call || t.cur ? 'Aumentar' : 'Apostar', () => raise(l)));
    $('acoes').replaceChildren(...a); ui();
  };
  const raise = l => {
    const w = document.createElement('div'); w.className = 'sobe'; const lab = document.createElement('label'), o = document.createElement('output'), r = document.createElement('input');
    r.type = 'range'; r.id = 'valor'; r.min = l.min; r.max = l.max; r.step = 5; r.value = l.min; r.setAttribute('aria-label', 'Valor da aposta');
    const val = () => +r.value > l.max - 5 ? l.max : +r.value, ok = btn('', () => go({ type: 'raise', to: val() }), 'sim dois'), sh = () => { o.textContent = val(); ok.textContent = val() === l.max ? 'Apostar tudo!' : 'Subir para ' + val(); };
    const set = v => { r.value = Math.max(l.min, Math.min(l.max, v)); if (v >= l.max) r.value = l.max; sh(); }, base = t.p[0].bet + l.call, pot = t.pot + l.call; r.oninput = sh; lab.append(o, r);
    w.append(lab, btn('Meio pote', () => set(Math.round((base + pot / 2) / 5) * 5)), btn('Pote', () => set(Math.round((base + pot) / 5) * 5)), btn('Tudo', () => { r.max = l.max + 5; r.value = l.max + 5; sh(); }), btn('Voltar', G.main, 'no'), ok);
    $('acoes').replaceChildren(w); sh(); ui();
  };
  G.main();
}
async function mine() {
  const a = await guard(new Promise(openInput)); apply(a); ui();
  if (a.type === 'fold' && !ONLINE()) $('acoes').replaceChildren(btn('Acelerar até o fim da mão', e => { skip = true; e.target.remove(); }));
  await wait(500);
}
function trick() {
  const t = G.t, use = async (w, arg) => {
    if (!G.input) return;
    if (G.role === 'guest') { G.m[0]--; G.used[0] = true; O.room.presence({ mut: { k: G.key, w, a: w === 'pick' ? back(arg) : arg } }).catch(() => {}); shut(); $('acoes').replaceChildren(line('', 'Mão embaixo da mesa...')); draw(); return; }
    const m = G.main; clearTimeout(G.clock); G.busy = true; $('acoes').replaceChildren(); try { await doTrick(0, w, arg); } catch (e) { if (e !== STOP) throw e; return; } finally { if (G) G.busy = false; }
    if (ONLINE()) { G.deadline = Date.now() + G.turn * 1000; const b = m; G.clock = setTimeout(() => { b(); $('acoes').querySelector(t.legal(0).call ? '.no' : '.sim')?.click(); }, G.turn * 1000); } m(); draw();
  };
  dialog(`<h2>Mutreta</h2><p>Você tem ${G.m[0]}. Só dá para usar uma por mão, e a cada quatro mãos chega outra. ${ONLINE() ? 'A mesa inteira tem dois segundos para apertar "Peguei no pulo!".' : 'A chance de te pegarem no pulo é de 1 em 4.'} Se te flagrarem, você paga ${t.bb} e a mutreta falha.</p><div class="col"></div>`, d => {
    const c = d.querySelector('.col'), it = (n, s, f, off) => { const b = btn(n, () => { closeD(); if (G?.input) f(); }); const e = document.createElement('small'); e.textContent = s; b.append(e); b.disabled = off; c.append(b); };
    it('Espiar', 'Veja uma carta de um adversário.', () => { say('Toque no nome de quem você quer espiar.'); choose('pick'); G.onpick = i => { if (!t.p[i].fold) { say(''); use('pick', i); } }; });
    it('Trocar carta', 'Devolva uma das suas e pegue outra do baralho.', () => { say('Toque na carta que vai embora.'); choose('troca'); G.swap = k => { say(''); $('cartas').classList.remove('troca'); use('troca', k); }; });
    it('Adivinhar', 'Descubra a próxima carta que vai abrir na mesa.', () => use('prox', 0), t.board.length === 5);
  });
}
function choose(w) {
  if (w === 'pick') tags.forEach((e, i) => e.plate.classList.toggle('pick', !G.t.p[i + 1].fold)); else $('cartas').classList.add('troca');
  $('acoes').replaceChildren(btn('Deixa pra lá', () => { say(''); G.main?.(); }, 'no'));
}
$('cartas').onclick = e => { const b = e.target.closest('.card'); if (b && G?.input && VZ()) { V.toca([...$('cartas').children].indexOf(b)); return; } if (b && G?.input && $('cartas').classList.contains('troca')) G.swap([...$('cartas').children].indexOf(b)); };
$('bMut').onclick = trick;

// ---------- conversa ----------
const speak = (i, s) => { talk(i, s); send(['s', i, s]); };
function taunt(i, s) { // roda em quem comanda a mesa
  speak(i, s); if (!G.live) return; const first = !(G.tauntedBy ??= {})[i + '.' + G.hand]; G.tauntedBy[i + '.' + G.hand] = 1; if (!first) return;
  const l = G.t.p.map((_, j) => j).filter(j => j && j !== i && !G.who[j] && !G.t.p[j].fold); l.forEach(j => { if (Math.random() < BY[G.t.p[j].id].pavio) { G.heat[j] = 1; sc.set(j - 1, { mood: 1 }); } });
  const j = pick(l), r = run; if (j) setTimeout(() => { if (r === run) speak(j, pick(BY[G.t.p[j].id].re)); }, 900);
}
$('bPapo').onclick = () => {
  const on = ONLINE(), out = s => { closeD(); s = s.trim().slice(0, 60); if (!G || !s) return; G.taunted = true; draw(); if (on) setTimeout(() => { if (G) { G.taunted = false; draw(); } }, 2500); if (G.role === 'guest') { talk(0, s); O.room.presence({ papo: { q: Date.now(), s } }).catch(() => {}); } else taunt(0, s); };
  dialog(`<h2>Provocar</h2><p>${on ? 'Todo mundo na mesa lê. ' : 'Uma vez por mão. '}Personagem do computador com pavio curto passa a pagar aposta que não devia.</p>` + (on ? '<form class="papo"><input id="papoTxt" maxlength="60" autocomplete="off" placeholder="Escreva sua provocação" aria-label="Sua mensagem"><button class="sim">Falar</button></form>' : '') + '<div class="col"></div>', d => { TAUNT.forEach(s => d.querySelector('.col').append(btn(s, () => out(s)))); if (on) d.querySelector('form').onsubmit = e => { e.preventDefault(); out($('papoTxt').value); }; });
};

// ---------- fim da mão ----------
async function end() {
  const t = G.t, me = t.p[0]; G.pot = t.pot; G.deadline = 0; sc.lookAt(-1); draw(); const bb = t.bb, live = t.live.map(p => t.p.indexOf(p)), show = live.length > 1;
  send(['e', show ? live.map(i => [i, t.p[i].cards]) : [], G.tells.map(x => [x.i, x.bluff ? 1 : 0])]);
  t.p.forEach(p => p.bet = 0); draw(); await guard(sc.collect(G.pot, bb, D(350))); skip = false;
  if (show) for (const i of live) if (i) { snd.fx('card'); await guard(sc.reveal(i - 1, t.p[i].cards)); G.open[i] = t.p[i].cards; draw(); await wait(350); }
  const total = G.pot, r = t.finish(), w = Object.keys(r.win).map(Number), top = w.reduce((a, b) => r.win[b] > r.win[a] ? b : a, w[0]);
  G.tells.forEach(({ i, bluff }) => { const n = G.notes[t.p[i].id] ??= { v: 0, b: 0, s: 0 }; n.v++; if (show && G.open[i] === t.p[i].cards) { n.s++; if (bluff) n.b++; } });
  if (show) sc.glow(best(t.p[top].cards, t.board, r.score[top]), t.board);
  const nome = i => i || G.espia ? nameOf(i) : 'Você'; w.forEach(i => { G.est[i].g++; G.est[i].x = Math.max(G.est[i].x, r.win[i]); });
  say(w.length > 1 ? `${w.map(nome).join(' e ')} dividem ${total}` : `${nome(top)} ${top || G.espia ? 'leva' : 'levou'} ${total}` + (show ? `. ${handName(r.score[top])}` : ''));
  snd.fx(r.win[0] ? 'win' : 'caps'); w.forEach(i => { if (i) { sc.act(i - 1, 'festa', 1.8); sc.set(i - 1, { mood: -1 }); if (!G.who[i]) talk(i, pick(BY[t.p[i].id].win), 3000); } });
  live.forEach(i => { if (i && !r.win[i]) sc.act(i - 1, 'triste', 1.8); });
  await guard(Promise.all(w.map(i => sc.award(i - 1, r.win[i], bb, D(650))))); G.live = false; draw(); keep();
  if (show && !me.fold) $('mao').textContent = 'Você tinha: ' + handName(r.score[0]);
  if (ONLINE()) { $('acoes').replaceChildren(line('', 'A próxima mão já vem')); ui(); if (G.role === 'host') await wait(show ? 6000 : 3000); return; }
  await guard(new Promise(res => { const b = btn(t.p[0].stack && t.p.filter(p => p.stack).length > 1 ? 'Próxima mão' : 'Continuar', res, 'sim'); $('acoes').replaceChildren(b); ui(); })); $('acoes').replaceChildren(); say('');
}
function best(h, b, s) { const a = [...h, ...b]; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) { const c = a.filter((_, k) => k !== i && k !== j); if (score(c) === s) return c; } return a; }

// ---------- mesa online: quem comanda ----------
// Cada aba publica só o próprio estado. Quem comanda publica o diário da mão inteira, então quem cai e volta repete tudo do começo.
let R0 = null, O = null;
// A mesa sempre tem alguém no comando. O número ep cresce a cada troca: vale quem tiver o maior.
const newTable = (room, code, host) => ({ room, code, host, list: [], said: '', ep: 1, dead: new Set(), book: new Map(), last: null, beat: Date.now(), mark: '', lost: 0 });
const token = on => { const seats = seatsNow(); O.said = ''; O.room.presence({ host: { seats, g: opt.mode, rg: opt.reg, n: N(), bots: opt.bots, turn: opt.turn, ep: O.ep, on } }).catch(() => {}); };
function chief() {
  const ok = O.crew?.length ? new Set(O.crew) : null;
  return O.room.peers().filter(p => !p.sameTab && Array.isArray(p.presence.host?.seats) && (!ok || ok.has(p.peer) || p.peer === O.host)).map(p => ({ peer: p.peer, ep: p.presence.host.ep | 0 })).sort((a, b) => b.ep - a.ep || (a.peer < b.peer ? -1 : 1))[0];
}
function meet() { for (const p of O.room.peers()) { const j = p.presence.j; if (!p.sameTab && j && BY[j.ch] && typeof j.pub === 'string') O.book.set(p.peer, { peer: p.peer, by: p.by, cid: String(j.c), ch: j.ch, nm: clean(j.nm, j.ch), pub: j.pub, q: p.presence.papo?.q }); } }
// Quem assume se o comando cair: primeiro quem ainda tem tampinha, na ordem da mesa
function heir() {
  const l = O.last?.hd, seats = l ? l.w.map((p, i) => [p, l.st[i] > 0 ? 0 : 1]).filter(x => x[0]).sort((a, b) => a[1] - b[1]).map(x => x[0]) : O.crew || [];
  return seats.find(p => !O.dead.has(p) && (p === O.me || live(p)));
}
const has = c => O.last?.ev.some(e => e && e[0] === c);
let beatAt = 0;
setInterval(() => {
  const now = Date.now(), slept = now - beatAt > 5000; beatAt = now; if (!O?.host || !O.me) return;
  if (slept || !O.room.connected()) { O.beat = now; O.lost = 0; return; }
  const h = live(O.host), quiet = G ? now - O.beat > (has('e') ? 30000 : G.turn * 2000 + 15000) : false, waiting = h && O.pend && !h.presence.host;
  if (h && !quiet && !waiting) { O.lost = O.pend = 0; return; }
  if (!quiet && now - (O.lost ||= now) < (waiting ? 8000 : 5000)) return;
  if (G && has('w')) return; // já acabou: a troca acontece na sala de espera
  const next = O.dead.add(O.host) && heir(); O.lost = 0; O.beat = now;
  if (!next) { menu(); dialog('<h2>A mesa fechou</h2><p>Todo mundo que estava jogando saiu.</p>'); return; }
  if (next === O.me) { O.dead.delete(O.host); takeover(); } else { O.host = next; O.pend = 1; if (G) say('Quem comandava a mesa caiu. A partida já volta...', 6000); }
}, 1000);
function takeover() {
  const l = O.last, old = O.book.get(O.host)?.nm, done = l && has('e');
  if (G && done && (G.live || G.pos < l.ev.length) && (O.tries = (O.tries | 0) + 1) < 12) { O.lost = Date.now() - 4000; return; } // espera a mão terminar na tela
  O.tries = O.pend = 0; O.ep++; O.said = '';
  if (!l || !G) { // sala de espera
    const info = O.info; if (info) { opt.mode = MO(info.g); opt.reg = regra(info.rg); setN(info.n); opt.bots = !!info.bots; if (opt.mode === 'poker') opt.turn = turnOk(info.turn); }
    const my = O.seats?.find(x => x[0] === O.me); if (my) opt.me = my[1]; O.host = null; O.list = []; O.last = null; tellMe(); hostSync(); return;
  }
  const s0 = l.hd.w.indexOf(O.me), h = l.hd, n = h.ids.length, rot = a => a.map((_, i) => a[(i + s0) % n]), keepNow = done && !G.live;
  const stacks = keepNow ? G.t.p.map(p => p.stack) : rot(h.st), m = keepNow ? G.m.slice() : rot(h.m), who = rot(h.w).map(p => p && p !== O.me ? O.book.get(p) || null : null), d = (h.d - s0 + n) % n;
  opt.me = h.ids[s0]; opt.mode = MO(h.g); opt.reg = regra(h.rg); setN(n - 1); if (opt.mode === 'poker') opt.turn = turnOk(h.tt); if (opt.mode === 'poker') opt.mut = !!h.mut; opt.bots = O.info ? !!O.info.bots : opt.bots;
  O.host = null; O.last = null; O.list = who.filter(w => w && live(w.peer)).map(w => ({ ...w, want: w.ch, ch: rot(h.ids)[who.indexOf(w)] }));
  token(1); sign(O.list.length + 1, 1, who.slice(1).some((w, i) => !w && (TR(h.g) || stacks[i + 1])) ? 1 : 0);
  stay(); sit({ mode: h.g, cen: h.cn, reg: h.rg, est: G.est, role: 'host', ids: rot(h.ids), nm: rot(names(h)), who, stacks, m, mut: !!h.mut, turn: h.tt, hand: keepNow ? h.h : h.h - 1, dealer: d, d0: keepNow ? undefined : d, gid: Math.random().toString(36).slice(2, 7), extra: [[0, keepNow ? 'Agora eu cuido da mesa.' : 'Recomeça a mão! Agora eu cuido da mesa.']] });
  toast(`${old || 'Quem abriu a mesa'} caiu. A mesa continua com você no comando.`, 'Beleza', null, 6000);
}
// Voltei de uma queda e outra pessoa já assumiu: devolvo o comando e sigo como convidado
function demote(c) {
  O.host = c.peer; O.ep = c.ep; O.said = ''; O.dead.clear(); O.beat = Date.now(); O.list = []; O.last = null; O.crew = null;
  O.room.presence({ host: null, log: null }).catch(() => {}); R0.presence({ mesa: null }).catch(() => {}); if (G) { run++; G = null; skip = false; home(); } guestSync();
}
// ---------- reações ----------
const REACT = ['😂', '👏', '😱', '😭', '🤥', '🔥'];
const FRASES = ['Boa!', 'Bora, joga logo!', 'Tá blefando!', 'Foi pura sorte!', 'Que azar...', 'Confia em mim!', 'Respeita!', 'Mais uma!'];
function pop(i, e) {
  if (G && FRASES.includes(e)) { talk(i, e, 3000); snd.fx('knock'); return; }
  if (!G || !REACT.includes(e)) return; const at = i ? tags[i - 1]?.top.firstChild : $('mesa'); if (!at) return; at.querySelector(':scope>.reage')?.remove();
  const b = line('reage', e); at.append(b); snd.fx('knock'); if (i && G.in[i]) { sc.talk(i - 1, .5); if (e === '👏') sc.act(i - 1, 'festa', 1.2); if (e === '😭') sc.act(i - 1, 'triste', 1.4); } setTimeout(() => b.remove(), 2600);
}
function hearts() { // cada pessoa publica a própria reação; todo mundo lê direto
  for (const p of O.room.peers()) { const x = p.presence.rea; if (p.sameTab) continue; const old = O.rq?.get(p.peer); (O.rq ??= new Map()).set(p.peer, x?.q || 0); if (!x || old === undefined || old === x.q || !G) continue; const i = G.who.findIndex(w => w?.peer === p.peer); if (i > 0) pop(i, x.e); }
}
$('reacoes').append(...[...REACT, ...FRASES].map((e, k) => { const b = btn(e, () => {
  $('reacoes').hidden = true; if (!G || $('bReage').disabled) return; pop(0, e); $('bReage').disabled = true; setTimeout(() => $('bReage').disabled = false, 1200);
  if (ONLINE()) O.room.presence({ rea: { q: Date.now(), e } }).catch(() => {});
  else { const l = G.in.map((x, i) => x && i).filter(Boolean), r = run; if (Math.random() < .6) setTimeout(() => { if (r === run) pop(pick(l), pick(Math.random() < .5 ? REACT : FRASES)); }, 700); }
}); if (k < REACT.length) b.setAttribute('aria-label', ['Risada', 'Palmas', 'Susto', 'Choro', 'Mentira', 'Fogo'][k]); else b.className = 'frase'; return b; }));
$('bReage').onclick = () => { $('reacoes').hidden = !$('reacoes').hidden; };
const live = p => O?.room.peers().find(q => q.peer === p), pres = i => live(G.who[i]?.peer)?.presence, gone = i => !live(G.who[i].peer);
const whoList = () => G.ids.map((_, i) => i ? G.who[i]?.peer || 0 : O.me);
function publish() {
  let l = G.log; const big = () => JSON.stringify(l).length > 3300;
  if (big()) { l = { ...l, ev: l.ev.map((e, i) => e && e[0] === 's' && i < G.log.ev.length - 2 ? 0 : e) }; G.log = l; }
  O.room.presence({ log: l }).catch(e => console.warn('sala', e?.code));
}
function send(e) { if (G?.role === 'host' && G.log) { G.log.ev = [...G.log.ev, e]; publish(); } }
async function human(i) {
  const t = G.t, w = G.who[i]; let until = Date.now() + G.turn * 1000 + 2500, away = w.saiu ? 7000 : 0;
  for (;;) {
    await guard(new Promise(r => setTimeout(r, 120))); const p = pres(i);
    if (!p) { if ((away += 120) > 9000) { w.saiu = 1; say(`${nameOf(i)} caiu. O computador assume até voltar.`, 2600); return bot(i); } continue; } away = w.saiu = 0;
    const m = p.mut, a = p.act;
    if (G.mut && m && m.k === G.log.k && !G.used[i] && G.m[i] > 0) { const x = m.a | 0; if (m.w === 'pick' ? x !== i && t.p[x] && !t.p[x].fold : m.w === 'troca' ? x === 0 || x === 1 : m.w === 'prox' && t.board.length < 5) { await doTrick(i, m.w, x); until = Date.now() + G.turn * 1000 + 2500; G.deadline = until - 2500; continue; } }
    if (a && a.k === G.log.k && a.n === G.n && ['fold', 'call', 'raise'].includes(a.t)) { apply({ type: a.t, to: Number(a.to) || 0 }); return wait(500); }
    if (Date.now() > until) { apply({ type: t.legal(i).call ? 'fold' : 'call' }); return wait(500); }
  }
}
// Entradas, voltas e conversa de quem está conectado
function hostSync() {
  meet(); hearts(); { const c = chief(); if (c && (c.ep > O.ep || c.ep === O.ep && c.peer < O.me)) { demote(c); return; } }
  const ps = O.room.peers().filter(p => !p.sameTab && p.presence.j && BY[p.presence.j.ch] && typeof p.presence.j.pub === 'string').map(p => ({ peer: p.peer, by: p.by, cid: String(p.presence.j.c), ch: p.presence.j.ch, nm: clean(p.presence.j.nm, p.presence.j.ch), pub: p.presence.j.pub, papo: p.presence.papo }));
  if (!G) {
    O.list = O.list.filter(x => ps.some(p => p.peer === x.peer)); const free = c => c !== opt.me && !O.list.some(x => x.ch === c);
    for (const p of ps) { const x = O.list.find(q => q.peer === p.peer); if (!x) { if (O.list.length < N()) { const ch = free(p.ch) ? p.ch : PEOPLE.find(q => free(q.id)).id; O.list.push({ ...p, want: p.ch, ch }); } } else if (p.ch !== x.want) { x.want = p.ch; if (free(p.ch)) x.ch = p.ch; } else x.nm = p.nm; }
    announce(); waitRoom(); return;
  }
  G.who.forEach((w, i) => {
    if (!w) return; const now = ps.find(p => p.peer === w.peer);
    if (!now) { const again = ps.find(p => p.cid === w.cid && p.by === w.by && !G.who.some(q => q?.peer === p.peer)); if (again) { G.who[i] = { ...again, q: again.papo?.q }; reseat(i); toast(`${again.nm} voltou para a partida!`, 'Boa', null, 4000); } return; }
    if (now.pub !== w.pub) { G.who[i] = { ...now, q: w.q }; reseat(i); } // recarregou tão rápido que nem chegou a sair
    if (now.papo && now.papo.q !== w.q) { w.q = now.papo.q; taunt(i, String(now.papo.s).slice(0, 60)); }
  });
  O.queue = ps.filter(p => !G.who.some(w => w?.peer === p.peer));
}
async function reseat(i) { const l = G.log, c = G.t.dealt?.[i] || G.t.p[i].cards; if (!l) return; const s = c.length ? await seal(G.who[i].pub, c) : 0; if (G?.log !== l) return; const cs = l.hd.cs.slice(); cs[i] = s; G.log = { ...G.log, hd: { ...l.hd, cs, w: whoList() } }; publish(); }
const sign = (n, on, vaga) => R0.presence({ mesa: { c: O.code, g: opt.mode, ch: opt.me, nm: myName(), n, max: N() + 1, on, vaga } }).catch(() => {});
function announce() { const seats = seatsNow(), s = JSON.stringify([seats, opt.mode, opt.reg, N(), opt.bots, opt.turn, O.ep]); if (s === O.said) return; token(0); O.said = s; sign(seats.length, 0, 0); }
function startOnline() {
  const g = O.list.slice(), bots = PEOPLE.map(p => p.id).filter(c => c !== opt.me && !g.some(x => x.ch === c)).sort(() => Math.random() - .5).slice(0, opt.bots ? Math.max(0, N() - g.length) : 0);
  const o = [...g.map(x => [x.ch, x]), ...bots.map(c => [c, null])].sort(() => Math.random() - .5);
  token(1); sign(g.length + 1, 1, bots.length ? 1 : 0); stay(); const gid = Math.random().toString(36).slice(2, 7);
  stay(); sit({ mode: opt.mode, reg: opt.reg, ids: [opt.me, ...o.map(x => x[0])], who: [null, ...o.map(x => x[1])], nm: uniq([[0, 0, myName()], ...o.map(x => [0, 0, x[1]?.nm || BY[x[0]].n])]).map(x => x[2]), mut: opt.mode === 'poker' && opt.mut, turn: opt.turn, role: 'host', gid });
}
async function hostLoop() {
  await wait(50);
  for (;;) {
    const t = G.t; hostSync(); if (G?.t !== t) throw STOP; G.hum ??= {}; G.ids.forEach((c, i) => { if (!i || G.who[i]) G.hum[i] = G.who[i]?.ch || c; });
    for (const p of O.queue || []) { const i = t.p.findIndex((q, j) => j && vivo(q) && !G.who[j]); if (i > 0) { G.who[i] = p; G.nm = G.ids.map((_, k) => k === i ? p.nm : nameOf(k)); G.nm = uniq(G.nm.map(x => [0, 0, x])).map(x => x[2]); G.extra.push([i, 'Cheguei! Agora quem joga sou eu.']); } } O.queue = [];
    for (let i = 0; i < t.p.length; i++) if (G.in[i] && !vivo(t.p[i])) await leaveSeat(i);
    const fim = TR(G.mode) && t.p.some(p => p.stack >= t.fim), al = t.p.map((p, i) => i).filter(i => vivo(t.p[i]));
    if (fim || al.length === 1 || !al.some(i => !i || G.who[i])) { const w = al.reduce((a, b) => t.p[b].stack > t.p[a].stack ? b : a); send(['w', w, G.est.map(e => [e.g, e.t, e.c, e.z, e.x])]); marca(w); await champion(w); O.said = ''; O.list = O.list.filter(x => live(x.peer)); O.room.presence({ log: null }).catch(() => {}); toWait(); return; }
    await hand();
  }
}
// ---------- ranking: quem comanda a mesa registra a partida, e só vale com duas pessoas ou mais ----------
function marca(w) {
  const p = [...new Set(Object.values(G.hum || {}))], g = G.ids.map((_, k) => k).filter(k => (TR(G.mode) ? k % 2 === w % 2 : k === w) && (!k || G.who[k])).map(k => G.hum[k]);
  const m = valida({ i: `${O.code}-${G.gid}`, t: Date.now(), g: G.mode, p, w: [...new Set(g)] }); if (m) self.PAPO?.rank?.poe(m);
}
let rkJ = ''; const rkLista = () => (self.PAPO?.rank?.lista() || self.PAPO?.exemplo || []).filter(m => valida(m));
const vezes = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
function ranking() {
  const g = tabela(rkLista()), li = g.n ? g.l[0] : null; $('rkImg').hidden = !li; if (li) $('rkImg').src = img[li.id]; $('rkLider').textContent = li ? `${BY[li.id].n} na frente, com ${vezes(li.pts, 'ponto')}` : 'Ninguém pontuou ainda';
  if ($('menu').dataset.t !== 'rank') return;
  const { l, n, ultima: u } = tabela(rkLista(), rkJ), foto = id => { const f = line('ft', ''), m = document.createElement('img'); m.src = img[id]; m.alt = ''; f.append(m); return f; };
  $('rkF').replaceChildren(...[['', 'Geral'], ['poker', 'Poker'], ['truco', 'Truco'], ['capote', 'Capote']].map(([k, s]) => { const b = btn(s, () => { rkJ = k; ranking(); preview(); }); b.setAttribute('aria-pressed', k === rkJ); return b; }));
  const top = l.slice(0, 3).filter(x => x.n); $('podio').hidden = !top.length;
  $('podio').replaceChildren(...[1, 0, 2].filter(k => top[k]).map(k => { const e = line('lugar l' + (k + 1), ''); e.append(foto(top[k].id), line('nm', BY[top[k].id].n), line('dg', k + 1)); return e; }));
  $('rkL').replaceChildren(...l.map((x, k) => {
    const e = document.createElement('li'), q = line('q', BY[x.id].n), s = document.createElement('small'); s.textContent = x.n ? `${vezes(x.v, 'vitória')} em ${vezes(x.n, 'partida')}` : 'Ainda não jogou'; q.append(s); if (x.id === opt.me) e.className = 'eu';
    const mv = line('mv ' + (x.s > 0 ? 'sobe1' : 'desce1'), x.s ? (x.s > 0 ? '▲' : '▼') + Math.abs(x.s) : ''); if (x.s) mv.setAttribute('aria-label', x.s > 0 ? `subiu ${x.s}` : `desceu ${-x.s}`);
    const p = line('pt', x.pts), u = document.createElement('small'); u.textContent = x.pts === 1 ? 'ponto' : 'pontos'; p.append(u); e.append(line('ps', x.n ? k + 1 : '–'), foto(x.id), q, mv, p); return e;
  }));
  $('rkP').textContent = (self.PAPO?.exemplo ? 'Exemplo: estes pontos são inventados. ' : '') + (u ? `Última partida: ${u.w.length ? u.w.map(c => BY[c].n).join(' e ') + (u.w.length > 1 ? ' ganharam' : ' ganhou') : 'o computador ganhou'} no ${MODES[u.g].n}. ` : '') + `Vitória vale ${VITORIA}, e jogar até o fim da partida vale ${PRESENCA}. Só conta partida online com duas pessoas ou mais.`;
}
async function champion(i) { const r = resumo(i); if (r.v) { rec.v++; save('rec', rec); } $('acoes').replaceChildren(); O.fim = r; await festa(r, 6500); }

// ---------- fim da partida: festa, resumo e revanche ----------
function resumo(i) {
  const t = G.t, tr = TR(G.mode), n = t.p.length, nom = k => k || G.espia ? nameOf(k) : 'Você', ids = tr ? t.p.map((_, k) => k).filter(k => k % 2 === i % 2) : [i], v = ids.includes(0) && !G.espia, so = ids.length === 1, a = t.p[i].stack, b = tr ? t.p[1 - i % 2].stack : 0;
  // destaques: quem mais fez cada coisa; empate de muita gente não conta
  const top = (rot, k, f = x => x) => { const m = Math.max(...G.est.map(e => e[k])), l = G.est.map((e, j) => e[k] === m ? j : -1).filter(j => j >= 0); return m > 0 && l.length < Math.min(3, n) ? [rot, `${l.map(nom).join(' e ')} (${f(m)})`] : null; };
  const l = (tr ? [top('Mais pediu truco', 't'), top('Mais correu', 'c'), top('Mais levou rodada', 'z')] : G.mode === 'capote' ? [top('Mais acertou o palpite', 'x'), top('Mais bebeu', 'g', x => x + (x > 1 ? ' doses' : ' dose')), top('Mais levou vaza', 'z')] : [top('Maior pote', 'x'), top('Mais ganhou mão', 'g'), top('Mais correu', 'c')]).filter(Boolean);
  const quem = ids.map(nom).join(' e '), venceu = so ? 'venceu' : 'venceram';
  return { v, l, seat: ids.find(k => k) ?? 0, ids: ids.map(k => G.ids[k]), tit: tr && !b ? `Capote! ${quem} ${venceu}!` : `${quem} ${venceu}!`, sub: tr ? `${a} a ${b}, em ${G.hand} ${G.hand > 1 ? 'mãos' : 'mão'}.` : G.mode === 'capote' ? `Última pessoa sentada, em ${G.hand} ${G.hand > 1 ? 'rodadas' : 'rodada'}.` : `Limpou a mesa em ${G.hand} ${G.hand > 1 ? 'mãos' : 'mão'}.` };
}
const linhas = l => { const e = document.createElement('div'); e.className = 'linhas'; e.append(...l.map(([a, b]) => { const d = line('', ''); d.append(line('', a), line('v', b)); return d; })); return e; };
async function festa(r, ms) {
  const e = $('festa'), g = G; snd.fx(r.v || G.espia ? 'festa' : 'lose'); say(''); $('mao').textContent = '';
  const fotos = line('fotos', ''); fotos.append(...r.ids.map(c => { const m = document.createElement('img'); m.src = img[c]; m.alt = ''; return m; }));
  const h = document.createElement('h2'); h.textContent = r.tit; const cai = line('confete', ''); if (r.v || G.espia || G.role !== 'solo') for (let k = 0; k < 60; k++) { const c = document.createElement('i'); c.style.cssText = `left:${Math.random() * 100}%;background:${pick(['#ffc928', '#d8352a', '#2a86b8', '#2f9e4e', '#fff4d6'])};animation-delay:${(Math.random() * 1.6).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.8).toFixed(2)}s;--g:${Math.random() * 900 - 450 | 0}deg`; cai.append(c); }
  const q = line('quadro', ''); q.append(fotos, h, line('', r.sub), linhas(r.l)); e.replaceChildren(cai, q); e.hidden = false;
  G.ids.forEach((c, k) => { if (k && G.in[k]) sc.act(k - 1, r.ids.includes(c) ? 'festa' : 'triste', ms / 1000); }); if (r.seat) sc.foco(r.seat - 1, ms);
  try { await guard(new Promise(f => setTimeout(f, ms))); } finally { if (!G || G === g) { e.hidden = true; sc.solta(); } }
}
// avisa que é a sua vez: vibra (onde o aparelho deixa) e muda o título da aba
const NOME = document.title; function zum(p = 70) { if (opt.vib) try { navigator.vibrate?.(p); } catch { /* sem vibração */ } if (document.hidden) document.title = 'Sua vez! ' + NOME; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = NOME; });
const VOO = voo({ $, sc: () => sc, ui, fala: say, preso: () => dlg.open, pode: () => !!G && !!sc && !$('mesa').hidden && $('menu').hidden && !dlg.open && (G.espia || !G.in[0]), vivos: () => G.ids.map((_, i) => ({ i, n: nameOf(i) })).filter(({ i }) => i && G.in[i]), mao: i => { const c = VZ() && G.live ? (G.testa ? [G.testa[i]] : G.vistas?.[i] || []) : []; return c.filter(k => k != null && !G.t.gone.includes(k)).map(k => cardEl(k)); } });
setInterval(() => VOO.confere(), 250);
setInterval(() => { const e = $('plateia'); if (G && !G.in[0] && !$('mesa').hidden) { e.hidden = false; e.textContent = 'Assistindo'; return; } if (!G || !O) { e.hidden = true; return; } const w = G.role === 'host' ? whoList() : O.last?.hd.w || [], n = O.room.peers().filter(p => (p.sameTab ? G.espia : p.presence.j) && !w.includes(p.peer)).length; e.hidden = !n; e.textContent = G.espia ? 'Assistindo' : `${n} assistindo`; }, 700);

// ---------- mesa online: quem acompanha ----------
const loc = i => (i - G.rot + G.ids.length) % G.ids.length, back = i => (i + G.rot) % G.ids.length;
const change = () => guard(new Promise(r => { O.wake = r; setTimeout(r, 1000); }));
const theLog = () => {
  const l = live(O.host)?.presence.log; if (!l || !Array.isArray(l.ev) || !Array.isArray(l.hd?.w) || !l.hd.ids?.every(c => BY[c]) || !MODES[l.hd.g || 'poker'] || l.hd.ids.length > 7) return null;
  const m = l.k + ':' + l.ev.length; if (m !== O.mark) { O.mark = m; O.beat = Date.now(); } O.last = l; O.crew = l.hd.w.filter(Boolean); return l;
};
const over = () => { const h = live(O.host); return h && !h.presence.log && h.presence.host && !h.presence.host.on; };
function guestSync() {
  meet(); hearts(); const c = chief(); if (c && (c.ep > O.ep || c.ep === O.ep && c.peer !== O.host && !live(O.host)?.presence.host)) { O.host = c.peer; O.ep = c.ep; O.lost = O.pend = 0; O.dead.clear(); O.beat = Date.now(); }
  const H = live(O.host)?.presence.host; if (H) { O.info = H; if (!H.on && Array.isArray(H.seats)) { O.seats = H.seats; O.last = null; O.crew = H.seats.map(x => x[0]); } } O.wake?.();
  if (G) return; const l = theLog(), s = l ? l.hd.w.indexOf(O.me) : -1; if (l && l.k !== O.over) sitGuest(l, s); else waitRoom();
}
const names = h => h.ids.map((c, i) => clean(h.nm?.[i], c));
// s = meu lugar; -1 = cheguei com a mesa cheia, então assisto do lugar de quem comanda
function sitGuest(l, s) {
  const espia = s < 0; if (espia) s = 0; const n = l.hd.ids.length, rot = a => a.map((_, i) => a[(i + s) % n]), h = l.hd;
  sit({ mode: h.g, cen: h.cn, reg: h.rg, espia, est: G?.ids.length === n ? G.est : null, role: 'guest', rot: s, ids: rot(h.ids), stacks: rot(h.st), nm: rot(names(h)), who: rot(h.w).map(p => p ? { peer: p } : null), mut: h.mut, turn: h.tt, m: rot(h.m), dealer: 0, hand: h.h });
}
async function follow() {
  await wait(20);
  for (;;) {
    const l = theLog();
    if (!l) { if (G.key) { await change(); if (over()) { toWait(); return; } } else await change(); continue; }
    if (G.espia && l.k === G.key && l.hd.w.includes(O.me)) { sitGuest(l, l.hd.w.indexOf(O.me)); return; } // voltei: o lugar já é meu de novo, sem esperar a próxima rodada
    if (l.k !== G.key) { const s = l.hd.w.indexOf(O.me); if ((G.espia ? s >= 0 : s !== G.rot) || MO(l.hd.g) !== G.mode || l.hd.ids.length !== G.ids.length || l.hd.ids.some((c, i) => G.ids[loc(i)] !== c)) { sitGuest(l, s); return; } G.key = l.k; G.pos = 0; await newHand(l.hd); continue; }
    if (G.pos >= l.ev.length) { G.lag = false; if (G.live && ['bet', 'play', 'ask', 'onze', 'bid'].includes(G.t.phase) && G.t.turn === 0 && !G.espia && G.asked !== G.n) askMe(); await change(); continue; }
    G.lag = l.ev.length - G.pos > 3; const e = l.ev[G.pos++]; if (e) await play(e); if (e?.[0] === 'w') return;
  }
}
async function newHand(h) {
  const t = G.t, st = i => Math.max(0, h.st[back(i)] | 0); shut(); say(''); G.asked = -1;
  for (let i = 0; i < t.p.length; i++) if (G.in[i] && !st(i) && !TR(G.mode)) await leaveSeat(i);
  t.p.forEach((p, i) => { p.stack = st(i); G.m[i] = h.m[back(i)] | 0; const w = h.w[back(i)]; G.who[i] = w ? { peer: w } : null; });
  { const nm = names(h); G.nm = nm.map((_, i) => nm[back(i)]); } G.hand = h.h | 0; if (VZ()) return V.newHand(h, st); t.sb = h.sb | 0; t.bb = 2 * t.sb; fresh(); t.start(loc(h.d | 0)); t.p.forEach((p, i) => { if (i) p.cards = []; });
  const c = t.p[0].fold ? [] : await guard(open(h.pub, h.cs[G.rot])) || []; await begin(c.map(x => x & 63).filter(x => x < 52), h.up); if (t.phase === 'bet') onTurn();
}
async function play(e) {
  if (VZ() && !['s', 'w', 't'].includes(e[0])) return V.play(e);
  const t = G.t, i = loc(e[1] | 0);
  if (e[0] === 'a') { if (!i) shut(); if (t.phase !== 'bet' || t.turn !== i) return; apply({ type: { f: 'fold', c: 'call', r: 'raise' }[e[2]], to: e[3] | 0 }); ui(); await wait(i ? 700 : 300); if (t.phase === 'bet') onTurn(); }
  else if (e[0] === 'd') { if (t.phase !== 'deal') return; await street(e[1].map(c => c % 52)); if (t.phase === 'bet') onTurn(); }
  else if (e[0] === 't' && i) { tique(i); await wait(1300); }
  else if (e[0] === 's') { if (i || !G.taunted) talk(i, String(e[2]).slice(0, 80)); }
  else if (e[0] === 'x') { const n = G.pos; flagra(i, () => O.room.presence({ pega: { k: G.key, n } }).catch(() => {})); }
  else if (e[0] === 'y') { $('flagra').hidden = true; const by = e[3] < 0 ? -1 : loc(e[3]), n = e[4] | 0; if (i) G.m[i]--; if (by >= 0) fine(i, by, n); const p = !i && e[6] ? await guard(open(theLog()?.hd.pub, e[6])) : null; await showTrick(i, e[2], by, n, e[2] === 'pick' ? loc(e[5] | 0) : e[5] | 0, p); if (!i) { G.asked = -1; G.deadline = Date.now() + G.turn * 1000; } }
  else if (e[0] === 'e') { shut(); e[1].forEach(([j, c]) => { t.p[loc(j)].cards = c.map(x => x % 52); }); G.tells = e[2].map(([j, b]) => ({ i: loc(j), bluff: !!b })); if (t.phase === 'end') await end(); }
  else if (e[0] === 'w') { O.over = G.key; if (Array.isArray(e[2])) G.est = G.est.map((o, k) => { const l = e[2][back(k)]; return Array.isArray(l) ? { g: l[0] | 0, t: l[1] | 0, c: l[2] | 0, z: l[3] | 0, x: l[4] | 0 } : o; }); // os números de quem comanda valem para todos
    if (G.mode === 'capote') for (let k = 0; k < G.t.p.length; k++) if (G.in[k] && !G.t.p[k].stack) await leaveSeat(k);
    await champion(i); toWait(); }
}
function askMe() { if (VZ()) return V.askMe(); G.asked = G.n; const n = G.n; openInput(a => { O.room.presence({ act: { k: G.key, n, t: a.type, to: a.to || 0 } }).catch(() => {}); $('acoes').replaceChildren(line('', 'Jogada enviada')); }); }
setInterval(() => {
  const r = $('relogio'); r.hidden = !(G?.deadline && G.live); if (r.hidden) { r.dataset.s = ''; return; } const i = G.t.turn, f = Math.max(0, G.deadline - Date.now()) / 1000, s = Math.ceil(f), meu = !i && !G.espia;
  r.style.setProperty('--p', Math.min(1, f / G.turn)); $('palco').style.setProperty('--p', Math.min(1, f / G.turn)); r.className = (meu ? 'eu ' : '') + (s <= 3 ? 'fim' : ''); if (r.dataset.s !== String(s)) { r.dataset.s = s; r.firstChild.textContent = s; if (meu && s <= 3 && s > 0) snd.fx('knock'); } $('info').textContent = i || G.espia ? `Vez de ${nameOf(i)}, ${s}s` : `Sua vez, ${s}s`;
}, 150);

// ---------- squad e salão online ----------
const LINK = self.PAPO?.link || 'https://claude.ai/artifact/CritKdfPjXGMt6vSUZPyLh';
const clean = (s, c) => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14) : '') || BY[c]?.n || 'Alguém';
const myName = () => clean(opt.nome, opt.me);
const face = (c, t, sub, tag = 'div') => { const e = document.createElement(tag); e.className = 'quem'; const m = document.createElement('img'); m.src = img[c] || ''; m.alt = ''; m.hidden = !c; const s = document.createElement('span'); s.textContent = t; if (sub) { const k = document.createElement('small'); k.textContent = sub; s.append(k); } e.append(m, s); return e; };
const view = (h, p, list = [], bs = []) => { if ($('menu').dataset.t !== 'mesa') { $('menu').dataset.t = 'mesa'; preview(); } $('escolha').hidden = true; $('online').hidden = false; $('onH').textContent = h; $('onP').textContent = p; $('onL').replaceChildren(...list); $('onX').replaceChildren(); $('onB').replaceChildren(...bs); ui(); };
const voltar = () => btn(O ? 'Sair do squad' : 'Voltar', menu, 'alt');
const NOROOM = self.PAPO?.fora || 'As mesas online estão fechadas para você. Faça login no Claude e peça um convite por e-mail a quem te mandou o link: só o link público não basta.';
const deQue = g => g === 'poker' ? '' : ' de ' + MODES[g].n;
let net = 'busca', seen = new Set(), told = new Set(), myConv = {}, want = null;
const others = () => R0 ? R0.peers().filter(p => !p.sameTab && p.kind !== 'agent') : [];
const tables = () => others().filter(p => p.presence.mesa && BY[p.presence.mesa.ch] && typeof p.presence.mesa.c === 'string').map(p => ({ peer: p.peer, c: p.presence.mesa.c, ch: p.presence.mesa.ch, g: MO(p.presence.mesa.g), nm: clean(p.presence.mesa.nm, p.presence.mesa.ch), n: p.presence.mesa.n | 0, max: p.presence.mesa.max | 0, on: !!p.presence.mesa.on, vaga: !!p.presence.mesa.vaga }));
const folks = () => others().filter(p => BY[p.presence.eu?.ch]).map(p => ({ peer: p.peer, ch: p.presence.eu.ch, nm: clean(p.presence.eu.nm, p.presence.eu.ch), s: p.presence.eu.s }));
let meSaid = '';
function tellMe() { if (!R0) return; const eu = { ch: opt.me, nm: myName(), s: O ? 'mesa' : G ? 'solo' : 'livre' }, s = JSON.stringify(eu); if (s !== meSaid) { meSaid = s; R0.presence({ eu }).catch(() => {}); } }
// Liga na sala assim que o jogo abre, para os avisos chegarem em qualquer tela
async function plug() {
  try { want = /^#mesa-([a-z0-9]{4,10})$/.exec(location.hash)?.[1] || sessionStorage.papoMesa || null; } catch { /* sem armazenamento */ }
  R0 = await connect().catch(() => null); if (!R0) { net = 'fora'; lobby(); return; }
  const off = () => { net = 'fora'; lobby(); }; R0.onPeers(lobby, off);
  R0.onConnection(c => { net = c ? 'ok' : net === 'fora' ? 'fora' : 'busca'; lobby(); }, off);
  setTimeout(() => { if (net === 'busca') off(); }, 12000); tellMe(); lobby();
}
function lobby() {
  tellMe(); const ms = tables(), fs = folks(), mine = R0?.peers().find(p => p.sameTab)?.peer;
  for (const m of ms) if (!seen.has(m.c)) { seen.add(m.c); if (!O && !m.on && m.c !== want) toast(`${m.nm} abriu uma mesa${deQue(m.g)}`, 'Entrar', () => go(m)); }
  if (!O && want) { const m = ms.find(x => x.c === want); if (m) { want = null; go(m); return; } }
  if (mine) for (const p of others()) { const c = p.presence.conv, m = ms.find(x => x.peer === p.peer), t = c?.to?.[mine]; if (m && t && !told.has(p.peer + t)) { told.add(p.peer + t); if (!O) toast(`${m.nm} te chamou para o squad`, 'Entrar', () => go(m), 25000); } }
  if (O && !O.host && !G) waitRoom(); if (O && !O.host) drawPeople();
  if (G || O) return;
  const wait = want && net === 'ok' ? 'Procurando a sua mesa... se ela não aparecer, todo mundo já saiu.' : '';
  $('rede').textContent = net === 'fora' ? NOROOM : net === 'busca' ? 'Entrando no boteco...' : wait || (fs.length ? `No boteco agora: ${fs.map(f => f.nm).join(', ')}.` : 'Só você no boteco agora. Monte um squad e mande o link da mesa.');
  $('salas').replaceChildren(...ms.map(m => { const cheia = !m.on && m.n >= m.max, e = face(m.ch, `${m.nm} abriu uma mesa${deQue(m.g)}`, m.on ? (m.vaga ? 'Partida rolando, com vaga' : 'Partida rolando, dá para assistir') : `${m.n} de ${m.max} no squad`), b = btn(cheia ? 'Cheia' : m.on && !m.vaga ? 'Assistir' : 'Entrar', () => go(m), 'sim'); b.disabled = cheia; e.append(b); return e; }));
  $('bAmigos').disabled = net !== 'ok'; ui();
}
function go(m) { snd.wake(); snd.set(opt); hush(); if (O) return; if (G) menu(); enter(m.c, m.peer); }
let toT; function hush() { clearTimeout(toT); $('toast').hidden = true; }
function toast(s, yes, f, ms = 14000) { const e = $('toast'), x = btn('Agora não', hush), t = line('', s); e.replaceChildren(t, ...(f ? [x] : []), btn(yes, () => { hush(); f?.(); }, 'sim')); e.hidden = false; snd.fx('turn'); clearTimeout(toT); toT = setTimeout(hush, ms); }
async function enter(code, host) {
  const r = run; code = code.replace(/[^a-z0-9]/g, '').slice(0, 10); view(host ? 'Entrando no squad' : 'Montando seu squad', 'Um instante...', [], [voltar()]);
  try { const room = await R0.join('mesa-' + code); if (r !== run) { room.leave(); return; } O = newTable(room, code, host || null); }
  catch (e) { view('Não deu para entrar', 'A mesa não respondeu. Tente de novo em alguns segundos.', [], [voltar()]); return; }
  const me = O; for (let k = 0; k < 50 && !(me.me = me.room.peers().find(p => p.sameTab)?.peer); k++) await new Promise(f => setTimeout(f, 100));
  if (O !== me) return; if (!me.me) { menu(); return; } tellMe();
  join(); if (host) stay();
  const sync = () => { if (O === me) (O.host ? guestSync : hostSync)(); }; me.room.onPeers(sync); sync();
}
const stay = () => { try { sessionStorage.papoMesa = O.code; if (sessionStorage.papoSegredo) save('volta', { s: sessionStorage.papoSegredo, c: cid, m: O.code, t: Date.now() }); } catch { /* sem armazenamento */ } }; // recarregou ou fechou a página, volta para a mesma mesa
const join = () => O.room.presence({ j: { c: cid, pub, ch: opt.me, nm: myName() } }).catch(() => {});
const seatsNow = () => O.host ? (live(O.host)?.presence.host?.seats || []).filter(s => BY[s[1]]).map(s => [s[0], s[1], clean(s[2], s[1])]) : uniq([[O.me, opt.me, myName()], ...O.list.map(x => [x.peer, x.ch, x.nm])]);
// dois nomes iguais viram "Ana" e "Ana 2"
function uniq(a) { const u = new Set(); return a.map(([p, c, nm]) => { let k = 1, x = nm; while (u.has(x)) x = `${nm.slice(0, 12)} ${++k}`; u.add(x); return [p, c, x]; }); }
function waitRoom() {
  if (!O || G) return; const h = !O.host, H = live(O.host)?.presence, info = h ? { g: opt.mode, rg: opt.reg, n: N(), bots: opt.bots, turn: opt.turn } : H?.host;
  if (H?.log && !h) { view('Partida rolando', 'Já te levo para assistir. Você entra na próxima mão se tiver personagem do computador, ou na próxima partida.', [], [voltar()]); return; }
  if (!h && !info && O.info) { view('Um instante', 'Quem abriu a mesa saiu. Outra pessoa do squad já assume.', [], [voltar()]); return; }
  const seats = seatsNow(), n = seats.length, max = (info?.n | 0) + 1, left = Math.max(0, max - n), inn = h || seats.some(s => s[0] === O.me), boss = h ? 'você' : seats[0]?.[2] || 'quem abriu a mesa';
  if (!h && info && !inn && !left) { view('Squad cheio', 'Todas as vagas foram ocupadas. Se alguém sair, você entra sozinho.', [], [voltar()]); return; }
  const list = seats.map(([p, c, nm], k) => { const e = face(c, nm + (p === O.me ? ' (você)' : ''), (k ? BY[c].n : `${BY[c].n}, abriu a mesa`) + ((p === O.me ? O.quer : live(p)?.presence.rv) ? '. Quer revanche!' : '')); if (p === O.me) e.classList.add('eu'); return e; });
  for (let k = 0; k < left; k++) { const e = face('', 'Vaga aberta', info?.bots ? 'Computador' : 'Falta gente'); e.classList.add('vaga'); list.push(e); }
  const ready = n > 1 && (opt.bots || !left), rev = !!O.fim;
  if (rev) { const e = document.createElement('div'); e.className = 'placarF'; e.append(line('tit', `${O.fim.tit} ${O.fim.sub}`), linhas(O.fim.l)); list.unshift(e); }
  view(rev ? 'Bora de revanche?' : h ? 'Seu squad' : `Squad de ${boss}`, `${MODES[MO(info?.g)].n}${TR(info?.g) && max === 4 ? ' em duplas sorteadas' : ''}. ${n} de ${max} no squad, ${tempo(info?.g, info?.turn)} segundos por jogada.${regTxt(MO(info?.g), info?.rg, max)} ` + (h ? (ready ? 'Tudo pronto para começar.' : n < 2 ? 'Chame pelo menos uma pessoa.' : `${left > 1 ? 'Faltam' : 'Falta'} ${left} para completar.`) : `${boss} dá a partida.`), list, h ? [voltar(), btn(ready ? (rev ? 'Revanche!' : 'Começar') : 'Esperando o squad', startOnline, 'sim')] : [voltar(), ...(rev ? [btn(O.quer ? 'Revanche pedida' : 'Quero revanche', () => { O.quer = !O.quer; O.room.presence({ rv: O.quer ? 1 : null }).catch(() => {}); waitRoom(); }, 'sim')] : [])]);
  if (h) $('onB').lastChild.disabled = !ready;
  // trocar de personagem sem sair da mesa
  const used = seats.map(s => s[1]), my = seats.find(s => s[0] === O.me)?.[1], row = document.createElement('div'); row.className = 'troca';
  PEOPLE.forEach(p => { const b = btn('', () => { opt.me = p.id; save('opt', opt); join(); if (h) hostSync(); tellMe(); }); b.innerHTML = `<img src="${img[p.id]}" alt="">`; b.setAttribute('aria-label', 'Jogar como ' + p.n); b.setAttribute('aria-pressed', p.id === my); b.disabled = p.id !== my && used.includes(p.id); row.append(b); });
  const x = [row];
  if (h) {
    const t = document.createElement('div'); t.className = 'ops2'; const tr = TR(opt.mode), set = (n) => { setN(n); save('opt', opt); hostSync(); }, less = btn('−', () => set(tr ? 1 : opt.n - 1)), more = btn('+', () => set(tr ? 3 : opt.n + 1)); less.setAttribute('aria-label', 'Menos vagas'); more.setAttribute('aria-label', 'Mais vagas'); less.disabled = tr ? opt.nt === 1 || n > 2 : opt.n <= Math.max(1, n - 1); more.disabled = tr ? opt.nt === 3 : opt.n >= 6;
    // troca o jogo sem desmontar o squad; truco só aparece se couber todo mundo
    const jg = document.createElement('div'); jg.className = 'seg jg'; jg.append(...Object.entries(MODES).map(([k, m]) => { const b = btn(m.n, () => { opt.mode = k; if (N() < n - 1) setN(n - 1); save('opt', opt); setup.sync(); hostSync(); }); b.setAttribute('aria-pressed', k === opt.mode); b.disabled = !!m.truco && n > 4; return b; }));
    t.append(line('', 'Vagas'), less, line('num', max), more, ...regBtns(() => { setup.sync(); hostSync(); }), btn(opt.bots ? 'Computador completa: sim' : 'Computador completa: não', () => { opt.bots = !opt.bots; save('opt', opt); hostSync(); }), ...(opt.mode !== 'poker' ? [] : [btn(`Tempo por jogada: ${turnOk(opt.turn)}s`, () => { opt.turn = TURNS[(TURNS.indexOf(turnOk(opt.turn)) + 1) % TURNS.length]; save('opt', opt); hostSync(); })]));
    const lk = document.createElement('div'); lk.className = 'ops2 lk'; lk.append(btn('Copiar link da mesa', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(`${LINK}#mesa-${O.code}`); b.textContent = 'Link copiado'; } catch { b.replaceWith(line('link', `${LINK}#mesa-${O.code}`)); } }, 'azul'));
    const g = document.createElement('div'); g.id = 'gentes';
    // ajustes recolhidos: a tela do squad mostra primeiro as pessoas
    const aj = document.createElement('details'), su = document.createElement('summary'); su.textContent = 'Trocar jogo e regras'; aj.open = !!drawPeople.aj; aj.ontoggle = () => { drawPeople.aj = aj.open; ui(); }; aj.append(su, jg, t); x.push(lk, aj, g);
  }
  $('onX').replaceChildren(...x); if (h) drawPeople(); ui();
}
// Quem está com o jogo aberto e pode ser chamado
function drawPeople() {
  const g = $('gentes'); if (!g || !O || G) return; const inn = new Set(seatsNow().map(s => s[0])), fs = folks().filter(f => !inn.has(f.peer));
  g.replaceChildren(line('tit', fs.length ? 'No boteco agora' : 'Ninguém mais no boteco agora. Mande o link da mesa.'), ...fs.map(f => { const e = face(f.ch, f.nm, f.s === 'mesa' ? 'Em outra mesa' : f.s === 'solo' ? 'Jogando contra o computador' : 'No menu'), b = btn(myConv[f.peer] ? 'Chamar de novo' : 'Convidar', () => { myConv = { ...myConv, [f.peer]: Date.now() }; R0.presence({ conv: { to: Object.fromEntries(Object.entries(myConv).slice(-20)) } }).catch(() => {}); drawPeople(); }, 'sim'); b.disabled = f.s === 'mesa'; e.append(b); return e; })); ui();
}
function toWait() {
  // quem ficou assistindo entra na próxima: a mesa abre mais vagas se precisar
  if (O && !O.host) { const q = (O.queue || []).filter(p => live(p.peer)).length, k = O.list.length + q; if (q && k > N()) setN(k); O.queue = []; }
  run++; G = null; skip = false; home(); (O.host ? guestSync : hostSync)(); if (O?.host) waitRoom(); }
function quit() { if (!O) return; try { sessionStorage.removeItem('papoMesa'); if (load('volta')?.s === sessionStorage.papoSegredo) save('volta', null); } catch { /* sem armazenamento */ } const o = O; O = null; myConv = {}; o.room.leave().catch(() => {}); R0?.presence({ mesa: null, conv: null }).catch(() => {}); }

// ---------- janelas ----------
let onclose; const dlg = $('dlg');
function dialog(html, setup, lock) { $('dlgC').innerHTML = html + (lock ? '' : '<button class="fecha">Fechar</button>'); $('dlgC').querySelector('.fecha')?.addEventListener('click', closeD); setup?.($('dlgC')); dlg.dataset.lock = lock ? 1 : ''; if (!dlg.open) dlg.showModal(); }
function closeD() { dlg.close(); }
dlg.addEventListener('cancel', e => { if (dlg.dataset.lock) e.preventDefault(); }); dlg.addEventListener('click', e => { if (e.target === dlg && !dlg.dataset.lock) closeD(); });
const ask = (h, p, a, b, l) => guard(new Promise(r => dialog('<h2></h2><p></p><div class="go"></div>', d => { d.querySelector('h2').textContent = h; d.querySelector('p').textContent = p; if (l?.length) d.querySelector('p').after(linhas(l)); d.querySelector('.go').append(btn(b, () => { closeD(); r(false); }), btn(a, () => { closeD(); r(true); }, 'sim')); }, true)));
const ex = s => s.split(' ').map(x => VAL.indexOf(x.slice(0, -1)) * 4 + 'cdhs'.indexOf(x.slice(-1)));
const EX = ['As Jd 8c 5h 2s', '9h 9c Kd 6s 3c', 'Qs Qd 5h 5c 8s', '7c 7d 7s Kh 4d', '5d 6c 7h 8s 9d', 'Ah Jh 8h 6h 3h', '10s 10d 10c 4h 4s', 'Ks Kd Kh Kc 6d', '6s 7s 8s 9s 10s'];
$('bHands').onclick = () => VZ() ? V.forca() : dialog('<h2>Quem ganha de quem</h2><p>Da mais forte para a mais fraca. Vale a melhor combinação de cinco cartas entre as suas duas e as cinco da mesa.</p><ol class="rank">' + HANDS.map((h, i) => `<li><span>${h}</span><div class="mini">${ex(EX[i]).map(c => cardEl(c)).join('')}</div></li>`).reverse().join('') + '</ol>');
$('bNotes').onclick = () => dialog('<h2>Caderneta</h2><p>O tique costuma aparecer quando a pessoa blefa, mas às vezes é só mania.</p>' + G.ids.slice(1).map(id => { const n = G.notes[id], p = BY[id]; return `<div class="nota"><img src="${img[id]}" alt=""><div><b>${p.n}</b><br>${p.bio}<br>${n ? `Aumentou e ${p.tique}: ${n.v}x. ` + (n.s ? `Mostrou as cartas em ${n.s}, era blefe em ${n.b}.` : 'Ainda não mostrou as cartas.') : 'Nenhum tique visto ainda.'}</div></div>`; }).join(''));
$('bMenu').onclick = () => dialog('<h2>Pausa pro café</h2><div class="col"></div>', d => {
  const c = d.querySelector('.col'), tg = (k, n) => { const b = btn('', () => { opt[k] = !opt[k]; save('opt', opt); snd.set(opt); sh(); }), sh = () => b.textContent = `${n}: ${opt[k] ? 'sim' : 'não'}`; sh(); c.append(b); };
  tg('music', 'Pagodinho'); tg('fx', 'Efeitos'); tg('fast', 'Mesa rápida'); if (navigator.vibrate) tg('vib', 'Vibrar na minha vez'); c.append(btn('Como se joga', help)); c.append(btn(ONLINE() ? (G.role === 'host' ? 'Sair da mesa (a partida continua)' : 'Sair da mesa') : 'Sair para o menu (a mão atual recomeça depois)', () => { closeD(); menu(); }));
});
const help = () => VZ() ? V.ajuda(G.mode) : dialog(`<h2>Como se joga</h2><p>Cada pessoa recebe duas cartas fechadas. Cinco cartas abrem na mesa: três, depois uma, depois outra. Entre cada abertura, todo mundo aposta.</p><p><b>Correr</b> larga a mão. <b>Passar</b> segue sem apostar. <b>Pagar</b> cobre a aposta. <b>Aumentar</b> obriga os outros a cobrir a sua.</p><p>Quem fica até o fim com a melhor mão leva o pote. Se todos correrem, você leva sem mostrar nada, e é aí que mora o blefe.</p><p>O limão marca quem deu as cartas. Os dois lugares seguintes pagam os blinds, que sobem a cada ${EVERY} mãos.</p><p>Fique de olho nos <b>tiques</b>, e se alguém mexer embaixo da mesa, aperte <b>Peguei no pulo</b> antes que a mutreta aconteça.</p><p>Quem fica sem tampinha sai da partida e só assiste. Na mesa online, o tempo por jogada é escolhido por quem abre a mesa, até 20 segundos: se acabar, o jogo passa ou corre por você.</p>`);

// ---------- truco e capote ----------
const V = rodadas({ $, btn, line, talk, say, draw, wait, guard, pick, D, send, seal, open, publish, whoList, nameOf, tique, fresh, onTurn, shut, ui, keep, leaveSeat, ask, resumo, festa, revanche, zum, menu, newGame, dialog, cardEl, pres, gone, loc, back, speak, rec, save, snd, BY, pub: () => pub, sc: () => sc, tags: () => tags, pot: () => potTag, room: () => O.room, G: () => G, ONLINE, parado: () => dlg.open });

// ---------- menu ----------
function home() { document.body.dataset.modo = ''; $('tento').hidden = $('ordem').hidden = $('palco').hidden = true; $('labels').replaceChildren(); $('flagra').hidden = $('festa').hidden = true; $('grito').classList.remove('vai'); sc.solta(); sc.doses(null); sc.S.pinga = false; say(''); if (dlg.open) dlg.close(); $('topo').hidden = $('mesa').hidden = true; $('menu').hidden = false; sc.clear(); $('menu').dataset.t = 'mesa'; preview(); }
function tela(t) { // o menu mostra uma coisa por vez
  $('menu').dataset.t = t; for (const e of $('escolha').children) e.hidden = e.dataset.t !== t; $('painel').scrollTop = 0; preview(); ranking(); ui();
}
function menu() {
  run++; G = null; skip = false; quit(); home(); $('escolha').hidden = false; $('online').hidden = true;
  $('bCont').hidden = !load('game'); lobby(); $('placar').textContent = rec.v + rec.d ? `Mesas vencidas: ${rec.v} de ${rec.v + rec.d}` : ''; tela('inicio');
}
function preview() {
  if ($('menu').dataset.t === 'rank') { const l = tabela(rkLista(), rkJ).l.filter(x => x.n).map(x => x.id); if (l.length) { sc.S.perto = false; sc.seat([3, 1, 0, 2, 4].filter(k => l[k]).map(k => BY[l[k]])); return; } } // quem lidera senta no meio
  const q = $('menu').dataset.t === 'quem'; sc.S.perto = q; sc.seat(q ? [BY[opt.me]] : PEOPLE.filter(p => p.id !== opt.me).slice(-6)); }
function setup() {
  $('gente').innerHTML = PEOPLE.map(p => `<button role="radio" id="p-${p.id}"><img src="${img[p.id]}" alt="">${p.n}</button>`).join('');
  const sync = () => { PEOPLE.forEach(p => $('p-' + p.id).setAttribute('aria-checked', p.id === opt.me)); $('bio').textContent = BY[opt.me].bio; $('qImg').src = img[opt.me]; $('qNome').textContent = myName(); $('jD').textContent = MODES[opt.mode].d; $('nome').placeholder = BY[opt.me].n; tellMe(); const tr = TR(opt.mode); $('qtdL').textContent = tr ? 'Formato' : 'Adversários'; $('modoF').hidden = opt.mode !== 'poker'; $('regF').hidden = opt.mode === 'poker'; $('reg').replaceChildren(...regBtns(() => sync())); $('regD').textContent = opt.mode !== 'capote' ? '' : opt.reg.e ? `Cada pessoa recebe uma carta com habilidade por rodada: ${ESP.slice(1).map(e => e.n.toLowerCase()).join(', ')}.` : 'Só o baralho e o palpite, como na mesa do bar.'; $('qtd').replaceChildren(...(tr ? [1, 3] : [1, 2, 3, 4, 5, 6]).map(n => { const b = btn(tr ? (n > 1 ? 'Em duplas' : '1 contra 1') : n, () => { setN(n); sync(); }); b.setAttribute('aria-pressed', n === N()); return b; }));
    $('jogos').replaceChildren(...Object.entries(MODES).map(([k, m]) => { const b = btn('', () => { opt.mode = k; sync(); ui(); $('jogos').querySelector('[aria-checked=true]').focus({ preventScroll: true }); }); b.innerHTML = `<i>${{ poker: 'A♠', mineiro: '4♣', paulista: '3♠', capote: 'Q♥' }[k]}\ufe0e</i><b>${m.n}</b>`; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === opt.mode); return b; })); $('modo').replaceChildren(...[[true, 'Vale'], [false, 'Jogo limpo']].map(([v, s]) => { const b = btn(s, () => { opt.mut = v; sync(); }); b.setAttribute('aria-pressed', v === opt.mut); return b; })); save('opt', opt); }; setup.sync = sync;
  PEOPLE.forEach(p => $('p-' + p.id).onclick = () => { opt.me = p.id; sync(); preview(); }); sync();
  $('nome').value = opt.nome; $('nome').oninput = () => { opt.nome = $('nome').value; $('qNome').textContent = myName(); save('opt', opt); clearTimeout(setup.t); setup.t = setTimeout(tellMe, 500); }; $('bAmigos').onclick = () => { snd.wake(); snd.set(opt); hush(); enter(Math.random().toString(36).slice(2, 8).padEnd(6, '0')); }; $('bSolo').onclick = () => tela('jogo'); $('bRank').onclick = () => tela('rank'); self.PAPO?.rank?.on(() => { if (!$('menu').hidden) { ranking(); if ($('menu').dataset.t === 'rank') preview(); ui(); } }); $('bQuem').onclick = () => tela('quem'); $('escolha').querySelectorAll('.volta').forEach(b => { b.onclick = () => tela('inicio'); }); $('bJogar').onclick = () => { want = null; snd.wake(); snd.set(opt); newGame(); }; $('bCont').onclick = () => { want = null; snd.wake(); snd.set(opt); const s = load('game'); if (s) sit(s); else menu(); };
}
function ui() {
  const m = !$('menu').hidden, lado = m && matchMedia('(min-width:700px) and (orientation:landscape)').matches ? $('painel').offsetWidth : 0; // no computador o menu fica à esquerda
  const h = lado ? 0 : Math.min(innerHeight * .72, (m ? $('painel') : $('mesa')).offsetHeight), pad = !m ? 0 : lado ? 1 : $('placa').getBoundingClientRect().bottom;
  if (!m) document.documentElement.style.setProperty('--mesa', $('mesa').offsetHeight + 'px');
  if (Math.abs(sc.S.ui - h) > 1 || sc.S.pad !== pad || sc.S.lado !== lado) { Object.assign(sc.S, { ui: h, pad, lado }); sc.layout(); }
}
addEventListener('resize', () => sc && ui());
addEventListener('keydown', e => {
  if (!G?.input || dlg.open || e.target.matches('input') || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(), b = [...$('acoes').children];
  const f = k === 'c' ? 'Correr' : k === 'p' ? 'Pa' : k === 'a' ? 'A' : null; if (f) b.find(x => x.textContent.startsWith(f))?.click();
});
(async () => {
  const f = document.fonts; await Promise.race([Promise.all([f.load('40px Shrikhand', 'Papo Cabeça'), f.load('800 40px "Baloo 2"', 'AKQç')]), new Promise(r => setTimeout(r, 3000))]).catch(() => {});
  try { const { createScene } = await import('./scene.js'); sc = createScene($('cena'), onde); img = sc.portraits(PEOPLE); } catch (e) { console.error(e); $('carrega').textContent = 'Este aparelho não conseguiu abrir o 3D. Tente em outro navegador.'; return; }
  sc.S.onframe = frame; $('carrega').hidden = true; $('escolha').hidden = false; setup(); menu(); plug();
})();
