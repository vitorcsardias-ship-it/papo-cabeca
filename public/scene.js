import * as T from './lib/three.js';
import { VAL, SUIT } from './poker.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .75, ...o });
const mats = {}; const M = c => typeof c === 'string' ? (mats[c] ??= mat(c)) : c;
const add = (g, geo, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const box = (g, w, h, d, c, x, y, z, r = .06) => add(g, new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y, z);
const cyl = (g, a, b, h, c, x, y, z, s = 20) => add(g, new T.CylinderGeometry(a, b, h, s), c, x, y, z);
const ball = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(g, new T.SphereGeometry(r, 20, 14), c, x, y, z); m.scale.set(sx, sy, sz); return m; };
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const HAND = 'Shrikhand, Georgia, serif', BODY = '"Baloo 2", system-ui, sans-serif';

// ---------- cartas ----------
const faces = {};
const face = c => faces[c] ??= mat('#fff', { roughness: .5, map: tex(200, 284, (g, w, h) => {
  g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); const s = c & 3; g.fillStyle = s === 1 || s === 2 ? '#d3261c' : '#17202b'; g.textAlign = 'center';
  const r = VAL[c >> 2]; g.font = `800 ${r === '10' ? 104 : 124}px ${BODY}`; g.fillText(r, r === '10' ? 66 : 54, 108); g.font = '64px Georgia, serif'; g.fillText(SUIT[s], 52, 172);
  g.font = '150px Georgia, serif'; g.fillText(SUIT[s], 130, 262);
}) });
let back;
const edge = mat('#efe8d2'), cardGeo = new T.BoxGeometry(.62, .014, .88);
function card(c) {
  back ??= mat('#fff', { map: tex(200, 284, (g, w, h) => { g.fillStyle = '#fff4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62d22'; g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = '#ffc928'; for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(28 + x * 29, 30 + y * 28, y + x & 1 ? 4 : 9, 0, 7); g.fill(); } }) });
  const m = new T.Mesh(cardGeo, [edge, edge, c == null ? back : face(c), back, edge, edge]); m.castShadow = m.receiveShadow = true; return m;
}

// ---------- animação ----------
const tweens = new Set();
export function tween(ms, fn) {
  if (calm) ms = Math.min(ms, 60);
  return new Promise(r => { const w = { t: 0, ms, fn, r }; tweens.add(w); setTimeout(() => { if (tweens.delete(w)) { fn(1); r(); } }, ms + 600); }); // o relógio garante o fim mesmo com a aba escondida
}
const ease = k => 1 - (1 - k) ** 3;
function move(o, to, ms, arc = .5, rot) {
  const a = o.position.clone(), q = o.rotation.clone();
  return tween(ms, k => { const e = ease(k); o.position.lerpVectors(a, to, e); o.position.y += Math.sin(Math.PI * k) * arc; if (rot) o.rotation.set(...['x', 'y', 'z'].map((n, i) => q[n] + (rot[i] - q[n]) * e)); });
}

// ---------- personagens cabeçudos ----------
const capGeo = (() => { const s = new T.Shape(), n = 42; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = i & 1 ? .098 : .113; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } const g = new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .014, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g; })();
export function person(p) {
  const g = new T.Group(), head = new T.Group(), arms = [], k = p.skin, h = p.hair;
  const torso = box(g, 1.02, 1.25, .62, p.shirt, 0, -.18, 0, .26);
  cyl(g, .17, .2, .3, k, 0, .48, 0);
  head.position.set(0, .62, .04); g.add(head);
  box(head, 1.16, 1.12, 1.02, k, 0, .5, 0, .42);
  ball(head, .13, k, -.6, .46, 0, .6, 1, .8); ball(head, .13, k, .6, .46, 0, .6, 1, .8);
  ball(head, .1, new T.Color(k).offsetHSL(0, .05, -.05).getStyle(), 0, .4, .54, 1, .85, .9);
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .23, .56, .49); head.add(e); ball(e, .115, '#fffdf6', 0, 0, 0, .9, 1.15, .4); ball(e, .062, '#1b1512', 0, -.005, .035, 1, 1.15, .5); ball(e, .018, '#ffffff', .02, .035, .07); return e; });
  const brows = [-1, 1].map(s => box(head, .25, .055, .06, h === '#ead9a0' ? '#6b4a2a' : h, s * .23, .76, .52, .025));
  const mouth = box(head, .3, .05, .05, '#7a221d', 0, .2, .5, .024);
  if (p.style === 'bone') { const c = ball(head, .62, '#f3c22b', 0, .72, -.03, 1, .72, .9); c.geometry = new T.SphereGeometry(.62, 24, 12, 0, 7, 0, 1.6); box(head, .8, .06, .5, '#1d5fa8', 0, .75, .62, .03); box(head, .5, .1, .08, h, 0, .3, .53, .045); box(head, 1.14, .3, .5, h, 0, .55, -.28, .12); }
  if (p.style === 'cachos') { let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = r() * 6.3, y = r(); const x = Math.cos(a) * .66, z = Math.sin(a) * .55 - .12; if (z > .22 && y < .75) continue; ball(head, .2 + r() * .06, h, x * (1.05 - y * .25), .15 + y * .95, z); } for (const q of [-1, 1]) { const t = add(head, new T.TorusGeometry(.17, .026, 8, 24), '#ffc928', q * .23, .55, .57); t.scale.y = .95; } box(head, .12, .03, .03, '#ffc928', 0, .57, .58, .01); }
  if (p.style === 'topete') { box(head, 1.14, .34, .95, h, 0, .97, -.05, .15); for (let i = 0; i < 5; i++) { const t = box(head, .26, .42, .5, h, -.42 + i * .21, 1.16, .26, .12); t.rotation.x = -.45; t.rotation.z = -.12; } const n = add(g, new T.TorusGeometry(.24, .025, 8, 26), '#ffc928', 0, .36, .2); n.rotation.x = 1.15; }
  if (p.style === 'barba') { box(head, 1.18, .36, .98, h, 0, .96, -.05, .17); box(head, 1.1, .4, .5, h, 0, .06, .32, .19); mouth.position.z = .59; mouth.position.y = .17; box(head, .42, .09, .08, h, 0, .28, .55, .04); [[-.3, .1], [.2, -.15], [.34, .22], [-.12, -.4], [-.36, -.35]].forEach(([x, y], i) => ball(g, .1, i & 1 ? '#ffc928' : '#fff4d6', x, y, .29, 1, 1, .25)); }
  if (p.style === 'franja') { box(head, 1.26, .4, 1.1, h, 0, .95, -.02, .19); box(head, 1.1, .2, .1, h, 0, .86, .52, .05); for (const q of [-1, 1]) box(head, .2, .9, .72, h, q * .6, .48, -.06, .09); box(head, 1.2, 1, .3, h, 0, .5, -.45, .12); }
  if (p.style === 'coque') { box(head, 1.2, .36, 1.04, h, 0, .97, -.05, .17); box(head, 1.16, .7, .3, h, 0, .6, -.42, .14); ball(head, .34, h, 0, 1.36, -.12); ball(head, .2, h, .1, 1.6, -.12); for (const q of [-1, 1]) add(head, new T.TorusGeometry(.13, .024, 8, 22), '#ffc928', q * .66, .2, .05); mouth.material = M('#d11f4f'); }
  if (p.style === 'nevou') { box(head, 1.18, .24, 1.02, h, 0, 1, -.04, .11); for (const q of [-1, 1]) { const l = box(head, .4, .2, .06, '#1b1f2b', q * .24, 1.06, .5, .07); l.rotation.x = -.3; } box(head, 1.2, .06, .5, '#d8352a', 0, 1.06, .25, .02); }
  if (p.id === 'joao') for (const x of [-.3, 0, .3]) box(g, .1, 1, .02, '#f7f2dd', x, -.12, .315, .01);
  if (p.id === 'matheus') ball(g, .17, '#ffc928', 0, -.05, .3, 1, 1, .2);
  if (p.id === 'raissa') box(g, .9, .1, .03, '#ffc928', 0, -.05, .31, .01);
  for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * .53, .2, .08); box(a, .27, .5, .28, p.shirt, 0, -.16, 0, .12); box(a, .2, .55, .2, k, 0, -.5, 0, .09); ball(a, .15, k, 0, -.82, 0); a.rotation.set(-1.22, 0, s * -.32); g.add(a); arms.push(a); }
  g.userData = { p, head, arms, eyes, brows, mouth, torso, t: Math.random() * 9, blink: 2, act: null, mood: 0, talk: 0, fold: 0, look: 0 };
  return g;
}
function pose(g, dt) {
  const u = g.userData, { head, arms, brows, mouth, eyes } = u; u.t += dt;
  const t = calm ? 0 : u.t; let hx = Math.sin(t * 1.1) * .025, hy = u.look + Math.sin(t * .47) * .1, hz = Math.sin(t * .8) * .03;
  let R = [-1.22, 0, -.32], L = [-1.22, 0, .32], mw = 1, mh = 1;
  if (u.act) {
    const a = u.act; a.k += dt / a.d; const k = Math.min(1, a.k), w = Math.min(1, Math.sin(Math.PI * k) * 2.2), s = Math.sin(u.t * 22);
    const to = (x, y, z) => { R = [-1.22 + (x + 1.22) * w, y * w, -.32 + (z + .32) * w]; };
    switch (a.n) {
      case 'tv': hy += (a.tv - hy) * w; hx -= .22 * w; break;
      case 'oculos': to(-2.55, 0, -.62); hx += .1 * w; break;
      case 'batuca': R[0] += Math.max(0, s) * -.35 * w; L[0] += Math.max(0, -s) * -.35 * w; hz += s * .05 * w; break;
      case 'amendoim': to(-2.35 + Math.sin(k * 25) * .3, 0, -.6); mh = 1 + 2 * w * Math.abs(s); break;
      case 'tampinha': R[2] += Math.cos(u.t * 13) * .16 * w; R[0] += Math.sin(u.t * 13) * .12 * w; hx += .3 * w; break;
      case 'assobia': hx -= .42 * w; mw = 1 - .65 * w; mh = 1 + 1.6 * w; hz += Math.sin(u.t * 6) * .09 * w; break;
      case 'coca': to(-3.05 + s * .08, 0, -.12); hz += .16 * w; break;
      case 'mesa': R[0] += .55 * w; hx += .22 * w; hy += .3 * Math.sin(u.t * 9) * w; break;
      case 'aposta': R[0] += -.3 * w; break;
      case 'festa': R = [-1.22 - 1.7 * w, 0, -.32 + .6 * w]; L = [-1.22 - 1.7 * w, 0, .32 - .6 * w]; g.position.y = u.y + Math.abs(Math.sin(u.t * 9)) * .13 * w; mh = 1 + 3 * w; break;
      case 'triste': hx += .5 * w; break;
    }
    if (a.k >= 1) { u.act = null; g.position.y = u.y || 0; }
  }
  if (u.talk > 0) { u.talk -= dt; mh = 1 + 2.4 * Math.abs(Math.sin(u.t * 15)); }
  hx += u.fold * .1;
  head.rotation.set(hx, hy, hz); arms[1].rotation.set(...R); arms[0].rotation.set(...L); mouth.scale.set(mw, mh, 1);
  g.rotation.x = -.13 * u.fold;
  u.blink -= dt; const b = u.blink < .12 ? .1 : 1; if (u.blink < 0) u.blink = 2 + Math.random() * 3;
  for (const e of eyes) e.scale.y = b * (u.fold ? .65 : 1);
  brows[0].rotation.z = -u.mood * .3; brows[1].rotation.z = u.mood * .3; brows.forEach(x => x.position.y = .76 + (u.mood < 0 ? .06 : 0));
}

// ---------- boteco ----------
function bar(sc) {
  const g = new T.Group(); sc.add(g); const F = -2.3, Z = -6.4;
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; g.add(p); return p; };
  plane(26, 20, mat('#fff', { roughness: .55, map: tex(256, 256, (c, w) => { c.fillStyle = '#a8372a'; c.fillRect(0, 0, w, w); c.fillStyle = '#e9d5a6'; c.fillRect(0, 0, w / 2, w / 2); c.fillRect(w / 2, w / 2, w / 2, w / 2); c.strokeStyle = '#7d261d'; c.lineWidth = 3; c.strokeRect(0, 0, w / 2, w / 2); c.strokeRect(w / 2, w / 2, w / 2, w / 2); }, [13, 10]) }), 0, F, 0, 0, -Math.PI / 2);
  const tile = rep => mat('#fff', { roughness: .35, map: tex(256, 256, (c, w) => { c.fillStyle = '#f2f4e8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#1f5fa6'; c.fillStyle = '#1f5fa6'; c.lineWidth = 12; for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { c.beginPath(); c.arc(x, y, 74, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); } c.beginPath(); c.moveTo(w / 2, 84); c.lineTo(172, w / 2); c.lineTo(w / 2, 172); c.lineTo(84, w / 2); c.fill(); c.lineWidth = 3; c.strokeStyle = '#c3cbb9'; c.strokeRect(0, 0, w, w); }, rep) });
  const wall = mat('#167a63');
  plane(26, 3.4, tile([26 / .85, 4]), 0, F + 1.7, Z); plane(26, 7, wall, 0, F + 6.9, Z); box(g, 26, .16, .14, '#ffc928', 0, F + 3.45, Z + .05, .03);
  for (const s of [-1, 1]) { plane(18, 3.4, tile([18 / .85, 4]), s * 9.5, F + 1.7, 1, -s * Math.PI / 2); plane(18, 7, wall, s * 9.5, F + 6.9, 1, -s * Math.PI / 2); }
  // placa do bar
  const sign = plane(5.6, 1.75, new T.MeshBasicMaterial({ map: tex(1120, 350, (c, w, h) => { c.fillStyle = '#ffc928'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c62d22'; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40); c.textAlign = 'center'; c.font = '148px ' + HAND; c.fillStyle = '#12406f'; c.fillText('Papo Cabeça', w / 2 + 7, 203); c.fillStyle = '#c62d22'; c.fillText('Papo Cabeça', w / 2, 196); c.fillStyle = '#12406f'; c.font = '700 50px ' + BODY; c.fillText('bar, petisco e carteado', w / 2, 282); }) }), 0, F + 5.05, Z + .16);
  box(g, 5.75, 1.9, .16, '#5a2c18', 0, F + 5.05, Z + .05, .05);
  // cardápio e aviso
  const board = (w, h, lines, x, y, bg, fg, fs) => { box(g, w + .14, h + .14, .1, '#5a2c18', x, y, Z + .08, .03); plane(w, h, new T.MeshBasicMaterial({ map: tex(w * 200, h * 200, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; lines.forEach((l, i) => { c.font = (i ? '600 ' + fs * .8 + 'px ' + BODY : fs + 'px ' + HAND); c.fillText(l, W / 2, H * (i + .85) / (lines.length + .3)); }); }) }), x, y, Z + .15); };
  board(2.3, 1.7, ['Cardápio', 'Pastel de vento  7', 'Torresmo  18', 'Caldinho  12', 'Água da casa  0'], -4.6, F + 5, '#16241f', '#fff4d6', 54);
  // TV com futebol
  box(g, 2.5, 1.5, .22, '#15171c', 4.8, F + 5, Z + .2, .06);
  const tv = plane(2.3, 1.3, new T.MeshBasicMaterial({ map: tex(460, 260, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i & 1 ? '#3aa655' : '#46b862'; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } c.strokeStyle = '#e9ffe9'; c.lineWidth = 4; c.strokeRect(24, 30, w - 48, h - 52); c.beginPath(); c.arc(w / 2, h / 2, 44, 0, 7); c.moveTo(w / 2, 30); c.lineTo(w / 2, h - 22); c.stroke(); for (let i = 0; i < 12; i++) { c.fillStyle = i & 1 ? '#ffd93b' : '#d8352a'; c.beginPath(); c.arc(50 + (i * 97) % 370, 50 + (i * 61) % 170, 9, 0, 7); c.fill(); } c.fillStyle = '#10151c'; c.fillRect(24, 8, 150, 34); c.fillStyle = '#fff'; c.font = '700 24px ' + BODY; c.fillText('1 x 1   89’', 38, 34); }) }), 4.8, F + 5, Z + .32);
  // balcão, estufa e garrafas
  box(g, 8.4, 2.1, 1.1, '#8a4a24', -4.6, F + 1.05, Z + 1.3, .05); box(g, 8.7, .14, 1.35, '#e8e2d2', -4.6, F + 2.15, Z + 1.3, .05);
  for (let i = 0; i < 8; i++) box(g, .84, 1.6, .05, '#a35a2c', -8.05 + i * 1, F + 1.05, Z + 1.86, .02);
  const glass = new T.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: .25, roughness: .1 });
  box(g, 2.6, .9, .8, glass, -3.1, F + 2.68, Z + 1.3, .05).castShadow = false; box(g, 2.6, .08, .82, '#c9cdd0', -3.1, F + 3.14, Z + 1.3, .02);
  for (let i = 0; i < 9; i++) { const c = cyl(g, .02, .13, .28, '#d98a32', -4.1 + (i % 5) * .5, F + 2.38, Z + (i < 5 ? 1.45 : 1.15), 12); c.geometry = new T.ConeGeometry(.14, .3, 12); }
  const cols = ['#3c8a3c', '#8a4b1c', '#d9b43a', '#b3352a', '#e8e4d4', '#2c6b8c'];
  for (const y of [3.55, 4.55]) { box(g, 2.2, .08, .4, '#8a4a24', -7.7, F + y, Z + .25, .02); for (let i = 0; i < 7; i++) { const c = cols[(i * 5 + y * 2 | 0) % 6]; cyl(g, .1, .1, .5, c, -8.6 + i * .3, F + y + .3, Z + .25, 10); cyl(g, .035, .06, .22, c, -8.6 + i * .3, F + y + .64, Z + .25, 8); } }
  // geladeira de bebidas
  box(g, 1.7, 3.6, 1, '#c62d22', 6.6, F + 1.8, Z + .7, .1); plane(1.4, 2.9, new T.MeshBasicMaterial({ color: '#e9fbff' }), 6.6, F + 1.75, Z + 1.215);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) cyl(g, .1, .1, .42, cols[(r * 2 + i) % 6], 6.05 + i * .27, F + .7 + r * .72, Z + 1.25, 8);
  // bandeirinhas
  const flag = new T.Shape([new T.Vector2(-.17, 0), new T.Vector2(.17, 0), new T.Vector2(.17, -.42), new T.Vector2(0, -.28), new T.Vector2(-.17, -.42)]), fg = new T.ShapeGeometry(flag), fc = ['#ffc928', '#d8352a', '#fff4d6', '#2a86b8', '#ef6b4a'].map(c => new T.MeshStandardMaterial({ color: c, side: 2 }));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 34; i++) { const x = -8.4 + i * .5, m = new T.Mesh(fg, fc[(i + r * 2) % 5]); m.position.set(x, F + 7.6 - r * .35 - Math.sin((i % 17) / 16 * Math.PI) * .55, Z + 1.2 + r * 1.6); g.add(m); }
  // caramelo dormindo
  const d = new T.Group(); d.position.set(5.2, F, -2.6); d.rotation.y = -.5; g.add(d); const cc = '#cf8a3f';
  ball(d, .5, cc, 0, .3, 0, 1.4, .62, .9); ball(d, .3, cc, .72, .28, .2, 1, .85, .9); ball(d, .15, '#e9c18c', .98, .22, .28); ball(d, .055, '#231712', 1.12, .25, .3); box(d, .1, .26, .2, '#a3652a', .68, .36, .46, .05); const tail = box(d, .5, .1, .1, cc, -.8, .2, .3, .05); tail.rotation.y = .6;
  return { tv, dog: d };
}

export function createScene(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const sc = new T.Scene(); sc.background = new T.Color('#0c3f35');
  const cam = new T.PerspectiveCamera(40, 1, .1, 60);
  sc.add(new T.HemisphereLight('#fff1d0', '#7a3b2a', 1.5));
  const key = new T.DirectionalLight('#ffe2ab', 2.6); key.position.set(-3.5, 9, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 25 }); sc.add(key);
  const pl = new T.PointLight('#ffb84a', 24, 14); pl.position.set(0, 4.6, -4); sc.add(pl);
  const env = bar(sc);
  const G = new T.Group(); sc.add(G);
  // mesa amarela de metal
  const table = new T.Group(); G.add(table);
  const top = cyl(table, 1, 1, .12, mat('#fff', { roughness: .42, map: tex(1024, 1024, (c, w) => { c.fillStyle = '#ffc21a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#c62d22'; c.lineWidth = 15; c.beginPath(); c.arc(w / 2, w / 2, w * .455, 0, 7); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#eba90a'; c.font = '118px ' + HAND; c.fillText('Papo Cabeça', w / 2, w * .3); }) }), 0, -.06, 0, 64); top.rotation.y = Math.PI / 2;
  const rim = new T.Mesh(new T.TorusGeometry(1, .035, 10, 64), mat('#e0a20c')); rim.rotation.x = Math.PI / 2; rim.position.y = -.05; table.add(rim);
  cyl(G, .16, .16, 2.1, '#8a8f94', 0, -1.2, 0); cyl(G, .9, 1, .1, '#8a8f94', 0, -2.24, 0);
  const props = new T.Group(), play = new T.Group(); G.add(props, play);
  const S = { seats: [], rx: 2.9, rz: 2.2, board: [], hole: {}, bets: {}, pot: null, ui: 200, portrait: false, pad: 0, onframe: null };
  const v = new T.Vector3();
  const lemon = new T.Group(); cyl(lemon, .15, .15, .07, '#3f9d3a', 0, .035, 0, 24); cyl(lemon, .125, .125, .075, '#d6ec8a', 0, .036, 0, 24); for (let i = 0; i < 3; i++) box(lemon, .24, .004, .012, '#f6ffd9', 0, .076, 0, .001).rotation.y = i * Math.PI / 3; lemon.visible = false; G.add(lemon);

  // lugar: ângulo 0 = de frente para quem joga; 180 = quem joga
  const at = (a, r, y = 0) => new T.Vector3(Math.sin(a) * S.rx * r, y, -Math.cos(a) * S.rz * r);
  const angle = i => i < 0 || !S.seats[i] ? Math.PI : S.seats[i].a;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); const vis = Math.max(.3, (h - S.ui - S.pad) / h), asp = w / (h * vis);
    S.portrait = asp < 1.15; S.rx = S.portrait ? 2.05 : 3; S.rz = S.portrait ? 2.65 : 2.15;
    table.scale.set(S.rx, 1, S.rz);
    const n = S.seats.length, sp = [0, 0, .62, .95, 1.25, 1.55, 1.75][n] || 0;
    S.seats.forEach((s, i) => {
      s.a = n > 1 ? -sp + 2 * sp * i / (n - 1) : 0;
      const p = at(s.a, 1); const d = Math.hypot(p.x, p.z); p.multiplyScalar((d + .52) / d);
      s.g.position.set(p.x, 0, p.z); s.g.userData.y = 0; s.g.rotation.order = 'YXZ'; s.g.rotation.y = Math.atan2(-p.x, -p.z + (S.portrait ? 1.2 : 1.6)); s.g.scale.setScalar(S.portrait ? .84 : 1);
      s.tv = Math.atan2(5 - p.x, -6 - p.z) - s.g.rotation.y; s.tv = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(s.tv), Math.cos(s.tv))));
    });
    props.clear();
    S.seats.forEach((s, i) => { if (S.portrait && Math.abs(s.a) > 1.5) return; const p = at(s.a + (s.a < 0 ? -1 : 1) * .22, .86); const gl = new T.Group(); gl.position.copy(p); cyl(gl, .1, .075, .26, new T.MeshStandardMaterial({ color: '#f0b429', transparent: true, opacity: .88, roughness: .2 }), 0, .13, 0, 12); cyl(gl, .102, .1, .06, '#fffbe8', 0, .28, 0, 12); props.add(gl); });
    const bt = (x, z) => { const b = new T.Group(); b.position.set(x * S.rx, 0, z * S.rz); cyl(b, .13, .13, .5, '#7a3d12', 0, .25, 0, 16); cyl(b, .05, .13, .22, '#7a3d12', 0, .6, 0, 16); cyl(b, .05, .05, .18, '#7a3d12', 0, .79, 0, 12); cyl(b, .134, .134, .22, '#fff4d6', 0, .26, 0, 16); props.add(b); };
    bt(-.42, -.6); if (!S.portrait) bt(-.52, -.52);
    const pr = new T.Group(); pr.position.set(.46 * S.rx, 0, -.58 * S.rz); cyl(pr, .3, .2, .08, '#f4f1e6', 0, .04, 0, 24); for (let i = 0; i < 16; i++) ball(pr, .05, '#c98b45', Math.cos(i * 2.4) * .05 * Math.sqrt(i), .1, Math.sin(i * 2.4) * .05 * Math.sqrt(i), 1.4, 1, 1); props.add(pr);
    // câmera: cabe a mesa inteira com as cabeças
    const fov = cam.fov * Math.PI / 180, need = S.rx + (S.portrait ? 1.0 : 1.35) - (S.pad ? .5 : 0);
    const dir = new T.Vector3(0, S.portrait ? .82 : .5, 1).normalize(), look = new T.Vector3(0, S.portrait ? .15 : .55, S.portrait ? -.1 : -.35);
    const dist = Math.max(S.pad ? 6.6 : S.portrait ? 9 : 8.6, need / (Math.tan(fov / 2) * asp)) / vis;
    cam.aspect = w / h; S.cam = look.clone().addScaledVector(dir, dist * 1.02); S.look = look; cam.setViewOffset(w, h, 0, (S.ui - S.pad) / 2, w, h);
    cam.updateProjectionMatrix(); place();
  }
  const far = (i, o) => { const a = angle(i); return a < 0 ? a + o : a - o; }; // desvia para o fundo, longe das cartas da mesa
  const bz = () => S.portrait ? 1.12 : .82;
  const bpos = i => new T.Vector3((i - 2) * .69, .015, bz());
  const hpos = (i, k, open) => { const a = angle(i), p = at(a, open ? .66 : .7, .015 + k * .012); const s = open ? .3 : .16; p.x += (k ? s : -s); return p; };
  const betp = i => i < 0 ? new T.Vector3(0, 0, S.rz * .8) : at(far(i, .2), .5);
  function place() { // reposiciona tudo ao mudar a tela
    S.board.forEach((c, i) => c.position.copy(bpos(i)));
    for (const i in S.hole) S.hole[i].forEach((c, k) => c.position.copy(hpos(+i, k, c.userData.open)));
    for (const i in S.bets) S.bets[i].position.copy(betp(+i)); if (S.pot) S.pot.position.copy(potp()); if (S.dealer != null) lemon.position.copy(lem(S.dealer));
  }
  const potp = () => new T.Vector3(0, 0, S.portrait ? -.35 : -.25);
  const lem = i => i < 0 ? new T.Vector3(-.95, 0, S.rz * .8) : at(far(i, S.portrait ? .34 : .27), .84);
  const CC = ['#d8352a', '#2a86b8', '#2f8f4e', '#fff4d6'];
  function caps(n, bb) { const g = new T.Group(); let c = Math.min(24, Math.max(1, Math.round(n / bb * 1.5))); const per = 6; for (let i = 0; i < c; i++) { const s = i / per | 0, m = add(g, capGeo, CC[(s * 3 + i) % 4], (s % 3 - (Math.min(3, Math.ceil(c / per)) - 1) / 2) * .27, i % per * .058, (s / 3 | 0) * .26); m.rotation.y = i; } return g; }

  const api = {
    S, layout, tween, person,
    seat(list) { S.seats.forEach(s => G.remove(s.g)); S.seats = list.map(p => { const g = person(p); G.add(g); return { g, a: 0 }; }); layout(); },
    clear() { play.clear(); S.board = []; S.hole = {}; S.bets = {}; S.pot = null; },
    dealer(i) { S.dealer = i; lemon.visible = true; return move(lemon, lem(i), 350, .4); },
    dealTo(i, k, ms) { const c = card(); c.rotation.set(0, 0, 0); c.position.copy(S.dealer != null ? lem(S.dealer) : new T.Vector3()); c.position.y = .2; if (i < 0) { play.add(c); return move(c, new T.Vector3(k * .3 - .15, .4, S.rz + 1.6), ms, .5).then(() => play.remove(c)); } c.scale.setScalar(.72); play.add(c); (S.hole[i] ??= []).push(c); return move(c, hpos(i, k), ms, .5, [0, -angle(i) * .6 + (k ? -.12 : .12), 0]); },
    muck(i) { const cs = S.hole[i] || []; delete S.hole[i]; return Promise.all(cs.map(c => move(c, potp().setY(.02), 380, .3).then(() => play.remove(c)))); },
    reveal(i, cards) { return Promise.all((S.hole[i] || []).map((o, k) => { const c = card(cards[k]); c.userData.open = true; c.position.copy(o.position); c.rotation.set(0, 0, Math.PI); play.remove(o); play.add(c); S.hole[i][k] = c; c.scale.setScalar(.8); return move(c, hpos(i, k, true), 480, .7, [.12, 0, 0]); })); },
    board(cs, ms) { return Promise.all(cs.map((x, n) => { const i = S.board.length, c = card(x); c.position.set(0, .3, -S.rz * .6); c.rotation.z = Math.PI; play.add(c); S.board.push(c); return new Promise(r => setTimeout(() => move(c, bpos(i), ms, .7, [0, 0, 0]).then(r), n * ms * .45)); })); },
    glow(cards, all) { S.board.forEach((c, i) => { const on = !cards || cards.includes(all[i]); c.position.y = on && cards ? .1 : .015; c.material = c.material.map((m, k) => k === 2 && !on ? (m.userData.dim ??= Object.assign(m.clone(), { color: new T.Color('#9b937e') })) : m); }); },
    bet(i, n, bb, ms) { if (S.bets[i]) play.remove(S.bets[i]); if (!n) { delete S.bets[i]; return; } const g = caps(n, bb); S.bets[i] = g; play.add(g); g.position.copy(i < 0 ? new T.Vector3(0, .1, S.rz + .8) : at(angle(i), .95, .1)); return move(g, betp(i), ms, .35); },
    async collect(pot, bb, ms) { const b = Object.values(S.bets); S.bets = {}; await Promise.all(b.map(g => move(g, potp(), ms, .2).then(() => play.remove(g)))); if (S.pot) play.remove(S.pot); S.pot = pot ? caps(pot, bb) : null; if (S.pot) { S.pot.position.copy(potp()); play.add(S.pot); } },
    async award(i, n, bb, ms) { const g = caps(n, bb); g.position.copy(potp()); play.add(g); if (S.pot) { play.remove(S.pot); S.pot = null; } await move(g, i < 0 ? new T.Vector3(0, .2, S.rz + 1.4) : at(angle(i), .95), ms, .6); play.remove(g); },
    act(i, n, d = 1.6) { const s = S.seats[i]; if (s) s.g.userData.act = { n, d, k: 0, tv: s.tv }; },
    talk(i, d) { if (S.seats[i]) S.seats[i].g.userData.talk = d; },
    set(i, o) { if (S.seats[i]) Object.assign(S.seats[i].g.userData, o); },
    gone(i, now) { const g = S.seats[i].g; if (now) { g.visible = false; return; } return tween(700, k => { g.position.y = -2.6 * k * k; }).then(() => { g.visible = false; }); },
    lookAt(i) { S.seats.forEach((s, j) => { const u = s.g.userData, p = i < 0 ? new T.Vector3(0, 0, 5) : S.seats[i]?.g.position; if (!p || j === i) { u.lookTo = 0; return; } let a = Math.atan2(p.x - s.g.position.x, p.z - s.g.position.z) - s.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); u.lookTo = Math.max(-.75, Math.min(.75, a)) * .7; }); },
    screen(i, what) { if (what === 'bet') v.copy(betp(i)).setY(.35); else if (what === 'pot') v.copy(potp()).setY(.1); else { const g = S.seats[i].g; v.copy(g.position).setY(what === 'top' ? 2 * g.scale.x : .12); } v.project(cam); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; },
    portraits(list) {
      const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(224, 224, false);
      const s = new T.Scene(), k = new T.PerspectiveCamera(24, 1, .1, 30); s.add(new T.HemisphereLight('#fff', '#a65', 2.2)); const l = new T.DirectionalLight('#ffe9c4', 2.4); l.position.set(-2, 4, 5); s.add(l); k.position.set(.5, 1.5, 5.2); k.lookAt(0, 1.38, 0);
      const out = {}; for (const p of list) { const g = person(p); g.rotation.y = -.12; pose(g, 0); s.add(g); r.render(s, k); out[p.id] = c.toDataURL(); s.remove(g); } r.dispose(); r.forceContextLoss(); return out;
    },
  };
  let last = performance.now(), mx = 0, my = 0; const cur = new T.Vector3();
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  R.setAnimationLoop(now => {
    const real = Math.min(.4, (now - last) / 1000), dt = Math.min(.05, real); last = now;
    for (const w of tweens) { w.t += real * 1000; const k = Math.min(1, w.t / w.ms); w.fn(k); if (k >= 1) { tweens.delete(w); w.r(); } }
    for (const s of S.seats) { const u = s.g.userData; u.look += ((u.lookTo || 0) - u.look) * Math.min(1, dt * 4); if (s.g.visible) pose(s.g, dt); }
    if (!calm) env.dog.children[0].scale.y = .62 + Math.sin(now / 900) * .025;
    if (S.cam) { cur.copy(S.cam); if (!calm) { cur.x += mx * .7; cur.y -= my * .35; } if (cam.position.lengthSq() < .01) cam.position.copy(cur); cam.position.lerp(cur, Math.min(1, dt * 5)); cam.lookAt(S.look); }
    S.onframe?.(); R.render(sc, cam);
  });
  new ResizeObserver(layout).observe(canvas);
  return api;
}
