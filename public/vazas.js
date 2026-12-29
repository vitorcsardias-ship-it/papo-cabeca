// Truco paulista, truco mineiro e capote (jogo de vazas com palpite): regras puras, sem tela.
// Carta = valor*4 + naipe, igual ao poker; o baralho não tem 8, 9 nem 10.
const ORD = [2, 3, 4, 5, 10, 9, 11, 12, 0, 1]; // 4 5 6 7 Q J K A 2 3, da mais fraca para a mais forte
export const FORCA = ORD;
export const DECK = Array.from({ length: 52 }, (_, i) => i).filter(c => ORD.includes(c >> 2));
const NAIPE = [3, 0, 2, 1]; // paus, ouros, copas, espadas: força do naipe na manilha
const FIXAS = [5 * 4 + 1, 12 * 4 + 3, 5 * 4 + 2, 2 * 4]; // mineiro: 7 de ouros, ás de espadas, 7 de copas, 4 de paus
export const MODES = {
  poker: { n: 'Poker', d: 'Texas Hold\'em valendo tampinha. Quem limpar a mesa ganha.' },
  mineiro: { n: 'Truco Mineiro', truco: true, esc: [2, 4, 8, 10, 12], d: 'Manilhas fixas, e a mão começa valendo 2.' },
  paulista: { n: 'Truco Paulista', truco: true, esc: [1, 3, 6, 9, 12], d: 'A vira escolhe a manilha, e a mão começa valendo 1.' },
  capote: { n: 'Capote', d: 'Palpite com tampinhas. Errou, bebe uma dose. Bebeu todas, capotou!' },
};
export const FIM = 12;
// regras que a turma escolhe: p = pontos do truco, c = vale carta virada, v = doses do capote (0 = o normal, 4)
export const PONTOS = [6, 12, 24], VIDAS = [3, 4, 5, 6];
export const regra = r => ({ p: PONTOS.includes(r?.p) ? r.p : FIM, c: r?.c !== false, v: VIDAS.includes(r?.v) ? r.v : 0, e: r?.e === true });
// cartas especiais do capote (e = true); no modo raiz ninguém recebe. alvo: pede uma pessoa; muda: pede mais ou menos
export const ESP = [null,
  { n: 'Passa a saideira', d: 'Se você errar o palpite, uma das suas doses vai para quem você escolher.', alvo: true },
  { n: 'Olho gordo', d: 'Espie uma carta da mão de alguém. Só você vê.', alvo: true },
  { n: 'Troca a vira', d: 'Sai uma vira nova e a manilha muda para todo mundo.' },
  { n: 'Mundo ao contrário', d: 'Nesta vaza, a carta mais fraca é que ganha.' },
  { n: 'Pensando bem', d: 'Mude o seu palpite em uma tampinha.', muda: true },
  { n: 'Café forte', d: 'Se você errar o palpite, bebe uma dose a menos.' },
  { n: 'Vaza batizada', d: 'Quem levar esta vaza bebe uma dose a mais no fim da rodada.' },
];
export const manilha = vira => ORD[(ORD.indexOf(vira >> 2) + 1) % 10];
// força da carta; vira = null no mineiro. De 20 para cima é manilha
export const power = (c, vira) => { if (vira == null) { const k = FIXAS.indexOf(c); return k >= 0 ? 20 + k : ORD.indexOf(c >> 2); } return c >> 2 === manilha(vira) ? 20 + NAIPE[c & 3] : ORD.indexOf(c >> 2); };
const shuffle = (d, R) => { d = d.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
// quem leva o que está na mesa: índice em tb, ou -1 se empatou entre lados diferentes. Carta virada não ganha de ninguém
function top(tb, pw, side) { let b = -1, w = -1, tie = false; tb.forEach((x, k) => { const p = x.h ? -1 : pw(x.c); if (p > b) { b = p; w = k; tie = false; } else if (p === b && (w < 0 || side(x.i) !== side(tb[w].i))) tie = true; }); return w < 0 || tie ? -1 : w; }

class Base {
  constructor(ids, stack, R) { this.R = R; this.p = ids.map(id => ({ id, stack, bet: 0, cards: [], fold: false, allin: false, bid: null, made: 0 })); this.dealer = -1; this.phase = 'idle'; this.tb = []; this.tricks = []; this.vira = null; this.board = []; this.hum = ids.map((_, i) => !i); }
  after(i, ok = () => true) { for (let k = 1; k <= this.p.length; k++) { const j = (i + k) % this.p.length; if (ok(this.p[j])) return j; } return -1; }
  get live() { return this.p.filter(p => !p.fold); }
  pw(c) { return power(c, this.vira); }
  // given = { vira } quando as cartas vêm de outra aba
  give(k, vira, given) { const d = shuffle(DECK, this.R); this.k = k; for (const p of this.p) p.cards = p.fold || given ? [] : d.splice(0, k); this.vira = given ? given.vira : vira ? d.pop() : null; this.tb = []; this.tricks = []; this.gone = []; }
  put(i, c, h) { const p = this.p[i]; p.cards = this.testa ? [] : p.cards.filter(x => x !== c); this.tb.push({ i, c, h: !!h }); if (!h) this.gone.push(c); }
}

export class Truco extends Base {
  constructor(ids, mode, R = Math.random, reg) { super(ids, 0, R); const r = regra(reg); this.fim = r.p; this.cob = r.c; this.mode = mode; this.esc = MODES[mode].esc; }
  side(i) { return i % 2; }
  pts(s) { return this.p[s].stack; }
  // quem responde pela dupla: gente antes do computador
  voice(s) { const o = this.p.map((_, k) => (this.dealer + 1 + k) % this.p.length).filter(i => this.side(i) === s); return o.find(i => this.hum[i]) ?? o[0]; }
  start(d0, given) {
    this.dealer = d0 ?? this.after(this.dealer); this.give(3, this.mode === 'paulista', given); this.step = 0; this.last = -1; this.ask = null; this.win = null; this.turn = this.lead = this.after(this.dealer);
    const lim = this.fim - this.esc[0], a = [0, 1].map(s => this.pts(s) >= lim); this.ferro = a[0] && a[1]; this.quente = a[0] || a[1]; // mão de ferro; mão de onze (ou de dez)
    if (this.quente && !this.ferro) { this.phase = 'onze'; this.turn = this.voice(a[0] ? 0 : 1); } else this.phase = 'play';
  }
  get val() { return this.esc[this.step]; }
  legal(i = this.turn) { const s = this.side(i), n = this.ask ? this.ask + 1 : this.step + 1; return { raise: !this.quente && this.phase !== 'onze' && this.last !== s && n < this.esc.length ? this.esc[n] : 0, hide: this.cob && !this.ferro && this.tricks.length > 0 }; }
  // play (c, escondida) | raise | yes | no
  act(type, c, h) {
    const i = this.turn, s = this.side(i), l = this.legal(i), r = { i, type, c, h: !!h, val: 0 };
    if (this.phase === 'play' && type === 'play') { this.put(i, c, r.h = h && l.hide); if (this.tb.length === this.p.length) this.phase = 'trick'; else this.turn = this.after(i); }
    else if (type === 'raise' && l.raise) { if (this.ask) this.step = this.ask; else this.back = i; this.ask = this.step + 1; this.last = s; this.phase = 'ask'; r.val = this.esc[this.ask]; this.turn = this.voice(1 - s); }
    else if (this.phase === 'ask' && type === 'no') this.over(1 - s);
    else if (this.phase === 'ask') { r.type = 'yes'; this.step = this.ask; this.ask = null; this.phase = 'play'; this.turn = this.back; r.val = this.val; }
    else if (this.phase === 'onze' && type === 'no') this.over(1 - s);
    else if (this.phase === 'onze') { r.type = 'yes'; this.step = 1; this.phase = 'play'; this.turn = this.lead; r.val = this.val; }
    else throw new Error('jogada inválida: ' + type + ' em ' + this.phase);
    return r;
  }
  over(s) { this.win = s; this.phase = 'end'; }
  // fecha a rodada: devolve quem levou (-1 = empatou)
  close() {
    const k = top(this.tb, c => this.pw(c), i => this.side(i)), w = k < 0 ? -1 : this.tb[k].i; this.tb = []; this.tricks.push(w < 0 ? -1 : this.side(w)); this.lead = this.turn = w < 0 ? this.lead : w;
    const [a, b, c] = this.tricks, n = this.tricks.length; this.phase = 'play';
    if (n === 2) { if (a === b && a >= 0) this.over(a); else if (a < 0 && b >= 0) this.over(b); else if (b < 0 && a >= 0) this.over(a); }
    if (n === 3) this.over(c >= 0 ? c : a);
    return w;
  }
  finish() { const pts = this.win < 0 ? 0 : this.val; this.p.forEach((p, i) => { if (this.side(i) === this.win) p.stack = Math.min(this.fim, p.stack + pts); }); this.phase = 'idle'; return { win: this.win, pts }; }
}

export const DOSES = 4; // stack no capote = copinhos cheios que ainda faltam beber
// começa com 3 cartas, desce até a da testa (1), sobe até 5 e volta
export const cartasNaMao = h => [3, 2, 1, 2, 3, 4, 5, 4][(h - 1) % 8];
export class Capote extends Base {
  constructor(ids, R = Math.random, reg) { super(ids, regra(reg).v || DOSES, R); this.max = this.p[0].stack; this.esp = regra(reg).e; }
  get testa() { return this.k === 1; } // rodada de uma carta: cada um vê a dos outros, nunca a própria
  force(c) { return power(c, this.vira); }
  pw(c) { return this.inv ? 23 - this.force(c) : this.force(c); } // mundo ao contrário: a fraca vira forte
  start(d0, given, k = 1) {
    for (const p of this.p) { p.fold = p.stack <= 0; p.bid = null; p.made = 0; p.sp = 0; p.usou = false; p.cafe = false; p.passa = -1; p.pinga = 0; } this.inv = this.bat = false; const ok = p => !p.fold;
    this.dealer = d0 ?? this.after(this.dealer, ok); this.give(k, true, given); if (this.esp && !given) this.p.forEach((p, i) => { if (!p.fold) do p.sp = 1 + Math.floor(this.R() * 7); while (p.sp === 2 && !this.hum[i]); }); this.turn = this.lead = this.after(this.dealer, ok); this.phase = 'bid';
  }
  get sum() { return this.p.reduce((s, p) => s + (p.bid || 0), 0); }
  // palpites permitidos: o último a falar não pode fechar a conta
  bids() { const last = this.live.filter(p => p.bid == null).length === 1; return Array.from({ length: this.k + 1 }, (_, n) => n).filter(n => !last || this.sum + n !== this.k); }
  // a especial i pode ser usada agora? a = lugar escolhido, ou mais/menos uma tampinha
  pode(i, c, a) { const p = this.p[i], e = ESP[c]; if (!e || this.phase !== 'play' || this.turn !== i || p.sp !== c) return false; if (e.alvo) return a !== i && !!this.p[a] && !this.p[a].fold; return !e.muda || Math.abs(a) === 1 && p.bid + a >= 0 && p.bid + a <= this.k; }
  // usa a especial e a vez continua. z = o que só quem comanda sabe (a vira nova, a carta espiada)
  usa(c, a, z) {
    const i = this.turn, p = this.p[i]; p.sp = 0; p.usou = true;
    if (c === 1) p.passa = a; else if (c === 2) z ??= this.p[a].cards[Math.floor(this.R() * this.p[a].cards.length)] ?? -1;
    else if (c === 3) { if (z == null) { const tem = new Set([this.vira, ...this.gone, ...this.p.flatMap(q => q.cards)]); z = shuffle(DECK.filter(x => !tem.has(x)), this.R)[0] ?? this.vira; } this.gone.push(this.vira); this.vira = z; }
    else if (c === 4) this.inv = true; else if (c === 5) p.bid += a; else if (c === 6) p.cafe = true; else if (c === 7) this.bat = true;
    return { i, type: 'sp', c, a, z };
  }
  act(type, c, h, a, z) {
    if (type === 'sp' && this.phase === 'play') return this.usa(c, a, z);
    const i = this.turn, p = this.p[i], ok = q => !q.fold, r = { i, type, c };
    if (this.phase === 'bid' && type === 'bid') { const b = this.bids(); p.bid = r.c = b.includes(c) ? c : b[0]; if (this.live.every(q => q.bid != null)) { this.phase = 'play'; this.turn = this.lead; } else this.turn = this.after(i, ok); }
    else if (this.phase === 'play' && type === 'play') { this.put(i, c); if (this.tb.length === this.live.length) this.phase = 'trick'; else this.turn = this.after(i, ok); }
    else throw new Error('jogada inválida: ' + type + ' em ' + this.phase);
    return r;
  }
  close() { const k = top(this.tb, c => this.pw(c), i => i), w = k < 0 ? -1 : this.tb[k].i; this.tb = []; this.tricks.push(w); if (w >= 0) { this.p[w].made++; if (this.bat) this.p[w].pinga++; this.lead = w; } this.inv = this.bat = false; this.turn = this.lead; this.phase = this.tricks.length === this.k ? 'end' : 'play'; return w; }
  // cada vaza de diferença custa uma vida; se todo mundo cairia junto, quem errou menos fica com uma
  finish() {
    const l = this.live, lost = {}, erro = {}, fx = [], at = p => this.p.indexOf(p), left = p => p.stack - lost[at(p)]; l.forEach(p => lost[at(p)] = erro[at(p)] = Math.abs(p.bid - p.made));
    l.forEach(p => { const i = at(p); if (p.cafe && lost[i]) { lost[i]--; fx.push([6, i]); } if (p.passa >= 0 && lost[i] && lost[p.passa] != null) { lost[i]--; p.deu = p.passa; } else p.deu = -1; });
    l.forEach(p => { if (p.deu >= 0) { lost[p.deu]++; fx.push([1, at(p), p.deu]); } if (p.pinga) { lost[at(p)] += p.pinga; fx.push([7, at(p)]); } });
    const best = Math.max(...l.map(left)); l.forEach(p => { const n = left(p); p.stack = best <= 0 && n === best ? 1 : Math.max(0, n); }); this.phase = 'idle'; return { lost, erro, fx };
  }
}

// ---------- computador ----------
const low = (a, pw) => a.reduce((x, y) => pw(y) < pw(x) ? y : x), high = (a, pw) => a.reduce((x, y) => pw(y) > pw(x) ? y : x);
// distribui o que ninguém viu e joga a mão até o fim; devolve a mesa simulada
function sim(T, i, first, R) {
  if (T.testa) first = null; const own = T.testa ? [] : T.p[i].cards, vejo = T.testa ? T.p.flatMap((p, j) => j === i ? [] : p.cards) : own, used = new Set([...vejo, ...T.gone, ...(T.vira == null ? [] : [T.vira])]), d = shuffle(DECK.filter(c => !used.has(c)), R), pw = c => S.pw(c);
  const S = Object.create(Object.getPrototypeOf(T)); Object.assign(S, T, { tb: T.tb.slice(), tricks: T.tricks.slice(), gone: [] });
  const on = new Set(T.tb.map(x => x.i)), rest = T.k - T.tricks.length; S.p = T.p.map((p, j) => ({ ...p, cards: T.testa ? (j !== i ? p.cards.slice() : on.has(j) ? [] : d.splice(0, 1)) : j === i ? own.slice() : p.fold ? [] : d.splice(0, rest - (on.has(j) ? 1 : 0)) }));
  if (S.phase === 'ask') { S.phase = 'play'; S.turn = T.back; S.ask = null; } else if (S.phase === 'onze') { S.phase = 'play'; S.turn = S.lead; }
  if (S.phase === 'bid') { S.phase = 'play'; S.turn = S.lead; }
  for (let g = 0; g < 80 && S.phase !== 'end'; g++) {
    if (S.phase === 'trick') { S.close(); continue; }
    const j = S.turn, h = S.p[j].cards; let c; if (j === i && first != null) { c = first; first = null; } else {
      const best = S.tb.length ? Math.max(...S.tb.map(x => x.h ? -1 : pw(x.c))) : -1, up = h.filter(x => pw(x) > best), p = S.p[j];
      if (S instanceof Truco) { const k = top(S.tb, pw, x => S.side(x)); c = k >= 0 && S.side(S.tb[k].i) === S.side(j) ? low(h, pw) : up.length ? (S.tb.length ? low(up, pw) : high(h, pw)) : low(h, pw); }
      else { const want = p.bid == null || p.bid > p.made; const dn = h.filter(x => pw(x) < best); c = want ? (up.length ? (S.tb.length === S.live.length - 1 ? low(up, pw) : high(up, pw)) : low(h, pw)) : dn.length ? high(dn, pw) : low(h, pw); }
    }
    S.act('play', c);
  }
  return S;
}
// chance de a dupla levar a mão jogando a carta c
function chance(T, i, c, n, R) { let w = 0; for (let k = 0; k < n; k++) { const x = sim(T, i, c, R).win; w += x === T.side(i) ? 1 : x < 0 ? .5 : 0; } return w / n; }
const rank = (l, f) => l.map(c => [f(c), c]).sort((a, b) => b[0] - a[0]);
// s = { firme, bravo, blefe } de 0 a 1; heat = provocação
export function pensa(T, i, s, { R = Math.random, heat = 0, n = 50 } = {}) {
  const h = T.p[i].cards, pw = c => T.pw(c), bias = c => -pw(c) * .0015; // no aperto, guarda a carta boa
  if (T instanceof Capote) {
    if (T.phase === 'bid') { let m = 0; for (let k = 0; k < n * 2; k++) m += sim(T, i, null, R).p[i].made; m = m / n / 2 + (s.bravo - .5) * .3; return { type: 'bid', c: T.bids().reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a) }; }
    if (T.testa) return { type: 'play', c: h[0] };
    return { type: 'play', c: rank(h, c => { let e = 0; for (let k = 0; k < n; k++) { const p = sim(T, i, c, R).p[i]; e -= Math.abs(p.bid - p.made); } return e / n; })[0][1] };
  }
  const l = T.legal(i);
  if (T.phase === 'onze') return { type: chance(T, i, null, n * 2, R) > .4 - (.5 - s.firme) * .1 ? 'yes' : 'no' };
  if (T.phase === 'ask') {
    const eq = chance(T, i, null, n * 2, R) - .09 + heat * .1 + (.5 - s.firme) * .1, v = T.val, V = T.esc[T.ask], need = (1 - v / V) / 2;
    if (l.raise && eq > .74 - s.bravo * .1 && R() < .6) return { type: 'raise', bluff: false };
    if (l.raise && eq < need && R() < s.blefe * .06) return { type: 'raise', bluff: true };
    return { type: eq > need ? 'yes' : 'no' };
  }
  const [eq, c] = T.ferro ? [.5, h[R() * h.length | 0]] : rank(h, c => chance(T, i, c, n, R) + bias(c))[0];
  if (l.raise) { if (eq > .76 - s.bravo * .1 && R() < .25 + s.bravo * .35) return { type: 'raise', bluff: false }; if (eq < .4 && R() < s.blefe * .09) return { type: 'raise', bluff: true }; }
  // carta que não ganha de ninguém pode ir virada, para esconder o jogo
  const perde = T.tb.length && pw(c) < Math.max(...T.tb.map(x => x.h ? -1 : pw(x.c)));
  return { type: 'play', c, h: l.hide && !!perde && R() < .3 };
}
// quanto a pessoa deve errar jogando o melhor que dá
const erra = (T, i, R, n = 14) => Math.min(...T.p[i].cards.map(c => { let e = 0; for (let k = 0; k < n; k++) { const p = sim(T, i, c, R).p[i]; e += Math.abs(p.bid - p.made); } return e / n; }));
// o computador decide se usa a especial antes de jogar: { type, c, a } ou null
export function especial(T, i, R = Math.random) {
  const p = T.p[i], c = p.sp; if (!c || T.phase !== 'play' || T.turn !== i) return null;
  const com = f => { const S = Object.create(Object.getPrototypeOf(T)); Object.assign(S, T, { p: T.p.map(q => ({ ...q })), gone: T.gone.slice() }); f(S); return erra(S, i, R); }, agora = erra(T, i, R), fim = T.tricks.length >= T.k - 1, usa = a => ({ type: 'sp', c, a: a ?? 0 });
  const o = T.p.map((_, j) => j).filter(j => j !== i && !T.p[j].fold), alvo = o[Math.floor(R() * o.length)];
  if (c === 1) return agora > .5 && alvo != null ? usa(alvo) : null; if (c === 6) return agora > .5 ? usa() : null;
  if (c === 3) return agora > .7 && R() < .7 ? usa() : null; if (c === 4) return agora - com(S => { S.inv = true; }) > .3 ? usa() : null;
  if (c === 5) { const l = [-1, 1].filter(a => T.pode(i, c, a)).map(a => [com(S => { S.p[i].bid += a; }), a]).sort((x, y) => x[0] - y[0])[0]; return l && agora - l[0] > .35 ? usa(l[1]) : null; }
  return c === 7 && p.bid <= p.made && (fim || R() < .4) ? usa() : null;
}
export const novaMesa = (mode, ids, R, reg) => mode === 'capote' ? new Capote(ids, R, reg) : new Truco(ids, mode, R, reg);
