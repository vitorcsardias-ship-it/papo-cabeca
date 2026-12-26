// Texas Hold'em sem limite: regras puras, sem tela. Carta = valor*4 + naipe (valor 0 = dois ... 12 = ás)
export const VAL = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
export const SUIT = ['♣', '♦', '♥', '♠'];
const ONE = ['dois','três','quatro','cinco','seis','sete','oito','nove','dez','valete','dama','rei','ás'];
const MANY = ['dois','três','quatros','cincos','seis','setes','oitos','noves','dez','valetes','damas','reis','ases'];
export const HANDS = ['Carta alta','Um par','Dois pares','Trinca','Sequência','Flush','Full house','Quadra','Straight flush'];

const straight = m => { for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h; return (m & 0x100F) === 0x100F ? 3 : -1; };
const pack = (cat, k) => { let s = cat; for (let i = 0; i < 5; i++) s = s * 13 + (k[i] ?? 0); return s; };
// Melhor mão de 5 entre 2 a 7 cartas; número maior vence
export function score(cards) {
  const n = new Array(13).fill(0), sm = [0, 0, 0, 0], sc = [0, 0, 0, 0];
  let m = 0;
  for (const c of cards) { const v = c >> 2, s = c & 3; n[v]++; m |= 1 << v; sm[s] |= 1 << v; sc[s]++; }
  const f = sc.findIndex(x => x >= 5);
  if (f >= 0) { const h = straight(sm[f]); if (h >= 0) return pack(8, [h]); }
  let q = -1; const t = [], p = [], hi = [];
  for (let v = 12; v >= 0; v--) { if (n[v] === 4) q = v; else if (n[v] === 3) t.push(v); else if (n[v] === 2) p.push(v); if (n[v]) hi.push(v); }
  const kick = (no, k) => hi.filter(v => !no.includes(v)).slice(0, k);
  if (q >= 0) return pack(7, [q, ...kick([q], 1)]);
  if (t.length && (t.length > 1 || p.length)) return pack(6, [t[0], Math.max(t[1] ?? -1, p[0] ?? -1)]);
  if (f >= 0) { const k = []; for (let v = 12; v >= 0 && k.length < 5; v--) if (sm[f] >> v & 1) k.push(v); return pack(5, k); }
  const h = straight(m);
  if (h >= 0) return pack(4, [h]);
  if (t.length) return pack(3, [t[0], ...kick([t[0]], 2)]);
  if (p.length > 1) return pack(2, [p[0], p[1], ...kick([p[0], p[1]], 1)]);
  if (p.length) return pack(1, [p[0], ...kick([p[0]], 3)]);
  return pack(0, hi.slice(0, 5));
}
export const cat = s => Math.floor(s / 13 ** 5);
export function handName(s) {
  const c = cat(s), a = Math.floor(s / 13 ** 4) % 13, b = Math.floor(s / 13 ** 3) % 13;
  return [`${ONE[a][0].toUpperCase() + ONE[a].slice(1)} na mesa e na coragem`, `Par de ${MANY[a]}`, `Dois pares: ${MANY[a]} e ${MANY[b]}`, `Trinca de ${MANY[a]}`, `Sequência até ${ONE[a]}`, `Flush de ${ONE[a]}`, `Full house: ${MANY[a]} com ${MANY[b]}`, `Quadra de ${MANY[a]}`, a === 12 ? 'Royal flush' : `Straight flush até ${ONE[a]}`][c].replace('Ás na mesa e na coragem', 'Ás na maior').replace(/^(\S+) na mesa e na coragem/, 'Só carta alta: $1').replace('Ás na maior', 'Só carta alta: ás').replace(/alta: (.)/, (_, x) => 'alta: ' + x.toLowerCase());
}

export class Table {
  constructor(ids, stack, R = Math.random) {
    this.R = R; this.p = ids.map(id => ({ id, stack, bet: 0, total: 0, cards: [], fold: true, allin: false, acted: false }));
    this.dealer = -1; this.board = []; this.sb = 5; this.bb = 10; this.phase = 'idle';
  }
  after(i, ok) { for (let k = 1; k <= this.p.length; k++) { const j = (i + k) % this.p.length; if (ok(this.p[j])) return j; } return -1; }
  get live() { return this.p.filter(p => !p.fold); }
  get pot() { return this.p.reduce((s, p) => s + p.total, 0); }
  // d = quem dá as cartas, quando a ordem vem de outra aba
  start(d0) {
    const d = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) { const j = Math.floor(this.R() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    this.deck = d; this.board = []; this.raises = 0;
    for (const p of this.p) Object.assign(p, { bet: 0, total: 0, allin: false, acted: false, fold: p.stack <= 0, cards: p.stack > 0 ? [d.pop(), d.pop()] : [] });
    const alive = p => !p.fold;
    this.dealer = d0 ?? this.after(this.dealer, alive);
    this.sbi = this.live.length === 2 ? this.dealer : this.after(this.dealer, alive);
    this.bbi = this.after(this.sbi, alive);
    this.pay(this.sbi, this.sb); this.pay(this.bbi, this.bb);
    this.cur = this.bb; this.step = this.bb;
    this.phase = 'bet'; this.turn = this.bbi; this.next();
  }
  pay(i, n) { const p = this.p[i]; n = Math.min(n, p.stack); p.stack -= n; p.bet += n; p.total += n; if (!p.stack) p.allin = true; return n; }
  legal(i = this.turn) {
    const p = this.p[i], call = Math.min(this.cur - p.bet, p.stack), max = p.bet + p.stack;
    const rivals = this.live.some(q => q !== p && !q.allin);
    return { call, max, min: Math.min(this.cur + this.step, max), raise: !p.acted && max > this.cur && rivals };
  }
  // type: fold | call (passar quando não há o que pagar) | raise (to = total na rodada)
  act(type, to) {
    const i = this.turn, p = this.p[i], l = this.legal(i);
    if (type === 'raise' && !l.raise) type = 'call';
    if (type === 'fold') p.fold = true;
    else if (type === 'call') this.pay(i, l.call);
    else {
      to = Math.max(l.min, Math.min(l.max, Math.round(to)));
      this.pay(i, to - p.bet);
      const inc = to - this.cur;
      if (inc >= this.step) { this.step = inc; for (const q of this.p) q.acted = false; }
      this.cur = to; this.raises++;
    }
    p.acted = true; this.next();
    return { i, type, to: p.bet, paid: l.call, allin: p.allin };
  }
  next() {
    if (this.live.length === 1) { this.phase = 'end'; return; }
    const can = this.live.filter(p => !p.allin);
    const need = p => !p.fold && !p.allin && (p.bet < this.cur || (!p.acted && can.length > 1));
    const j = this.after(this.turn, need);
    if (j >= 0) { this.turn = j; this.phase = 'bet'; } else this.phase = this.board.length === 5 ? 'end' : 'deal';
  }
  deal(given) {
    const n = this.board.length ? 1 : 3, c = [];
    for (let k = 0; k < n; k++) c.push(given ? given[k] : this.deck.pop());
    this.board.push(...c);
    for (const p of this.p) { p.bet = 0; p.acted = false; }
    this.cur = 0; this.step = this.bb; this.raises = 0; this.turn = this.dealer; this.next();
    return c;
  }
  // Divide pote principal e paralelos; devolve quem ganhou quanto
  finish() {
    const win = {}, live = this.live, sc = new Map(), show = live.length > 1;
    if (show) for (const p of live) sc.set(p, score([...p.cards, ...this.board]));
    let prev = 0, left = this.pot;
    const lv = [...new Set(live.map(p => p.total))].sort((a, b) => a - b);
    lv.forEach((top, k) => {
      let pot = this.p.reduce((s, p) => s + Math.max(0, Math.min(p.total, top) - prev), 0);
      if (k === lv.length - 1) pot = left;
      left -= pot; prev = top;
      const el = live.filter(p => p.total >= top), best = Math.max(...el.map(p => sc.get(p) ?? 0));
      const w = el.filter(p => (sc.get(p) ?? 0) === best).map(p => this.p.indexOf(p));
      w.sort((a, b) => (a - this.dealer - 1 + this.p.length) % this.p.length - (b - this.dealer - 1 + this.p.length) % this.p.length);
      const each = Math.floor(pot / w.length); let odd = pot - each * w.length;
      for (const i of w) { const g = each + (odd-- > 0 ? 1 : 0); win[i] = (win[i] || 0) + g; this.p[i].stack += g; }
    });
    this.phase = 'idle';
    return { win, show, score: Object.fromEntries([...sc].map(([p, s]) => [this.p.indexOf(p), s])) };
  }
}

// Chance de ganhar por simulação. known = carta que a mutreta revelou de um adversário
export function equity(cards, board, foes, n = 160, R = Math.random, known = []) {
  const used = new Set([...cards, ...board, ...known]), d = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) d.push(c);
  let w = 0;
  for (let t = 0; t < n; t++) {
    let k = 0; const draw = () => { const j = k + Math.floor(R() * (d.length - k)); [d[k], d[j]] = [d[j], d[k]]; return d[k++]; };
    const b = board.slice(); while (b.length < 5) b.push(draw());
    const me = score([...cards, ...b]); let tie = 1, lose = false;
    for (let f = 0; f < foes; f++) { const h = f === 0 && known.length ? [known[0], draw()] : [draw(), draw()]; const s = score([...h, ...b]); if (s > me) lose = true; else if (s === me) tie++; }
    if (!lose) w += 1 / tie;
  }
  return w / n;
}
// Decisão de um personagem. s = { firme, bravo, blefe } de 0 a 1; heat = provocação
export function decide(T, i, s, { R = Math.random, heat = 0, known = [] } = {}) {
  const p = T.p[i], l = T.legal(i), foes = T.live.length - 1;
  let eq = equity(p.cards, T.board, foes, 160, R, known);
  const fair = 1 / (foes + 1), pot = T.pot, odds = l.call / (pot + l.call || 1);
  if (l.call > 0) eq -= Math.min(.14, .035 * T.raises + .1 * l.call / (p.stack + p.bet + 1)) * (1 - heat);
  const str = eq / fair, size = f => p.bet + l.call + Math.max(T.bb * 2, pot * f);
  const bet = (f, bluff) => { let to = Math.round(size(f) / 5) * 5; if (to > l.max * .75) to = l.max; return { type: 'raise', to, bluff }; };
  const hot = T.raises >= 3 ? .3 : 1;
  if (l.raise) {
    if (eq > .78 || (str > 1.55 + s.firme * .35 && eq > .34)) { if (R() < (.45 + s.bravo * .5) * hot) return bet(.45 + R() * .5 + s.bravo * .3, false); }
    else if (str < 1.05 && foes <= 3 && R() < s.blefe * (T.board.length ? .34 : .16) * hot * (l.call > pot * .4 ? .3 : 1)) return bet(.5 + R() * .4, true);
  }
  if (!l.call) return { type: 'call' };
  const loose = (.5 - s.firme) * .12 + heat * .08;
  return { type: eq + loose > odds + .02 || (l.call <= T.bb && str > .75 + s.firme * .3 && !T.board.length) ? 'call' : 'fold', bluff: eq < odds };
}
