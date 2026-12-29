// Fluxo do truco e do capote na tela. As regras ficam em vazas.js; a mesa, o squad e o menu, em main.js.
import { MODES, ESP, pensa, especial, cartasNaMao, manilha, FORCA } from './vazas.js';
import { VAL, SUIT } from './poker.js';
const GRITO = ['', 'Truco!', 'Seis!', 'Nove!', 'Doze!'], JOGO = ['play', 'ask', 'onze', 'bid'];
const nomeC = c => VAL[c >> 2] + SUIT[c & 3], pl = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;

export function rodadas(x) {
  const { $, btn, line, talk, say, draw, wait, guard, pick, D, send, nameOf, ui, snd, BY, ONLINE } = x, sc = () => x.sc();
  const T = () => x.G().t, tr = () => !!MODES[x.G().mode].truco, meu = i => i % 2 === 0; // lugar 0 sou eu; no truco os pares são a minha dupla
  const grito = (t, k) => GRITO[k ?? t.ask], quem = i => i || x.G().espia ? nameOf(i) : 'Você', soEu = i => !i && !x.G().espia;

  const doses = n => pl(n, 'dose'), copos = (p, t) => `<span class="copos" aria-label="faltam ${doses(p.stack)}">` + Array.from({ length: t.max }, (_, k) => `<i class="${k < p.stack ? '' : 'v'}"></i>`).join('') + '</span>';
  const pinga = () => { const G = x.G(); if (!tr()) G.t.p.forEach((p, i) => G.in[i] && sc().doses(i - 1, p.stack, G.t.max)); }; // acerta os copos da mesa com o placar
  function desenha() {
    const G = x.G(), t = G.t, vez = G.live && JOGO.includes(t.phase) ? t.turn : -1, dupla = t.p.length === 4;
    x.tags().forEach((e, i) => {
      const p = t.p[i + 1], d = e.plate.firstChild; e.plate.hidden = tr() && !G.in[i + 1]; d.innerHTML = '<div class="plate"><b></b><span></span></div>'; d.querySelector('b').textContent = nameOf(i + 1);
      { const c = t.testa && G.live && !t.gone.includes(G.testa?.[i + 1]) ? G.testa?.[i + 1] : null; if (c != null) d.querySelector('b').insertAdjacentHTML('beforeend', `<i class="tc${(c & 3) % 3 ? ' v' : ''}">${VAL[c >> 2]}${NP[c & 3]}</i>`); } // no celular a testa fica pequena: a carta aparece também ao lado do nome
      d.querySelector('span').textContent = tr() ? (G.espia ? (dupla ? `Dupla de ${nameOf(i + 1 === 2 ? 0 : i + 1 === 3 ? 1 : 3)}` : pl(p.stack, 'ponto')) : dupla && meu(i + 1) ? 'Sua dupla' : 'Contra você') : '';
      if (!tr()) d.querySelector('span').innerHTML = !G.in[i + 1] ? 'Capotou 💤' : copos(p, t) + (p.bid != null && G.live ? ` <em>${p.made} de ${p.bid}</em>` : '') + (t.esp && G.live && !p.usou ? '<u title="Tem carta especial">★</u>' : '');
      e.plate.classList.toggle('vez', vez === i + 1); e.plate.classList.toggle('fora', !tr() && !G.in[i + 1]); e.bet.firstChild.replaceChildren();
      const ab = ((innerWidth > 620 && innerHeight > 560 && G.vistas?.[i + 1]) || G.open[i + 1] || []).filter(c => tr() || !t.gone.includes(c)); if (ab.length) d.insertAdjacentHTML('beforeend', '<div class="mini">' + ab.map(c => x.cardEl(c)).join('') + '</div>');
    });
    const me = t.p[0], mine = vez === 0 && G.input, cego = t.ferro || t.testa; x.tags().me.bet.firstChild.replaceChildren();
    const f = c => tr() ? t.pw(c) : t.force(c); if (!cego && G.in[0]) me.cards.sort((a, b) => f(a) - f(b) || (a & 3) - (b & 3)); // da mais fraca para a mais forte; no escuro não, senão entrega a mão
    ordem(G, t); { const fora = !tr() && !G.in[0]; $('mesa').classList.toggle('assiste', fora); if (fora && G.live && !ONLINE() && !$('acoes').querySelector('.sair')) assiste(); }
    x.pot().firstChild.replaceChildren();
    if (tr()) $('euFichas').textContent = pl(me.stack, 'ponto'); else { $('euFichas').innerHTML = copos(me, t); $('euFichas').setAttribute('aria-label', doses(me.stack)); }
    const c = $('cartas'); c.dataset.n = me.cards.length > 2 ? me.cards.length : me.cards.length === 1 ? 1 : 2; c.classList.toggle('fold', !tr() && me.fold); c.classList.toggle('joga', mine && t.phase === 'play');
    c.innerHTML = me.cards.map(k => x.cardEl(cego ? null : k, 'button')).join(''); [...c.children].forEach((b, k) => { b.disabled = !(mine && t.phase === 'play'); b.style.opacity = 1; if (cego) b.setAttribute('aria-label', `Carta ${k + 1}, fechada`); else if ((tr() ? t.pw(me.cards[k]) : t.force(me.cards[k])) >= 20) { b.classList.add('manilha'); b.setAttribute('aria-label', b.getAttribute('aria-label') + ', manilha'); } });
    $('mao').textContent = G.espia ? 'Você está assistindo. Entra na próxima partida, ou antes se abrir lugar.' : !G.in[0] ? 'Você capotou e está assistindo. Vamos ver quem fica de pé!' : !G.live ? $('mao').textContent : t.ferro ? 'Mão de ferro: ninguém vê as próprias cartas.' : t.phase === 'onze' ? '' : tr() ? '' : me.bid == null ? (mine && t.phase === 'bid' ? '' : t.testa ? 'Carta na testa: você vê a dos outros, mas não a sua.' : '') : `Seu palpite: ${me.bid}. Você já fez ${me.made}.`;
    if (!tr() && G.live && me.sp && !G.espia) { const e = line('esp', '★ ' + ESP[me.sp].n); e.title = ESP[me.sp].d; $('mao').append(' ', e); }
    const o = $('tento'); if (tr()) {
      o.innerHTML = '<span>Nós</span><b></b><div class="rod"></div><span>Eles</span><b></b>'; const [a, b] = o.querySelectorAll('b'); a.textContent = me.stack; b.textContent = t.p[1].stack; if (G.espia) { const l = o.querySelectorAll('span'); l[0].textContent = nameOf(0); l[1].textContent = nameOf(1); }
      o.querySelector('.rod').innerHTML = [0, 1, 2].map(k => `<i class="${t.tricks[k] == null ? '' : t.tricks[k] < 0 ? 'emp' : t.tricks[k] ? 'eles' : 'nos'}"></i>`).join('');
      o.setAttribute('aria-label', `Nós ${me.stack}, eles ${t.p[1].stack}`);
    } else { o.textContent = !G.live ? `Rodada ${G.hand}` : `${pl(t.k, 'carta')} na mão, ${pl(t.sum, 'tampinha')}`; }
    if (!G.deadline) $('info').textContent = `${MODES[G.mode].n}, ${tr() ? 'mão' : 'rodada'} ${G.hand}`;
    $('bMut').hidden = true; $('bPapo').disabled = G.espia || G.taunted || (!ONLINE() && (!G.live || !G.in[0]));
  }

  const NP = ['♣', '♦', '♥', '♠'];
  // cantinho da tela: das comuns mais fracas às manilhas desta rodada
  function ordem(G, t) {
    const e = $('ordem'), mv = t.vira == null ? null : manilha(t.vira), k = [G.live, G.sorte, G.mode, t.vira, t.inv, t.bat, tr() && t.val, tr() && t.ask].join(); if (e.dataset.k === k) return; e.dataset.k = k; e.hidden = !G.live || !!G.sorte || (!tr() && t.vira == null) || (t.vira == null && G.mode !== 'mineiro'); if (e.hidden) return;
    const nv = FORCA.filter(i => i !== mv), m = mv == null ? [[5, 1], [12, 3], [5, 2], [2, 0]] : [1, 3, 2, 0].map(s => [mv, s]);
    const nota = tr() ? (t.ask ? `Vale ${t.val}, pediram ${t.esc[t.ask]}` : `A mão vale ${t.val}`) : t.inv ? 'Nesta vaza, a mais fraca ganha!' : t.bat ? 'Vaza batizada!' : '';
    e.innerHTML = (nota ? `<strong>${nota}</strong>` : '') + `<small>Da mais fraca para a mais forte</small><div class="seq">${nv.map(i => `<b>${VAL[i]}</b>`).join('')}</div><small>${mv == null ? 'Manilhas, sempre estas' : `Manilha da ${tr() ? 'mão' : 'rodada'}: ${VAL[mv]}`}</small><div class="seq man">${m.map(([v, s]) => `<b class="${s % 3 ? 'v' : ''}">${VAL[v]}<i>${NP[s]}</i></b>`).join('')}</div>`;
  }

  // ---------- o que aparece grande no meio da tela ----------
  const palco = (cls, html) => { const e = $('palco'); e.getAnimations().forEach(a => a.cancel()); e.className = cls; e.innerHTML = html; e.hidden = e.inert = false; e.dataset.n = +(e.dataset.n || 0) + 1; return e; };
  // encolhe e voa até um ponto da tela, onde fica a versão pequena
  async function guarda(e, [px, py]) {
    if (e.hidden) return; const r = e.getBoundingClientRect(), n = e.dataset.n;
    if (!calmo()) await Promise.race([e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${px - r.left - r.width / 2}px,${py - r.top - r.height / 2}px) scale(.12)`, opacity: .2 }], { duration: D(340), easing: 'cubic-bezier(.5,0,.8,.4)' }).finished.catch(() => {}), new Promise(f => setTimeout(f, 700))]); if (e.dataset.n === n) e.hidden = true; // se outra coisa já entrou no palco, não esconde
  }
  const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  // a carta roda, freia e para na manilha; depois abre as quatro
  async function sorteio(vira, curto) {
    const m = manilha(vira), e = palco('sorte', '<p>Sorteando a manilha</p><div class="roda"><b></b></div>'), b = e.querySelector('.roda b'), n = curto ? 8 : 12, i0 = FORCA.indexOf(m), meuP = e.firstChild;
    try {
      if (!calmo()) for (let k = n; k > 0; k--) { b.textContent = VAL[FORCA[(i0 + k * 3) % 10]]; b.className = k % 2 ? 'v' : ''; snd.fx('caps'); await wait((curto ? 35 : 45) + 130 * ((n - k) / n) ** 2); }
      if (e.firstChild !== meuP) return; snd.fx('special'); meuP.innerHTML = `A manilha é <strong>${VAL[m]}</strong>`; e.classList.add('fim'); e.querySelector('.roda').innerHTML = [1, 3, 2, 0].map(s => `<b class="${s % 3 ? 'v' : ''}">${VAL[m]}<i>${NP[s]}</i></b>`).join('');
      await wait(curto ? 1000 : 1700);
    } finally { if (e.firstChild === meuP) { const w = innerWidth, baixo = w >= 621 && innerHeight >= 561; await guarda(e, baixo ? [w >= 1000 ? 120 : w / 2, innerHeight - 50] : [110, 130]); } }
  }

  // ---------- a mão ----------
  async function hand() {
    const G = x.G(), t = G.t, st = t.p.map(p => p.stack); G.hand++; G.fim = null; x.fresh(); t.hum = t.p.map((_, i) => !i || !!G.who[i]);
    const k = tr() ? 3 : cartasNaMao(G.hand); t.start(G.d0, null, k); G.d0 = undefined; t.dealt = t.p.map((p, i) => [...(t.testa || p.fold ? t.p.flatMap((q, j) => j === i ? [] : q.cards.map(c => 1000 + j * 100 + c)) : p.cards), ...(p.sp ? [100 + p.sp] : [])]); // a especial vai lacrada junto com as cartas
    if (G.role === 'host') {
      const pub = x.pub(), cs = await guard(Promise.all(t.p.map((p, i) => G.who[i] && t.dealt[i].length ? x.seal(G.who[i].pub, t.dealt[i]) : 0)));
      G.log = { k: G.gid + '.' + G.hand, hd: { g: G.mode, v: t.vira, n: k, h: G.hand, d: t.dealer, sb: 5, st, m: G.m, mut: false, cs, cn: G.cen, rg: G.reg, ids: G.ids, nm: G.nm, w: x.whoList(), pub, tt: G.turn }, ev: [] }; x.publish();
      G.extra.splice(0).forEach(([i, s]) => x.speak(i, s));
    }
    G.testa = t.testa ? t.p.map((p, i) => i ? p.cards[0] : null) : null; G.vistas = !t.testa && t.p[0].fold ? t.p.map(p => p.cards.slice()) : null; await begin(t.p[0].cards);
    while (t.phase !== 'end') {
      if (t.phase === 'trick') { send(['f']); await fecha(); continue; }
      const i = t.turn; if (t.testa && t.phase === 'play' && !t.p[i].sp) { await wait(t.tb.length ? 350 : 900); await pausa(apply({ type: 'play', c: t.p[i].cards[0] })); continue; } // sem escolha: a carta da testa cai sozinha
      x.onTurn(); if (!i) await mine(); else if (G.who[i] && !x.gone(i)) await human(i); else await bot(i);
    }
    send(['e', G.tells.map(y => [y.i, y.bluff ? 1 : 0])]); await end();
  }
  async function begin(cards) {
    const G = x.G(), t = G.t, n = t.p.length; G.live = true; sc().S.K = t.k; G.ids.forEach((_, i) => i && sc().set(i - 1, { fold: 0, mood: 0 })); t.p[0].cards = []; pinga(); draw();
    if (tr() && t.quente) say(t.ferro ? 'Mão de ferro! Todo mundo joga no escuro.' : G.espia ? `A dupla de ${nameOf(t.turn % 2)} está a uma mão de fechar`.replace('A dupla de ', n === 2 ? '' : 'A dupla de ') : `${meu(t.turn) ? 'Vocês estão' : 'Eles estão'} a uma mão de fechar`.replace('Vocês estão', n === 2 ? 'Você está' : 'Vocês estão').replace('Eles estão', n === 2 ? `${nameOf(1)} está` : 'Eles estão'), 2600);
    await guard(sc().dealer(t.dealer - 1)); G.sorte = false; if (t.vira != null && !G.lag && !document.hidden) { G.sorte = true; draw(); try { await sorteio(t.vira, tr()); } finally { G.sorte = false; } draw(); }
    let pronto = false; // animação atrasada não pode mexer na mão depois de distribuída
    for (let k = 0; k < t.k; k++) for (let j = 1; j <= n; j++) { const i = (t.dealer + j) % n; if (t.p[i].fold) continue; snd.fx('card'); const p = sc().dealTo(i - 1, k, D(260), t.testa, G.testa?.[i] ?? G.vistas?.[i]?.[k]); await wait(t.k * n > 12 ? 55 : 95); if (!i) guard(p).then(() => { if (pronto) return; t.p[0].cards = cards.slice(0, k + 1); draw(); }).catch(() => {}); }
    await wait(320); pronto = true; t.p[0].cards = cards.slice(); draw();
  }
  const mao = () => { const t = T(); return t.tricks.length; };
  // aplica a jogada na mesa e mostra
  function apply(d, fala) {
    const G = x.G(), t = G.t, i = t.turn, s = i - 1, r = t.act(d.type, d.c, d.h, d.a, d.z); G.n++; G.deadline = 0; send(r.type === 'sp' ? ['v', i, 'sp', r.c, 0, r.a ?? 0, r.c === 3 ? r.z : -1, d.s || 0] : ['v', i, r.type, r.c ?? -1, r.h ? 1 : 0]);
    if (r.type === 'sp') { mostraEsp(r); draw(); return r; }
    if (r.type === 'play') { snd.fx('card'); sc().joga(s, r.c, r.h, D(340)); if (r.h && i) say(`${nameOf(i)} jogou carta virada`, 1700); }
    else if (r.type === 'bid') { snd.fx('caps'); sc().act(s, 'aposta', .6); sc().palpite(s, r.c, 0); talk(i, r.c ? `Faço ${r.c}.` : 'Não faço nenhuma.'); say(`${quem(i)}: ${r.c ? pl(r.c, 'tampinha') : 'nenhuma tampinha'}`, 1600); }
    else if (r.type === 'raise') { G.est[i].t++; drama(i, t.ask); talk(i, grito(t)); say(`${quem(i)} pediu ${grito(t).slice(0, -1).toLowerCase()}. Vale ${r.val}!`, 2600); }
    else if (r.type === 'yes') { snd.fx('caps'); sc().act(s, 'mesa', .7); talk(i, fala || pick(['Desce!', 'Cai dentro!', 'Tô dentro!'])); say(`${quem(i)} aceitou. Agora vale ${r.val}`, 2000); }
    else { G.est[i].c++; snd.fx('fold'); sc().set(s, { fold: 1 }); talk(i, fala || 'Corri.'); say(`${quem(i)} correu`, 1900); }
    draw(); return r;
  }
  // alguém usou a carta especial
  function mostraEsp(r) {
    const G = x.G(), t = G.t, { i, c, a, z } = r, s = i - 1, q = quem(i), al = ESP[c].alvo ? (a || G.espia ? nameOf(a) : 'você') : '', p = t.p[i];
    snd.fx('special'); sc().act(s, 'festa', 1); if (i) sc().foco(s, D(1100)); berra(ESP[c].n + '!', 1); sc().treme(350, .04);
    if (c === 3 && !G.lag) setTimeout(() => { if (x.G() === G) sorteio(z, true).catch(() => {}); }, D(900)); if (c === 5) sc().palpite(s, p.bid, p.made);
    if (c === 2 && soEu(i) && z >= 0) G.open[a] = [z];
    say(c === 1 ? `Se ${q === 'Você' ? 'você' : q} errar, uma dose vai para ${al}` : c === 2 ? (soEu(i) && z >= 0 ? `${al} tem ${nomeC(z)}` : `${q} espiou uma carta de ${al}`) : c === 3 ? `A manilha agora é ${VAL[manilha(z)]}` : c === 4 ? 'Nesta vaza, a carta mais fraca ganha' : c === 5 ? `${q} mudou o palpite para ${p.bid}` : c === 6 ? `Se ${q === 'Você' ? 'você' : q} errar, bebe uma a menos` : 'Quem levar esta vaza bebe uma a mais', 3200);
    if (c === 1 && !a && !G.espia) x.zum([60, 40, 60]);
  }
  const pausa = r => wait(r.type === 'sp' ? (r.c === 3 ? 3100 : 1900) : r.type === 'play' ? 520 : r.type === 'bid' ? 650 : r.type === 'raise' ? 2100 : 1150);
  const berra = (s, k) => { const e = $('grito'); e.textContent = s; e.dataset.k = k; e.classList.toggle('longo', s.length > 6); e.classList.remove('vai'); void e.offsetWidth; e.classList.add('vai'); };
  // bebeu a última dose: roda e cai para trás
  async function capota(i) {
    const G = x.G(), s = i - 1, eu = soEu(i); if (i) sc().perfil(s, 3300); talk(i, pick(['Tá tudo rodando...', 'Essa desceu quente...', 'Quem apagou a luz?']), 1500); say(`${quem(i)} capotou!`, 3200); setTimeout(() => { if (x.G() !== G) return; snd.fx('caiu'); }, i ? 880 : 300);
    setTimeout(() => { if (x.G() !== G) return; berra('Capotou!', 1); sc().treme(600, .12); if (eu) x.zum([60, 40, 220]); }, i ? 1430 : 850); if (i || eu) await guard(sc().capota(s)); draw(); await wait(900);
  }
  // alguém pediu truco: a câmera chega perto, a pessoa levanta e bate na mesa
  function drama(i, k) {
    const G = x.G(); if (G.lag) return; const s = sc(), r = G; s.act(i - 1, 'truco', D(1500) / 1000); s.foco(i - 1, D(1500)); snd.fx('trick');
    setTimeout(() => { if (x.G() !== r) return; snd.fx('truco'); s.treme(650, .05 + .03 * k); berra(GRITO[k], k); if (T().turn === 0 && !G.espia) x.zum([90, 60, 200]); }, D(650));
  }
  async function fecha() {
    const G = x.G(), t = G.t, n = mao() + 1; G.deadline = 0; const tb = t.tb, w = t.close(); G.fim = { tb, w }; if (w >= 0) G.est[w].z++; if (!tr() && w >= 0) sc().palpite(w - 1, t.p[w].bid, t.p[w].made); sc().leva(w < 0 ? null : w - 1); snd.fx(w < 0 ? 'fold' : 'knock'); draw();
    say(w < 0 ? (tr() ? `${n}ª rodada empatou` : 'Melou! Ninguém leva a vaza') : tr() ? `${n}ª rodada: ${t.p.length === 2 || G.espia ? (soEu(w) ? 'sua' : nameOf(w)) : meu(w) ? 'nossa' : 'deles'}` : `${quem(w)} leva a vaza`, 1700);
    if (w > 0) sc().set(w - 1, { mood: -1 }); await wait(1150); await guard(sc().recolhe(w < 0 ? null : w - 1, D(330))); G.fim = null; draw(); await wait(120);
  }
  async function bot(i) {
    const G = x.G(), t = G.t, p = BY[t.p[i].id]; await wait(420 + Math.random() * 480); const es = !tr() && t.p[i].sp ? especial(t, i) : null; if (es) return pausa(apply(es)); const d = pensa(t, i, p, { heat: G.heat[i] || 0 });
    if (d.type === 'raise' && Math.random() < (d.bluff ? .8 : .14)) { x.tique(i); send(['t', i]); G.tells.push({ i, bluff: d.bluff }); await wait(1400); }
    await pausa(apply(d, d.type === 'no' ? pick(p.fold) : d.type === 'yes' && Math.random() < .6 ? pick(p.call) : ''));
  }

  // ---------- minha vez ----------
  function openInput(done) {
    const G = x.G(), t = G.t; G.input = true; G.virada = false; snd.fx('turn'); x.zum(); const go = a => { const e = $('palco'), voa = a.type === 'bid' && !e.hidden; x.shut(); if (voa) { e.hidden = false; e.inert = true; guarda(e, sc().screen(-1, 'bet')); } draw(); done(a); }, l = tr() ? t.legal(0) : {};
    G.jogar = k => { const c = t.p[0].cards[k]; if (c != null && t.phase === 'play') go({ type: 'play', c, h: G.virada && l.hide }); };
    // 10 segundos para o palpite e para cada carta; contra o computador, o relógio espera se uma janela estiver aberta
    G.deadline = Date.now() + G.turn * 1000; const rel = () => { if (x.G() !== G || !G.input) return; if (!ONLINE() && (x.parado() || document.hidden)) G.deadline += 200; if (Date.now() >= G.deadline) return go(sozinho(t, 0)); G.clock = setTimeout(rel, 200); }; G.clock = setTimeout(rel, 200);
    const sobe = l.raise ? btn(`${grito(t, t.esc.indexOf(l.raise))} (${l.raise})`, () => go({ type: 'raise' }), t.phase === 'ask' ? '' : 'sim') : null, a = [];
    if (t.phase === 'bid' && t.testa) { const ok = t.bids(); palpita(ok, go, ...[['Faço uma', 1], ['Não faço nenhuma', 0]].map(([n, c]) => { const b = btn(n, () => go({ type: 'bid', c }), 'sim'); b.disabled = !ok.includes(c); return b; })); }
    else if (t.phase === 'bid') { const ok = t.bids(); let n = 0; const tp = Array.from({ length: t.k }, (_, k) => { const b = btn('', () => { n = n === k + 1 ? k : k + 1; snd.fx('caps'); sh(); }, 'tampa'); b.setAttribute('aria-label', pl(k + 1, 'tampinha')); return b; }), vai = btn('', () => go({ type: 'bid', c: n }), 'sim vai'), sh = () => { tp.forEach((b, k) => b.setAttribute('aria-pressed', k < n)); vai.disabled = !ok.includes(n); vai.textContent = vai.disabled ? `${n} não pode` : n ? `Faço ${n}` : 'Não faço nenhuma'; }; sh(); const f = line('caps', ''); f.append(...tp); palpita(ok, go, f, vai); }
    else if (t.phase === 'ask') { a.push(btn('Correr', () => go({ type: 'no' }), 'no'), btn(`Aceitar (${t.esc[t.ask]})`, () => go({ type: 'yes' }), 'sim')); if (sobe) a.push(sobe); }
    else if (t.phase === 'onze') { a.push(btn(`Correr (eles ganham ${t.esc[0]})`, () => go({ type: 'no' }), 'no'), btn(`Jogar valendo ${t.esc[1]}`, () => go({ type: 'yes' }), 'sim')); }
    else {
      a.push(line('dica', 'Toque numa carta')); if (sobe) a.push(sobe); if (!tr() && t.p[0].sp) { const c = t.p[0].sp; a.push(btn(`★ ${ESP[c].n}`, () => escolhe(c, a, go), 'sim espB')); }
      if (l.hide) { const b = btn('Jogar virada', () => { G.virada = !G.virada; b.classList.toggle('on', G.virada); b.setAttribute('aria-pressed', G.virada); b.textContent = G.virada ? 'Virada: escolha' : 'Jogar virada'; }); b.setAttribute('aria-pressed', false); a.push(b); }
    }
    draw(); $('acoes').replaceChildren(...a); ui();
  }
  // o palpite aparece grande, logo acima das suas cartas
  function palpita(ok, go, ...itens) {
    const t = T(), e = palco('palpite' + (t.testa ? ' testa' : ''), ''), fora = Array.from({ length: t.k + 1 }, (_, n) => n).find(n => !ok.includes(n)), l = line('botoes', '');
    e.append(line('tit', t.testa ? 'Você faz esta?' : 'Quantas você faz?'), line('sub', (t.testa ? 'Você vê a carta dos outros, mas não a sua. ' : '') + (t.sum ? `A mesa já pediu ${t.sum} de ${t.k}. ` : '') + (fora == null ? '' : `Você fala por último: ${fora ? `não pode pedir ${fora}` : 'não pode passar'}.`)));
    if (t.testa) { l.append(...itens); e.append(l); } else e.append(...itens);
  }
  // explica a especial e pergunta em quem, ou para que lado
  function escolhe(c, a, go) {
    const t = T(), e = ESP[c], b = document.createElement('div'), l = line('linha', ''), usa = (n, v) => { const k = btn(n, () => go({ type: 'sp', c, a: v }), 'sim'); k.disabled = !t.pode(0, c, v); return k; }; b.className = 'espP'; b.append(line('', e.d), l);
    l.append(btn('Voltar', () => { $('acoes').replaceChildren(...a); ui(); }), ...(e.alvo ? t.p.map((p, i) => i && !p.fold ? usa(nameOf(i), i) : null).filter(Boolean) : e.muda ? [usa(t.p[0].bid ? `Mudar para ${t.p[0].bid - 1}` : 'Menos uma', -1), usa(`Mudar para ${t.p[0].bid + 1}`, 1)] : [usa('Usar agora', 0)])); $('acoes').replaceChildren(b); ui();
  }
  // acabou o tempo: joga a carta mais fraca, corre do truco, pede o palpite mais baixo possível
  const sozinho = (t, i) => t.phase === 'bid' ? { type: 'bid', c: t.bids()[0] } : t.phase === 'play' ? { type: 'play', c: t.p[i].cards.reduce((a, b) => t.pw(b) < t.pw(a) ? b : a) } : { type: 'no' };
  async function mine() { const r = apply(await guard(new Promise(openInput))); ui(); await pausa(r); }
  const vale = (t, i, a) => t.phase === 'play' ? (a.type === 'sp' ? !tr() && t.pode(i, a.c, a.a) : a.type === 'play' ? t.p[i].cards.includes(a.c) : a.type === 'raise' && tr() && !!t.legal(i).raise) : t.phase === 'bid' ? a.type === 'bid' && t.bids().includes(a.c) : t.phase === 'ask' ? ['yes', 'no'].includes(a.type) || (a.type === 'raise' && !!t.legal(i).raise) : ['yes', 'no'].includes(a.type);
  async function human(i) {
    const G = x.G(), t = G.t, until = Date.now() + G.turn * 1000 + 2500, w = G.who[i]; let away = w.saiu ? 7000 : 0;
    for (;;) {
      await guard(new Promise(r => setTimeout(r, 120))); const p = x.pres(i);
      if (!p) { if ((away += 120) > 9000) { w.saiu = 1; say(`${nameOf(i)} caiu. O computador assume até voltar.`, 2600); return bot(i); } continue; } away = w.saiu = 0;
      const a = p.act; if (a && a.k === G.log.k && a.n === G.n) { const d = { type: a.t, c: a.c, h: !!a.h }; if (a.t === 'sp') d.a = a.a | 0; if (t.testa && a.t === 'play') d.c = t.p[i].cards[0]; if (vale(t, i, d)) { if (d.type === 'sp' && d.c === 2) { const m = t.p[d.a].cards; d.z = m[Math.random() * m.length | 0] ?? -1; d.s = d.z < 0 ? 0 : await guard(x.seal(G.who[i].pub, [d.z])); } return pausa(apply(d)); } }
      if (Date.now() > until) return pausa(apply(sozinho(t, i)));
    }
  }

  // ---------- fim da mão ----------
  async function end() {
    const G = x.G(), t = G.t; G.deadline = 0; sc().lookAt(-1); const n = t.p.length, antes = t.p.map(p => p.stack), r = t.finish();
    G.tells.forEach(({ i, bluff }) => { const k = G.notes[t.p[i].id] ??= { v: 0, b: 0, s: 0 }; k.v++; if (t.tricks.length > 1) { k.s++; if (bluff) k.b++; } });
    let ganhei, s;
    if (tr()) { if (r.win >= 0) t.p.forEach((_, i) => { if (i % 2 === r.win) G.est[i].g++; }); ganhei = r.win === 0; s = r.win < 0 ? 'Tudo empatado, ninguém pontua' : `${G.espia ? `${n === 2 ? '' : 'A dupla de '}${nameOf(r.win)} levou` : ganhei ? (n === 2 ? 'Você levou' : 'Nossa dupla levou') : n === 2 ? `${nameOf(1)} levou` : 'Eles levaram'} ${pl(r.pts, 'ponto')}`; if (r.win >= 0) for (let i = 1; i < n; i++) if (i % 2 === r.win) { sc().act(i - 1, 'festa', 1.7); if (!G.who[i] && (i === 1 || i === 2)) talk(i, pick(BY[t.p[i].id].win), 2800); } else sc().act(i - 1, 'triste', 1.7); }
    else { for (const i in r.lost) { G.est[i].g += r.lost[i]; if (!r.erro[i]) G.est[i].x++; } const err = Object.entries(r.lost).filter(e => e[1]).map(e => +e[0]); ganhei = r.erro[0] === 0; const beb = err.filter(i => antes[i] > t.p[i].stack); s = !err.length ? (Object.values(r.erro).some(Boolean) ? 'Ninguém bebe desta vez!' : 'Todo mundo acertou o palpite!') : beb.length ? beb.map(i => `${quem(i)} bebe ${antes[i] - t.p[i].stack}`).join(', ') : 'Escaparam por pouco: ninguém bebe'; r.fx.forEach(([c, i, a]) => talk(i, c === 6 ? 'O café me salvou!' : c === 1 ? `Essa dose é sua, ${nameOf(a)}!` : 'Batizaram minha vaza!', 3000)); Object.keys(r.lost).map(Number).forEach(i => i && sc().act(i - 1, r.lost[i] ? 'triste' : 'festa', 1.6)); }
    say(s); snd.fx(ganhei ? 'win' : 'caps'); G.live = false; t.p[0].cards = []; draw(); $('mao').textContent = G.espia || tr() || !G.in[0] || r.lost[0] == null ? '' : (r.erro[0] ? `Você errou por ${r.erro[0]}.` : 'Você acertou em cheio.') + (antes[0] > t.p[0].stack ? (r.erro[0] ? ' Vira!' : ' Mas sobrou dose para você. Vira!') : ''); x.keep();
    if (!tr()) { const l = antes.map((v, i) => [i, v - t.p[i].stack]).filter(e => e[1] > 0); if (l.length) { // primeiro você; depois cada um com a câmera em cima, ou todos juntos se for muita gente
        await wait(600); const dur = q => D(q > 2 ? 1100 : q > 1 ? 1500 : 2200), vira = async ([i, q]) => { const ms = dur(q); for (let k = 0; k < q; k++) setTimeout(() => x.G() === G && snd.fx('gole'), ms * (k + .5)); await sc().bebe(i - 1, q, ms); };
        const eu = l.filter(e => !e[0]), eles = l.filter(e => e[0]); if (eu.length) await guard(vira(eu[0]));
        if (eles.length < 3) for (const e of eles) { sc().perfil(e[0] - 1, dur(e[1]) * e[1] + 100); await guard(vira(e)); } else await guard(Promise.all(eles.map(vira)));
      } }
    if (ONLINE()) { $('acoes').replaceChildren(line('dica', tr() ? 'A próxima mão já vem' : 'A próxima rodada já vem')); ui(); if (G.role === 'host') await wait(3400); return; }
    if (!tr() && !t.p[0].stack && !G.in[0]) return wait(1500); // assistindo: a próxima rodada vem sozinha
    await guard(new Promise(res => { $('acoes').replaceChildren(btn(acabou(t) ? 'Continuar' : tr() ? 'Próxima mão' : 'Próxima rodada', res, 'sim')); ui(); })); $('acoes').replaceChildren(); say('');
  }
  const acabou = t => tr() ? t.p.some(p => p.stack >= t.fim) : t.p.filter(p => p.stack > 0).length < 2;
  // capotou contra o computador: vira espectador, e a mesa segue sem ele
  const assiste = () => { $('acoes').replaceChildren(btn('Revanche', () => x.revanche(), 'sim'), btn('Sair da mesa', () => x.menu(), 'sair')); ui(); };
  async function loop() {
    if (!tr() && !x.G().in[0]) assiste();
    for (;;) {
      const G = x.G(), t = G.t; if (!acabou(t)) { x.keep(); await hand(); }
      if (!tr()) for (let i = 0; i < t.p.length; i++) if (G.in[i] && !t.p[i].stack) { await x.leaveSeat(i); if (!i) { x.rec.d++; x.save('rec', x.rec); if (!acabou(t)) { x.keep(); assiste(); } } }
      if (!acabou(t)) continue;
      const t0 = t.p[0].stack, win = tr() ? t0 >= t.fim : t0 > 0, w = t.p.reduce((a, p, i) => p.stack > t.p[a].stack ? i : a, 0), r = x.resumo(w); if (tr() || win) x.rec[win ? 'v' : 'd']++; x.save('rec', x.rec); x.save('game', null);
      $('acoes').replaceChildren(); await x.festa(r, 3400);
      if (await x.ask(r.tit, r.sub, 'Revanche', 'Voltar ao menu', r.l)) x.revanche(); else x.menu(); return;
    }
  }
  // ---------- quem acompanha a mesa online ----------
  async function newHand(h, st) {
    const G = x.G(), t = G.t; G.fim = null; G.pubH = h.pub; x.fresh(); t.hum = t.p.map((_, i) => !!h.w[x.back(i)]); t.start(x.loc(h.d | 0), { vira: h.v == null ? null : h.v % 52 }, Math.min(5, h.n | 0));
    let c = (await guard(x.open(h.pub, h.cs[G.rot])) || []); const e = c.find(k => k > 100 && ESP[k - 100]); t.p[0].sp = t.esp && e ? e - 100 : 0; G.testa = null; if (t.testa) { G.testa = t.p.map(() => null); c.forEach(k => { if (k >= 1000) G.testa[x.loc((k - 1000) / 100 | 0)] = (k - 1000) % 100 % 52; }); c = t.p[0].fold ? [] : [-1]; } else { G.vistas = null; if (t.p[0].fold) { G.vistas = t.p.map(() => []); c.forEach(k => { if (k >= 1000) G.vistas[x.loc((k - 1000) / 100 | 0)]?.push((k - 1000) % 100 % 52); }); } c = t.p[0].fold ? [] : c.filter(k => k < 52); } t.p[0].cards = c; await begin(c); if (JOGO.includes(t.phase)) x.onTurn();
  }
  async function play(e) {
    const G = x.G(), t = G.t;
    if (e[0] === 'v') { const i = x.loc(e[1] | 0); if (!i) x.shut(); if (!JOGO.includes(t.phase) || t.turn !== i) return; const d = { type: String(e[2]), c: e[3] | 0, h: !!e[4] }; if (d.type === 'sp') { if (!ESP[d.c]) return; d.a = ESP[d.c].alvo ? x.loc(e[5] | 0) : Math.sign(e[5] | 0); d.z = d.c === 3 ? Math.abs(e[6] | 0) % 52 : -1; if (d.c === 2 && soEu(i) && e[7]) d.z = ((await guard(x.open(G.pubH, e[7]))) || [-1])[0]; } const r = apply(d); ui(); await pausa(r); if (JOGO.includes(t.phase)) x.onTurn(); }
    else if (e[0] === 'f') { if (t.phase === 'trick') { await fecha(); if (JOGO.includes(t.phase)) x.onTurn(); } }
    else if (e[0] === 'e') { x.shut(); G.tells = e[1].map(([j, b]) => ({ i: x.loc(j), bluff: !!b })); if (t.phase === 'end') await end(); }
  }
  function askMe() { const G = x.G(); G.asked = G.n; const n = G.n; if (T().testa && T().phase === 'play' && !T().p[0].sp) return; openInput(a => { x.room().presence({ act: { k: G.key, n, t: a.type, c: a.c ?? -1, h: a.h ? 1 : 0, a: a.type === 'sp' && ESP[a.c].alvo ? x.back(a.a) : a.a ?? 0 } }).catch(() => {}); $('acoes').replaceChildren(line('dica', 'Jogada enviada')); }); }

  // ---------- regras ----------
  const cd = s => s.split(' ').map(k => VAL.indexOf(k.slice(0, -1)) * 4 + 'cdhs'.indexOf(k.slice(-1))), mini = s => `<div class="mini">${cd(s).map(c => x.cardEl(c)).join('')}</div>`;
  function forca() {
    const G = x.G(), v = G.t.vira, fixa = G.mode === 'mineiro', r = v == null ? null : VAL[manilha(v)], li = (a, b) => `<li><span>${a}</span>${b}</li>`;
    x.dialog('<h2>Quem ganha de quem</h2><p>Da mais fraca para a mais forte. Fora as manilhas, o naipe não conta: cartas iguais empatam.</p><ol class="rank">' + li('As comuns', '<b>4, 5, 6, 7, Q, J, K, A, 2, 3</b>') + (fixa ? li('Sete de ouros', mini('7d')) + li('Espadilha', mini('As')) + li('Sete de copas', mini('7h')) + li('Zap, a mais forte', mini('4c')) : (r ? li('Manilhas desta mão', mini(['d', 's', 'h', 'c'].map(s => r + s).join(' '))) : '') + li('Como sai a manilha', '<small>O jogo sorteia uma a cada distribuição</small>')) + '</ol>');
  }
  function ajuda(g) {
    const m = MODES[g], e = m.esc, t = T(), FIM = t.fim, base = '<p>O baralho não tem 8, 9 nem 10. A força das cartas, da menor para a maior, é 4, 5, 6, 7, Q, J, K, A, 2, 3. ', man = g === 'mineiro' ? 'Acima de todas ficam as quatro manilhas fixas: 4 de paus, 7 de copas, ás de espadas e 7 de ouros.</p>' : 'A cada distribuição o jogo sorteia uma manilha, que ganha de todas. Entre as manilhas, da menor para a maior: ouros, espadas, copas e paus.</p>';
    x.dialog(`<h2>${m.n}</h2>` + (m.truco ? `<p>Cada pessoa recebe três cartas. Quem ganhar duas das três rodadas leva a mão, que vale ${pl(e[0], 'ponto')}. Vence quem chegar primeiro a ${FIM}.</p>${base}${man}<p>Na sua vez, você pode pedir <b>truco</b> e subir o valor para ${e[1]}. O outro lado corre, aceita ou aumenta para ${e[2]}, ${e[3]} e ${e[4]}. Quem corre entrega o valor que já estava valendo.</p><p>Se a primeira rodada empatar, quem ganhar a segunda leva. Se empatar depois, vale quem ganhou a primeira.</p>${t.cob ? '<p>Da segunda rodada em diante dá para jogar uma carta <b>virada</b>, que não ganha de ninguém.</p>' : ''}<p>Com ${FIM - e[0]} pontos, a dupla olha as cartas e decide se joga valendo ${e[1]} ou se corre. Com os dois lados em ${FIM - e[0]}, é mão de ferro: todo mundo joga sem ver as cartas.</p>`
      : `<p>Antes de jogar, cada pessoa diz quantas vazas vai fazer. A cada vaza, todos jogam uma carta e a mais forte leva.</p><p>O palpite é marcado com tampinhas. Errou, para mais ou para menos? Bebe uma dose por vaza de diferença. Cada pessoa tem ${t.max} doses na mesa: quem beber todas <b>capota</b>, e a última pessoa sentada vence.</p><p>As rodadas começam com 3 cartas, descem até 1, sobem até 5 e voltam. Na rodada de 1, a carta vai na <b>testa</b>: você vê a dos outros, mas não a sua, e diz se faz uma ou nenhuma. Quem fala por último não pode fechar a conta: a soma dos palpites nunca é igual ao número de cartas.</p>${base}${man}<p>Se as cartas mais fortes empatarem, a vaza <b>melou</b> e ninguém leva.</p>` + (t.esp ? `<h2>Cartas especiais</h2><p>Cada pessoa recebe uma por rodada, em segredo. Use na sua vez, antes de jogar a carta. A estrela mostra quem ainda não usou.</p><ol class="rank">${ESP.slice(1).map(e => `<li><span>${e.n}</span><small>${e.d}</small></li>`).join('')}</ol>` : '')));
  }
  return { draw: desenha, hand, loop, capota, pinga, newHand, play, askMe, forca, ajuda, toca: k => x.G().jogar?.(k) };
}
