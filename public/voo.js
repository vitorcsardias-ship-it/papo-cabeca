// quem só assiste pode voar: arrasta para olhar, alavanca ou WASD para andar, e um botão que leva até a mão de cada pessoa
export function voo({ $, sc, pode, ui, vivos, mao, fala, preso }) {
  let on = false, j = -1; const tecla = new Set(), man = [0, 0], alt = [0], dedos = new Map(), tela = $('cena'), dedao = matchMedia('(pointer:coarse)');
  const T = { w: [2, 1], arrowup: [2, 1], s: [2, -1], arrowdown: [2, -1], a: [0, -1], arrowleft: [0, -1], d: [0, 1], arrowright: [0, 1], e: [1, 1], ' ': [1, 1], q: [1, -1], shift: [1, -1] };
  const anda = () => { if (!on) return; const m = [man[0], alt[0], man[1]]; tecla.forEach(k => { m[T[k][0]] += T[k][1]; }); sc().S.voo.mv = m.map(v => Math.max(-1, Math.min(1, v))); };
  const alvo = () => { const l = vivos(); return l.length ? l.find(v => v.i > j) || l[0] : null; };
  let visto = ''; const cartas = () => { const p = vivos().find(v => v.i === j), l = p && sc().S.voo?.foco ? mao(j) : [], k = l.join('') + p?.n; if (k === visto) return; visto = k; $('vMao').hidden = !l.length; const b = document.createElement('b'); b.textContent = 'Mão de ' + (p?.n || ''); const d = document.createElement('div'); d.className = 'mini'; d.innerHTML = l.join(''); $('vMao').replaceChildren(b, d); };
  const rotulo = () => { cartas(); const a = alvo(); $('vVer').hidden = !a; if (a) $('vVer').textContent = 'Ver a mão de ' + a.n; };
  function liga(q) {
    if (q === on || (q && !pode())) return; on = q; j = -1; tecla.clear(); man.fill(0); alt[0] = 0; dedos.clear(); $('voo').hidden = !q; document.body.classList.toggle('voando', q); sc().voar(q); ui(); rotulo();
    if (q) fala(dedao.matches ? 'Arraste a tela para olhar e use a alavanca para voar' : 'Arraste para olhar. Voe com W A S D, suba com E e desça com Q', 4200);
  }
  $('bVoar').onclick = () => liga(true); $('vSai').onclick = () => liga(false); $('vVer').onclick = () => { const a = alvo(); if (!a) return; j = a.i; sc().atras(a.i - 1); rotulo(); };
  // olhar em volta; com dois dedos, abrir e fechar anda para a frente e para trás
  tela.addEventListener('pointerdown', e => { if (!on) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); try { tela.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ } });
  tela.addEventListener('pointermove', e => {
    const a = dedos.get(e.pointerId); if (!on || !a) return; const b = [e.clientX, e.clientY];
    if (dedos.size === 1) sc().olha((b[0] - a[0]) * .0052, (b[1] - a[1]) * .0045);
    else { const o = [...dedos].find(([k]) => k !== e.pointerId)[1], d = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1]); sc().avanca((d(b, o) - d(a, o)) * .012); }
    dedos.set(e.pointerId, b);
  });
  for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, e => dedos.delete(e.pointerId));
  tela.addEventListener('wheel', e => { if (on) { e.preventDefault(); sc().avanca(-Math.max(-120, Math.min(120, e.deltaY)) * .005); } }, { passive: false });
  // alavanca
  const m = $('manche'), pino = m.firstElementChild, solta = () => { man.fill(0); pino.style.translate = ''; anda(); };
  const puxa = e => { const r = m.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } man[0] = x; man[1] = -y; pino.style.translate = `${x * R * .55}px ${y * R * .55}px`; anda(); };
  m.addEventListener('pointerdown', e => { try { m.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ } puxa(e); }); m.addEventListener('pointermove', e => { if (e.buttons) puxa(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(n, solta);
  for (const [id, v] of [['vSobe', 1], ['vDesce', -1]]) { const b = $(id); b.addEventListener('pointerdown', () => { alt[0] = v; anda(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { alt[0] = 0; anda(); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
  addEventListener('keydown', e => { if (!on || preso() || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'escape') return liga(false); if (!T[k]) return; if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); tecla.add(k); anda(); });
  addEventListener('keyup', e => { if (tecla.delete(e.key.toLowerCase())) anda(); }); addEventListener('blur', () => { tecla.clear(); anda(); });
  return { sai: () => liga(false), confere() { const p = pode(), b = $('bVoar'); if (on && !p) liga(false); if (b.hidden === p) { b.hidden = !p; ui(); } if (on) rotulo(); } };
}
