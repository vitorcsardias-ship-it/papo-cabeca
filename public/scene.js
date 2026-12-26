import * as T from './lib/three.js';
import { VAL, SUIT } from './poker.js';
import { createPost } from './post.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// tudo parece pintado à mão: manchas suaves presas ao objeto
const NOISE = 'varying vec3 vPn; float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
const paint = (m, k = 1) => { m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vPn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPn = position;'); s.fragmentShader = NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat pn = n3(vPn * 2.3 + 7.) * .6 + n3(vPn * 7.) * .28 + n3(vPn * 21.) * .12; diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.72, .66, .62), vec3(1.2, 1.17, 1.1), smoothstep(.2, .8, pn)), ' + k.toFixed(2) + ');'); }; m.customProgramCacheKey = () => 'tinta' + k; return m; };
const mat = (c, o = {}) => paint(new T.MeshStandardMaterial({ color: c, roughness: .75, ...o }));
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
// ---------- materiais ----------
const phys = (c, o) => paint(new T.MeshPhysicalMaterial({ color: c, ...o }));
const bump = (w, draw, rep) => { const t = tex(w, w, draw, rep); t.colorSpace = T.NoColorSpace; return t; };
const speck = (n, a, b, seed = 7) => (g, w) => { let k = seed; const r = () => (k = k * 16807 % 2147483647) / 2147483647; g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(r() * w, r() * w, 1 + r() * b, 1 + r() * b); } };
const cloth = bump(128, (g, w) => { for (let y = 0; y < w; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = (x + y) / 4 & 1 ? '#9a9a9a' : '#5c5c5c'; g.fillRect(x, y, 4, 4); } }, [5, 5]);
const kind = {}, of = (n, f) => c => kind[n + c] ??= f(c);
const tint = (c, l) => new T.Color(c).offsetHSL(0, 0, l);
const SKIN = of('p', c => paint(phys(c, { roughness: .56, sheen: .22, sheenRoughness: .5, sheenColor: tint(c, .1), envMapIntensity: .7 }), .35));
const CLOTH = of('t', c => phys(c, { roughness: .92, sheen: .4, sheenRoughness: .6, sheenColor: tint(c, .1), bumpMap: cloth, bumpScale: .6 }));
const HAIRM = of('h', c => phys(c, { roughness: .52, sheen: .3, sheenRoughness: .35, sheenColor: new T.Color('#7a5236') }));
const wood = of('m', c => { const k = new T.Color(c), a = '#' + k.clone().offsetHSL(0, 0, -.09).getHexString(), b = '#' + k.clone().offsetHSL(0, .02, .06).getHexString(); let q = 5; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  return phys('#fff', { roughness: .5, clearcoat: .45, clearcoatRoughness: .35, map: tex(256, 256, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); g.globalAlpha = .34; for (let i = 0; i < 60; i++) { g.strokeStyle = rnd() < .55 ? a : b; g.lineWidth = 1 + rnd() * 3; const x = rnd() * w, d = rnd() * 14; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + d, w / 3, x - d, w * .66, x, w); g.stroke(); } }) }); });
const GLASS = of('v', c => phys(c, { roughness: .08, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6 }));
const glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
const HAND = 'Shrikhand, Georgia, serif', BODY = '"Baloo 2", system-ui, sans-serif';

// ---------- cartas ----------
const faces = {};
const face = c => faces[c] ??= new T.MeshStandardMaterial({ color: '#fff', roughness: .5, map: tex(200, 284, (g, w, h) => {
  g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); const s = c & 3; g.fillStyle = s === 1 || s === 2 ? '#d3261c' : '#17202b'; g.textAlign = 'center';
  const r = VAL[c >> 2]; g.font = `800 ${r === '10' ? 104 : 124}px ${BODY}`; g.fillText(r, r === '10' ? 66 : 54, 108); g.font = '64px Georgia, serif'; g.fillText(SUIT[s], 52, 172);
  g.font = '150px Georgia, serif'; g.fillText(SUIT[s], 130, 262);
}) });
let back;
const edge = mat('#efe8d2'), cardGeo = (() => {
  const W = .31, H = .44, r = .055, y = .007, o = []; for (const [cx, cz, a0] of [[W - r, H - r, 0], [r - W, H - r, 1], [r - W, r - H, 2], [W - r, r - H, 3]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * Math.PI / 2; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  const P = [], N = [], U = [], g = new T.BufferGeometry(), n = o.length, put = (p, h, ny) => { P.push(p[0], h, p[1]); N.push(0, ny, 0); U.push(p[0] / W / 2 + .5, .5 - ny * p[1] / H / 2); };
  for (const [ny, k] of [[1, 2], [-1, 3]]) { g.addGroup(P.length / 3, n * 3, k); for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; put([0, 0], y * ny, ny); put(ny > 0 ? b : a, y * ny, ny); put(ny > 0 ? a : b, y * ny, ny); } }
  g.addGroup(P.length / 3, n * 6, 0); for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n], m = Math.hypot(a[0], a[1]); for (const [p, h] of [[a, y], [b, y], [b, -y], [a, y], [b, -y], [a, -y]]) { P.push(p[0], h, p[1]); N.push(a[0] / m, 0, a[1] / m); U.push(0, 0); } }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g;
})();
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
// muitos cachinhos num desenho só; l = [x, y, z, raio]
function curls(g, c, l) {
  const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, l.length > 60 ? 1 : 2), M(c), l.length), k = new T.Matrix4();
  l.forEach(([x, y, z, r], i) => m.setMatrixAt(i, k.makeScale(r, r, r).setPosition(x, y, z)));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m;
}
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// casca de cachos em volta da cabeça; keep decide onde nasce cabelo
function shell(n, seed, size, keep, grow = () => 1) {
  const r = dice(seed), l = [];
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!keep(x, y, z)) continue; const k = grow(x, y, z); l.push([x * .64 * k, .52 + y * .62 * k, z * .58 * k - .06, size * (.85 + r() * .4)]); }
  return l;
}
const slab = (g, pts, d, c, z = 0) => { const s = new T.Shape(); pts.forEach((p, i) => i ? p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p) : s.moveTo(...p)); const e = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); e.translate(0, 0, -d / 2); return add(g, e, c, 0, 0, z); };
const ring = (g, r, t, c, x, y, z, rx = 0) => { const m = add(g, new T.TorusGeometry(r, t, 8, 30), c, x, y, z); m.rotation.x = rx; return m; };
const EYE = phys('#fffdf6', { roughness: .25, clearcoat: 1, clearcoatRoughness: .08 });
const SILVER = mat('#e8edf0', { roughness: .22, metalness: .85 }), GOLD = mat('#f7bd3a', { roughness: .24, metalness: .85 }), LENS = mat('#14161b', { roughness: .15 });
// bloco arredondado: n maior = mais quadrado
const blob = (a, b, c, n, seg = 40) => { const e = new T.SphereGeometry(1, seg, seg * .75 | 0), v = e.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), k = (Math.abs(x / a) ** n + Math.abs(y / b) ** n + Math.abs(z / c) ** n) ** (-1 / n); v.setXYZ(i, x * k, y * k, z * k); } e.computeVertexNormals(); return e; };
const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// ---------- rosto de cada um ----------
// nariz [largura, altura, comprimento], queixo fino, altura, maçã, ponta do queixo; cabelo pintado na cabeça: linha da testa, lateral (0 = degradê, 1 = cheia) e volume
const ROSTO = {
  joao: { nz: [.105, .11, .19], fino: 0, maca: .05, queixo: .05, linha: .36, lado: .4, vol: .03, esc: [.65, .67, .66] },
  fernanda: { nz: [.088, .09, .13], fino: .15, maca: .065, queixo: .05, linha: .37, lado: 1, vol: .085, esc: [.63, .67, .63] },
  vitor: { nz: [.092, .105, .19], fino: .22, maca: .035, queixo: .06, linha: .36, lado: .72, vol: .02, esc: [.58, .72, .63] },
  miguel: { nz: [.092, .105, .18], fino: .27, maca: .05, queixo: .075, linha: .33, lado: .82, vol: .025, esc: [.555, .75, .62] },
  ana: { nz: [.095, .085, .12], fino: .3, maca: .07, queixo: .06, linha: .4, lado: 1, vol: .02, esc: [.565, .69, .61] },
  raissa: { nz: [.082, .09, .14], fino: .26, maca: .065, queixo: .06, linha: .4, lado: 1, vol: .03, esc: [.575, .69, .61] },
  matheus: { nz: [.115, .115, .2], fino: .17, maca: .04, queixo: .1, linha: .4, lado: .85, vol: .02, esc: [.585, .76, .64] },
};
// ponto na superfície da cabeça, na direção dada
const skull = (x, y, z, up = 1) => { const n = 2.35, k = (Math.abs(x / .575) ** n + Math.abs(y / .62) ** n + Math.abs(z / .53) ** n) ** (-1 / n) * up; return [x * k, y * k + .5, z * k]; };
// cachinhos miúdos que seguem o crânio; a borda afina
function crown(n, seed, size, y0, lift, front = .56) {
  const r = dice(seed), l = []; for (let i = 0; i < n; i++) { const y = 1 - i / n * (1 - y0), a = i * 2.39996, q = Math.sqrt(1 - y * y), x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > .2 && y < front) continue; const e = Math.min(1, (y - y0) * 4 + .25), p = skull(x, y, z, 1 + lift * e * (.75 + r() * .5)); l.push([...p, size * (.75 + r() * .5) * (.6 + .4 * e)]); } return l;
}
// mechas: cada uma segue uma curva; amp e voltas fazem o cacho
function strands(g, m, list) {
  const P = [], I = [], K = 5, up = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3();
  for (const { p, r, amp = 0, voltas = 0, fase = 0, ponta = .35 } of list) {
    const N = Math.round(16 + voltas * 6);
    const c = new T.CatmullRomCurve3(p.map(v => new T.Vector3(...v))), q = []; for (let i = 0; i <= N; i++) { const f = i / N; c.getPoint(f, a); c.getTangent(f, t); up.set(0, 0, 1).cross(t).normalize(); b.crossVectors(t, up); const w = fase + f * voltas * 6.283, k = amp * step(0, .35, f); q.push(a.clone().addScaledVector(up, Math.cos(w) * k).addScaledVector(b, Math.sin(w) * k)); }
    const o = P.length / 3; for (let i = 0; i <= N; i++) { t.subVectors(q[Math.min(N, i + 1)], q[Math.max(0, i - 1)]).normalize(); up.set(.3, .1, 1).cross(t).normalize(); b.crossVectors(t, up); const f = i / N, k = r * (i === N ? .05 : 1 - (1 - ponta) * f ** 2.5); for (let j = 0; j < K; j++) { const w = j / K * 6.283; P.push(q[i].x + (up.x * Math.cos(w) + b.x * Math.sin(w)) * k, q[i].y + (up.y * Math.cos(w) + b.y * Math.sin(w)) * k, q[i].z + (up.z * Math.cos(w) + b.z * Math.sin(w)) * k); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const x = o + i * K + j, y = o + i * K + (j + 1) % K; I.push(x, y, x + K, y, y + K, x + K); }
  }
  const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setIndex(I); e.computeVertexNormals(); m = m.clone(); m.side = T.DoubleSide; paint(m); return add(g, e, m);
}
// colar assentado no colo: y atrás, quanto desce na frente, raio lateral, frente e costas
const colar = (g, r, c, y, desce, rx, zf, zb) => { const l = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, s = Math.sin(a); l.push(new T.Vector3(Math.cos(a) * rx, y - desce * ((1 + s) / 2) ** 2, s > 0 ? s * zf : s * zb)); } return add(g, new T.TubeGeometry(new T.CatmullRomCurve3(l, true), 80, r, 8, true), c); };
const fiozinho = (head, pts, c, w) => { for (const q of [-1, 1]) add(head, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(q * x, y, z))), 24, w, 8), c); };
const HAIR = { // h já chega como material
  // cabelo, degradê e barba são pintados na própria cabeça
  joao(g, head) { fiozinho(head, [[.02, .31, .56], [.08, .318, .555], [.15, .298, .54], [.205, .262, .52]], '#4a3024', .015); colar(g, .036, CLOTH('#ece8de'), .67, .1, .3, .285, .24); },
  // liso e brilhante, preso atrás e jogado no ombro; pingente redondo de prata
  fernanda(g, head, h) {
    const l = [], r = dice(4); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * .13, x = Math.cos(a) * d, z = Math.sin(a) * d; l.push({ p: [[.2 + x * .5, .34 + z, -.5], [.52 + x, .08 + z * .5, -.42 + z], [.72 + x, -.3, -.02 + z], [.66 + x, -.85, .36 + z * .7], [.56 + x * .8, -1.5 - r() * .22, .42 + z * .6]], r: .052, ponta: .3 }); } strands(head, h, l);
    const e = ring(head, .15, .035, '#1a1412', .4, .16, -.45, 0); e.rotation.set(.5, .9, 0);
    colar(g, .012, SILVER, .63, .19, .185, .235, .17); const c = new T.Group(); c.position.set(0, .4, .285); c.scale.setScalar(.66); c.rotation.x = -.18; g.add(c); ball(c, .125, SILVER, 0, 0, 0, 1, 1, .24); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, p = ball(c, .042, SILVER, Math.cos(a) * .085, Math.sin(a) * .085, .018, 1, 1, .5); p.rotation.z = a; } ball(c, .03, '#fff', 0, 0, .04);
    for (const q of [-1, 1]) { ball(head, .055, SILVER, q * .655, .3, .06, .6, 1, 1); ball(head, .042, SILVER, q * .66, .2, .06, .6, 1.3, 1); }
  },
  // cachinhos castanhos em cima, lateral baixa, buço ralo e corrente dourada
  vitor(g, head, h) {
    curls(head, h, crown(330, 11, .07, .42, .16, .6)); curls(head, HAIRM('#6b4527'), crown(120, 31, .055, .55, .25, .62));
    fiozinho(head, [[.03, .272, .565], [.09, .276, .56], [.15, .258, .545]], '#a57a58', .011); colar(g, .018, GOLD, .645, .15, .2, .24, .19);
  },
  // baixo dos lados, crespinho em cima, bigode fino, barba no maxilar e cavanhaque
  miguel(g, head, h) {
    curls(head, h, crown(620, 5, .048, .36, .1, .55));
    fiozinho(head, [[.025, .285, .565], [.09, .3, .56], [.165, .28, .54], [.22, .235, .515]], h, .015); fiozinho(head, [[.215, .215, .5], [.21, .12, .475], [.15, .03, .47]], '#4a342a', .012);
    ball(head, .03, h, 0, .095, .525, 1, 1.1, .5); ball(head, .1, h, 0, -.045, .475, 1.05, .55, .55);
  },
  // cacheado curto, cheio, repartido de lado e caindo mais para a esquerda dela
  ana(g, head, h) {
    const f = (x, y, z) => !(z > .22 && y < .66 - Math.max(0, x) * .35 && x > -.8 && x < .7); curls(head, h, [...shell(900, 7, .07, (x, y, z) => y > -.72 && f(x, y, z), x => 1.12 + Math.max(0, x) * .24), ...shell(700, 23, .056, (x, y, z) => y > -.62 && f(x, y, z), x => 1.3 + Math.max(0, x) * .26)]);
    const r = dice(19), l = []; for (let i = 0; i < 64; i++) { const a = 1.05 + r() * 4.2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), k = 1.12 + r() * .3 + Math.max(0, c) * .28, y = .75 - r() * .85; l.push({ p: [[c * .5, y + .2, s * .45], [c * .68 * k, y + .06, s * .6 * k], [c * .74 * k, y - .16, s * .64 * k], [c * .72 * k, y - .34, s * .62 * k]], r: .024, amp: .04, voltas: 3.2, fase: r() * 6 }); } strands(head, h, l);
  },
  // cachos compridos e soltos, repartidos de lado
  raissa(g, head, h) {
    const r = dice(3), l = []; for (const q of [-1, 1]) for (let i = 0; i < 58; i++) {
      const f = i / 57, z = .43 - f * .98, w = Math.sqrt(Math.max(.12, 1 - (z / .74) ** 2)), o = (r() - .5) * .2, front = z > .1, fim = front ? (q < 0 ? -.95 : -.6) : -.85, alto = .03 + r() * .06;
      l.push({ p: [[.1 + q * .02, 1.12, z * .8], [.06 + q * (.3 * w + .08), 1.13 + alto, z * .98], [q * (.6 * w + .1 + o * .4), .82 + alto, z + (front ? .04 : 0)], [q * (.74 * w + .12 + o), .3, z * 1.02 + o], [q * (.76 * w + .1 + o), -.3, z * .95 + .06], [q * (.66 * w + o * 1.3), fim + r() * .32, z * .9 + (front ? .16 : -.05)]], r: .033, amp: .05 + r() * .035, voltas: 6 + r() * 2.5, fase: r() * 6, ponta: .3 });
    }
    strands(head, h, l);
    colar(g, .008, GOLD, .63, .21, .185, .235, .17); ball(g, .028, GOLD, 0, .405, .28);
  },
  // máquina alta, bem rente dos lados; a falha na sobrancelha é feita junto com as outras
  matheus(g, head, h) { curls(head, h, crown(900, 13, .034, .4, .085, .6)); },
};
// ---------- corpo de adulto, rosto esculpido ----------
const bell = (x, w) => Math.exp(-(x * x) / (w * w));
// corpo por anéis: [altura, meia-largura, meia-profundidade, avanço]; n = quão quadrado é o corte
function loft(rings, n = 2.3, seg = 36, rows = 30, warp, topo) {
  const P = [], I = [], U = [], cu = rings.map(r => new T.Vector4(r[0], r[1], r[2], r[3] || 0)), L = cu.length - 1, o = new T.Vector4();
  const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  const pt = (g, j) => { const f = g * L, k = Math.min(L - 1, f | 0), t = f - k, q = j => cu[Math.max(0, Math.min(L, j))]; for (const c of ['x', 'y', 'z', 'w']) o[c] = cat(q(k - 1)[c], q(k)[c], q(k + 1)[c], q(k + 2)[c], t); const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n), v = [c * m * Math.max(.002, o.y), o.x, s * m * Math.max(.002, o.z) + o.w]; warp?.(v); return v; };
  const fim = []; for (let j = 0; j <= seg; j++) { let a = 0, b = 1; if (topo) for (let i = 0; i < 18; i++) { const m = (a + b) / 2, v = pt(m, j); v[1] > topo(v[0], v[2]) ? b = m : a = m; } fim.push(b); }
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { P.push(...pt(i / rows * fim[j], j)); U.push(j / seg * 2, i / rows); }
  const w = seg + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= rows; i++) { const a = i * w, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) N.setXYZ(k, x / l, y / l, z / l); } return g;
}
const limb = (g, r1, r2, len, m, mid = (r1 + r2) / 2) => add(g, loft([[-len - r2 * .95, .01, .01], [-len - r2 * .6, r2 * .8, r2 * .8], [-len, r2, r2], [-len * .5, mid, mid], [0, r1, r1], [r1 * .6, r1 * .8, r1 * .8], [r1 * .95, .01, .01]], 2, 18, 18), m);
function sculpt(head, p) {
  const jo = p.style === 'joao', f = ['fernanda', 'ana', 'raissa'].includes(p.style), F = ROSTO[p.style], [nw, nh, nl] = F.nz, e = blob(.575, .62, .53, jo ? 2.5 : 2.35, 150), v = e.attributes.position, col = new Float32Array(v.count * 3), S = new T.Color(p.skin), H = new T.Color(p.hair), c = new T.Color(), red = new T.Color(p.skin).lerp(new T.Color('#b5301c'), f ? .3 : .38), dk = new T.Color(p.skin).multiplyScalar(.62);
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i), y = v.getY(i), z = v.getZ(i); const q = Math.abs(x), fr = step(.05, .3, z), low = step(.02, -.6, y);
    const nose = bell(x, nw) * bell(y + .11, nh) * fr, wing = bell(q - nw * .92, .042) * bell(y + .155, .045) * fr, bridge = bell(x, .05) * step(-.12, 0, y) * step(.24, .06, y) * fr, sock = bell(q - .225, .13) * bell(y - .06, .1) * fr, brow = bell(q - .22, .17) * bell(y - .215, .055) * fr, cheek = bell(q - .33, .14) * bell(y + .1, .12) * fr, chin = bell(x, .14) * bell(y + .5, .11) * fr, fold = bell(q - .2 - (-.12 - y) * .35, .024) * step(-.1, -.18, y) * step(-.36, -.26, y) * fr, bag = bell(Math.hypot(q - .22, (y + .055) * 1.7) - .13, .018) * step(.02, -.03, y) * fr;
    x *= jo ? 1 + .12 * step(.05, -.35, y) : 1 - F.fino * low - .05 * step(.1, .6, y); x += Math.sign(x) * cheek * F.maca * .7;
    z += nose * nl + wing * (f ? .04 : .06) + bridge * (f ? .045 : .075) - sock * .1 + brow * (f ? .02 : .055) + cheek * F.maca + chin * F.queixo - fold * .013 - bag * .01; y -= nose * .045;
    c.copy(S).lerp(red, Math.min(.7, nose * .75 + cheek * .55 + wing * .4 + chin * .2)).lerp(dk, Math.min(.6, sock * .3 + fold * .1 + bag * .1 + step(-.4, -.62, y) * .3));
    // cabelo rente pintado: linha da testa, costeleta e nuca; ainda a barba de quem tem
    const line = F.linha - .1 * step(.3, .5, q), top = step(line - .012, line + .012, y), tras = 1 - step(-.02, .3, z), zl = .1 + .24 * step(0, .3, y), cheia = step(-.2 + .1 * step(.12, 0, z), -.1 + .1 * step(.12, 0, z), y) * (1 - step(zl, zl + .05, z)), side = step(-.12, .34, y) * tras * .95, hair = Math.max(top * (.72 + .28 * step(line, line + .06, y)), side * (1 - F.lado) + Math.max(side, cheia * .97) * F.lado), J = .3 * step(.36, .56, q), jaw = step(-.24 + J, -.34 + J, y) * step(-.12, .06, z);
    const barba = jo ? Math.min(.62, jaw * .36 + step(.13, .05, Math.hypot(x, (y + .43) * 1.3)) * .25 * fr) : p.style === 'miguel' ? jaw * (.3 + .3 * step(.2, .42, q)) : p.style === 'matheus' ? jaw * .07 : 0;
    c.lerp(H, Math.max(hair, barba)); const u = 1 + F.vol * Math.max(top, F.lado * cheia); x *= u; y *= u; z *= u;
    col.set([c.r, c.g, c.b], i * 3); v.setXYZ(i, x, y, z);
  }
  e.computeVertexNormals(); e.setAttribute('color', new T.BufferAttribute(col, 3)); add(head, e, paint(phys('#ffffff', { vertexColors: true, roughness: p.style === 'fernanda' ? .4 : .5, sheen: .25, sheenRoughness: .5, sheenColor: tint(p.skin, .1), envMapIntensity: .7 }), .35), 0, .5, 0);
}
const PLAST = phys('#1f6b52', { roughness: .42, clearcoat: .3, clearcoatRoughness: .4 });
// cadeira de plástico de boteco; y = 0 é a altura do assento
function chair(g) {
  const s = box(g, 1.02, .08, .98, PLAST, 0, 0, .02, .04); s.receiveShadow = true; const tube = (pts, r = .05) => add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 24, r, 8), PLAST);
  tube([[-.55, .1, -.46], [-.56, .75, -.56], [-.36, 1.12, -.63], [0, 1.2, -.66], [.36, 1.12, -.63], [.56, .75, -.56], [.55, .1, -.46]], .06);
  for (let i = -2; i < 3; i++) box(g, .1, 1.08 - Math.abs(i) * .05, .045, PLAST, i * .185, .58, -.55, .02).rotation.x = -.13;
  for (const q of [-1, 1]) { tube([[q * .56, .55, -.52], [q * .62, .56, -.1], [q * .6, .5, .34], [q * .54, .02, .44]], .055); for (const z of [-.42, .42]) { const l = cyl(g, .06, .045, 1.32, PLAST, q * .47, -.68, z, 10); l.rotation.set(z * -.12, 0, q * .06); } }
}
export function person(p0) {
  const g = new T.Group(), head = new T.Group(), arms = [], k = SKIN(p0.skin), h = HAIRM(p0.hair), p = { ...p0, shirt: CLOTH(p0.shirt), calca: CLOTH(p0.calca), polo: p0.polo && CLOTH(p0.polo) }, jo = !!p.largo, f = ['fernanda', 'ana', 'raissa'].includes(p.style);
  const R = jo ? [[-1.02, .4, .3], [-.86, .66, .5, .06], [-.5, .74, .62, .12], [-.1, .7, .54, .08], [.25, .68, .42], [.46, .63, .33], [.6, .42, .27], [.69, .25, .22], [.8, .22, .2]]
    : f ? [[-1.02, .3, .24], [-.88, .46, .34], [-.5, .35, .26], [-.1, .4, .31, .02], [.14, .43, .36, .05], [.34, .47, .28], [.47, .43, .23], [.57, .26, .19], [.66, .15, .145], [.8, .135, .135]]
    : [[-1.02, .32, .25], [-.88, .45, .32], [-.5, .43, .3, .02], [-.05, .49, .33, .03], [.26, .57, .34, .02], [.44, .55, .28], [.57, .35, .23], [.66, .2, .18], [.8, .17, .165]];
  const torso = add(g, loft(R), k), top = (x, z) => { const q = Math.abs(x); if (p.um) return Math.max(.02, Math.min(.66, .3 - x * p.um * .95)); if (p.bare) return .635 - (z > 0 ? bell(x, .17) * .14 : .01) - step(.37, .5, q) * .36; return (jo ? .69 : .665) - (z > 0 ? bell(x, .17) * (p.polo ? .12 : .1) : 0); };
  add(g, loft(R.map(r => [r[0], r[1] * 1.035 + .012, r[2] * 1.04 + .016, r[3] || 0]), 2.3, 72, 60, v => { const w = Math.sin(v[1] * 13 + v[0] * 9) * Math.sin(v[1] * 5 - v[0] * 6 + v[2] * 4) * .013 * step(.35, -.3, v[1]); v[0] *= 1 + w; v[2] *= 1 + w * 1.6; }, top), p.shirt);
  { const a = g.children[g.children.length - 1].geometry.attributes.position, n = a.count, l = []; for (let j = 0; j < 72; j += 2) l.push(new T.Vector3().fromBufferAttribute(a, n - 73 + j)); add(g, new T.TubeGeometry(new T.CatmullRomCurve3(l, true), 110, jo ? .012 : .014, 6, true), p.shirt); }
  if (p.polo) { // gola de camisa polo: pé de gola e duas abas
    const c = p.polo.clone(); c.side = T.DoubleSide; paint(c); add(g, loft([[.55, .3, .25, .01], [.62, .235, .215, .01], [.7, .205, .195, 0], [.725, .215, .205, 0]], 2, 40, 14, v => { if (v[2] > 0) v[1] -= bell(v[0], .1) * .1; }), c);
    for (const q of [-1, 1]) { const a = slab(g, [[0, 0], [q * .17, .03], [q * .19, -.05], [q * .06, -.16]], .018, p.polo); a.position.set(q * .03, .635, .235); a.rotation.set(-.62, q * .42, 0); }
    box(g, .085, .3, .018, p.polo, 0, .36, .335, .008).rotation.x = -.16; for (const y of [.44, .3]) ball(g, .018, '#dfe3ea', 0, y, .325 + (.44 - y) * .16 + .018, 1, 1, .5);
  }
  head.position.set(0, jo ? .84 : .86, .06); g.add(head); sculpt(head, p0);
  for (const s of [-1, 1]) { const o = ball(head, .165, k, s * .6, .47, -.03, .42, 1.12, .8); o.rotation.y = s * -.5; ball(head, .11, SKIN('#' + new T.Color(p0.skin).lerp(new T.Color('#a23a24'), .4).getHexString()), s * .645, .475, .03, .4, 1.1, .7); }
  const lidC = SKIN('#' + new T.Color(p0.skin).multiplyScalar(.86).getHexString()), th = p.lid ? Math.min(1.42, p.lid + .22) : 1.08;
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .215, .56, .39); e.rotation.y = s * .12; head.add(e); ball(e, .115, EYE, 0, 0, 0); ball(e, .058, GLASS(p.style === 'vitor' ? '#6b4526' : '#3b2114'), 0, -.008, .074, 1, 1, .8); ball(e, .031, GLASS('#080505'), 0, -.008, .1, 1, 1, .7); ball(e, .011, glow('#fff3dc', 1.6), -.022, .022, .124).castShadow = false;
    add(e, new T.SphereGeometry(.127, 24, 14, 0, 7, 0, th), lidC); add(e, new T.SphereGeometry(.124, 24, 10, 0, 7, 2.2, 1), lidC); const l = add(e, new T.TorusGeometry(.127 * Math.sin(th), f ? .012 : .007, 6, 32), '#1c100c', 0, .127 * Math.cos(th), 0); l.rotation.x = Math.PI / 2; return e; });
  const bw = p.style === 'fernanda' || p.style === 'raissa' || p.style === 'ana' ? .036 : .06;
  const brows = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .23, .76, .52); head.add(b); const t = (x0, x1, w) => add(b, loft([[x0, .004, .01], [x0 + .03, w, .024], [(x0 + x1) / 2, w, .026], [x1 - .06, w * .7, .022], [x1, .004, .01]], 2, 10, 14), h).rotation.set(0, s * .28, s > 0 ? -Math.PI / 2 - .12 : Math.PI / 2 + .12, 'YXZ'); if (p.style === 'matheus' && s < 0) { t(-.13, .06, bw * .5); t(.085, .15, bw * .42); } else t(-.13, .16, bw * .5 * (p.style === 'miguel' ? 1.25 : 1)); return b; });
  let mouth;
  if (p.smile) { // sorriso aberto, com os dentes em cima
    mouth = new T.Group(); mouth.position.set(0, .225, .488); head.add(mouth); const w = .165 * p.smile, half = (r, d) => { const s = new T.Shape(); s.moveTo(-r, 0); s.quadraticCurveTo(0, -.045, r, 0); s.bezierCurveTo(r * .85, -d, -r * .85, -d, -r, 0); return new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 3 }); };
    add(mouth, half(w, .17), p.style === 'ana' || p.style === 'raissa' ? '#9c3a42' : '#96493d'); add(mouth, half(w * .84, .105), phys('#fbf3e2', { roughness: .25, clearcoat: .8 }), 0, -.014, .018); { const c = SKIN(f ? '#a8434a' : p.style === 'matheus' ? '#b9685c' : '#9f5b4a'), k = p.style === 'matheus' ? 1.5 : p.style === 'ana' ? 1.2 : 1; add(mouth, new T.TubeGeometry(new T.CatmullRomCurve3([-1, -.6, 0, .6, 1].map(u => new T.Vector3(u * w * .98, -.135 + .13 * Math.abs(u) ** 2.4, .045 - Math.abs(u) * .02))), 24, .021 * k, 8), c); }
  } else { mouth = new T.Group(); mouth.position.set(0, .185, .515); mouth.scale.setScalar(f ? 1.2 : 1.1); head.add(mouth); const c = SKIN(f ? '#a53f45' : '#a8604f'); for (const q of [-1, 1]) ball(mouth, .075, c, q * .05, .02, 0, 1.15, .36, .45).rotation.z = q * -.12; ball(mouth, .1, c, 0, -.022, 0, 1.12, .38, .48); }
  HAIR[p.style](g, head, h); head.scale.set(...ROSTO[p.style].esc);
  // sentados na cadeira: coxas para a frente, canelas até o chão
  const legs = new T.Group(), W = jo ? 1.35 : 1; legs.position.y = -.78; const seat = new T.Group(); seat.position.set(0, -.24, 0); if (jo) seat.scale.set(1.3, 1, 1.1); chair(seat); legs.add(seat); g.add(legs);
  for (const s of [-1, 1]) {
    const t = new T.Group(); t.position.set(s * .23 * W, -.86, .1); t.rotation.set(-1.62, 0, s * .1); g.add(t); limb(t, .2 * W, .15 * W, .86, p.calca, .19 * W); if (p.saia) limb(t, .23, .22, .55, p.calca, .24);
    const c = new T.Group(); c.position.set(s * .32 * W, -.1, 1.02); legs.add(c); limb(c, p.curta ? .125 * W : .16, p.curta ? .075 * W : .12, 1.2, p.curta ? k : p.calca, p.curta ? .12 * W : .15);
    box(legs, .23, .16, .52, p.pe, s * .32 * W, -1.4, 1.14, .075); box(legs, .25, .05, .55, '#e9e2d2', s * .32 * W, -1.49, 1.14, .022);
  }
  // braço, antebraço e mão de verdade; o cotovelo dobra
  const nail = SKIN('#' + new T.Color(p0.skin).lerp(new T.Color('#ffd9c4'), .3).getHexString());
  for (const s of [-1, 1]) {
    const a = new T.Group(), el = new T.Group(), hd = new T.Group(), w = jo ? 1.35 : f ? .82 : 1, sh = R[f ? 5 : jo ? 4 : 4][1]; a.position.set(s * (sh - .09), jo ? .4 : f ? .36 : .4, 0); g.add(a); a.add(el); el.position.y = -.6; el.add(hd); hd.position.y = -.6;
    limb(a, .135 * w, .095 * w, .6, k, .12 * w); limb(el, .098 * w, .066 * w, .56, k, .1 * w);
    if (!p.bare && !p.um) { const m = add(a, loft([[-.36, .15 * w + .012, .15 * w + .012], [-.35, .165 * w + .012, .165 * w + .012], [-.18, .16 * w + .012, .165 * w + .012], [-.03, .155 * w + .012, .165 * w + .012], [.1 * w + .03, .12 * w, .13 * w], [.16 * w + .03, .01, .01]], 2, 22, 16), p.shirt); m.castShadow = true; }
    ball(hd, .1 * Math.sqrt(w), k, 0, -.05, 0, .98, 1.12, .55); for (let i = 0; i < 4; i++) { const d = new T.Group(); d.position.set((i - 1.5) * .046, -.13, 0); d.rotation.set(.35 + i * .05, 0, (i - 1.5) * .09); hd.add(d); limb(d, .026, .024, .07, k); const e = new T.Group(); e.position.y = -.075; e.rotation.x = .55; d.add(e); limb(e, .024, .02, .055, k); ball(e, .016, nail, 0, -.06, -.014, .9, 1.2, .5); } const th = new T.Group(); th.position.set(-s * .085, -.03, .01); th.rotation.set(.3, 0, -s * .75); hd.add(th); limb(th, .031, .025, .085, k); hd.rotation.set(.05, s * -.25, 0); hd.scale.setScalar(f ? 1.12 : 1.32);
    el.rotation.order = 'YXZ'; a.userData = { el, s }; arms.push(a);
  }
  g.userData = { p: p0, legs, head, arms, eyes, brows, mouth, torso, t: Math.random() * 9, blink: 2, act: null, mood: 0, talk: 0, fold: 0, look: 0 };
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
      case 'barba': to(-2.3 + s * .05, 0, -.62); hx += .06 * w; break;
      case 'colar': to(-1.75, 0, -.95 + s * .05); hx += .16 * w; break;
      case 'batuca': R[0] += Math.max(0, s) * -.35 * w; L[0] += Math.max(0, -s) * -.35 * w; hz += s * .05 * w; break;
      case 'amendoim': to(-2.35 + Math.sin(k * 25) * .3, 0, -.6); mh = 1 + 2 * w * Math.abs(s); break;
      case 'tampinha': R[2] += Math.cos(u.t * 13) * .16 * w; R[0] += Math.sin(u.t * 13) * .12 * w; hx += .3 * w; break;
      case 'assobia': hx -= .42 * w; mw = 1 - .65 * w; mh = 1 + 1.6 * w; hz += Math.sin(u.t * 6) * .09 * w; break;
      case 'coca': to(-3.05 + s * .08, 0, -.12); hz += .16 * w; break;
      case 'mesa': R[0] += .55 * w; hx += .22 * w; hy += .3 * Math.sin(u.t * 9) * w; break;
      case 'aposta': R[0] += -.3 * w; break;
      case 'festa': if (u.p.style === 'joao') { to(-2.3, 0, -.5 + s * .05); hx -= .3 * w; hz += .16 * w; mh = 1 + 2 * w; break; } R = [-1.22 - 1.7 * w, 0, -.32 + .6 * w]; L = [-1.22 - 1.7 * w, 0, .32 - .6 * w]; g.position.y = u.y + Math.abs(Math.sin(u.t * 9)) * .13 * w; mh = 1 + 3 * w; break;
      case 'triste': hx += .5 * w; break;
    }
    if (a.k >= 1) { u.act = null; g.position.y = u.y || 0; }
  }
  if (u.talk > 0) { u.talk -= dt; mh = 1 + 2.4 * Math.abs(Math.sin(u.t * 15)); }
  hx += u.fold * .1;
  head.rotation.set(hx, hy, hz); 
  const up = u.act?.n === 'festa' && u.p.style !== 'joao' ? Math.min(1, Math.sin(Math.PI * Math.min(1, u.act.k)) * 2.2) : 0;
  [L, R].forEach((q, i) => { const a = arms[i], s = a.userData.s, k = -1.22 - q[0]; a.rotation.set(-.52 - k * (up ? 1.25 : .42), 0, s * (-.02 + up * .25) + (s > 0 ? 1 : -1) * Math.max(-.3, Math.min(.3, (Math.abs(q[2]) - .32) * -.5))); a.userData.el.rotation.set(-1.2 - k * (up ? -.45 : .95) , s * (-.42 + up * .4), 0); }); mouth.scale.set(mw, u.p.smile ? 1 + (mh - 1) * .3 : mh, 1);
  g.rotation.x = -.13 * u.fold;
  u.blink -= dt; const b = u.blink < .12 ? .1 : 1; if (u.blink < 0) u.blink = 2 + Math.random() * 3;
  for (const e of eyes) e.scale.y = b * (u.fold ? .65 : 1);
  brows[0].rotation.z = -u.mood * .3; brows[1].rotation.z = u.mood * .3; brows.forEach(x => x.position.y = .76 + (u.mood < 0 ? .06 : 0));
}

// ---------- boteco de esquina, aberto para a rua ----------
function bar(sc) {
  const g = new T.Group(); sc.add(g); const F = -2.3, Z = -6.4, X = -4.6; // X = lado aberto
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0, 'YXZ'); p.receiveShadow = true; g.add(p); return p; };
  const off = m => { m.castShadow = false; return m; };
  const claro = (m, k) => { m.emissive.set('#fff'); m.emissiveMap = m.map; m.emissiveIntensity = k; return m; }; // parede ao sol, clara mesmo na sombra
  // piso de caquinho
  const caco = (w, only) => (c) => { const r = dice(17), n = 13, s = w / n, P = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) P.push([x, y].map(v => (v % n ? v + (r() - .5) * .75 : v) * s)); c.fillStyle = only ? '#000' : '#9c8a70'; c.fillRect(0, 0, w, w); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = [P[y * (n + 1) + x], P[y * (n + 1) + x + 1], P[(y + 1) * (n + 1) + x + 1], P[(y + 1) * (n + 1) + x]], a = r(), m = [0, 1].map(i => q.reduce((t, p) => t + p[i], 0) / 4); c.fillStyle = only ? '#aaa' : a < .72 ? ['#9c3a26', '#a8432b', '#8d3220'][r() * 3 | 0] : a < .88 ? '#c99a3c' : '#2f2522'; c.beginPath(); q.forEach((p, i) => { const u = p.map((v, j) => v + (m[j] - v) * .1); i ? c.lineTo(...u) : c.moveTo(...u); }); c.fill(); } };
  plane(15, 18, phys('#fff', { roughness: .5, clearcoat: .4, clearcoatRoughness: .3, map: tex(512, 512, caco(512), [5, 6]), bumpMap: bump(512, caco(512, 1), [5, 6]), bumpScale: 1.5 }), X + 7.5, F, 1, 0, -Math.PI / 2);
  const tile = rep => phys('#fff', { roughness: .35, clearcoat: .6, clearcoatRoughness: .2, bumpMap: bump(256, (c, w) => { c.fillStyle = '#999'; c.fillRect(0, 0, w, w); c.strokeStyle = '#000'; c.lineWidth = 8; c.strokeRect(0, 0, w, w); }, rep), bumpScale: 2, map: tex(256, 256, (c, w) => { c.fillStyle = '#e6dfc8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#2d5f86'; c.fillStyle = '#2d5f86'; c.lineWidth = 11; for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { c.beginPath(); c.arc(x, y, 74, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 30, 0, 7); c.fill(); } c.beginPath(); c.moveTo(w / 2, 88); c.lineTo(168, w / 2); c.lineTo(w / 2, 168); c.lineTo(88, w / 2); c.fill(); c.lineWidth = 5; c.strokeStyle = '#9d9276'; c.strokeRect(0, 0, w, w); }, rep) });
  // parede descascada: reboco verde, manchas e tijolo aparecendo
  const wall = rep => mat('#fff', { roughness: .95, bumpMap: bump(256, speck(2600, .14, 7), [6, 3]), bumpScale: 2, map: tex(1024, 512, (c, w, h) => { const r = dice(29); c.fillStyle = '#2c7a62'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 120, G = c.createRadialGradient(x, y, 0, x, y, q); const k = r() < .5 ? '20,40,30' : '150,170,110'; G.addColorStop(0, `rgba(${k},.16)`); G.addColorStop(1, `rgba(${k},0)`); c.fillStyle = G; c.fillRect(x - q, y - q, q * 2, q * 2); } for (let k = 0; k < 5; k++) { const x = r() * w, y = r() * h, pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = 18 + r() * 34; pts.push([x + Math.cos(a) * q * 1.6, y + Math.sin(a) * q]); } c.save(); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = '#c9b48c'; c.fill(); c.clip(); for (let yy = -60; yy < 60; yy += 15) for (let xx = -90; xx < 90; xx += 34) { c.fillStyle = ['#a4532f', '#b0603a', '#94492a'][r() * 3 | 0]; c.fillRect(x + xx + (yy / 15 & 1) * 17, y + yy, 31, 12); } c.restore(); } }, rep) });
  plane(14.2, 3.1, tile([16.7, 3.65]), X + 7.1, F + 1.55, Z); plane(14.2, 6, wall([1, 1]), X + 7.1, F + 6.1, Z); off(box(g, 14.2, .14, .12, '#d9a321', X + 7.1, F + 3.14, Z + .05, .03));
  plane(18, 3.1, tile([21, 3.65]), 9.6, F + 1.55, 2, -Math.PI / 2); plane(18, 6, wall([1.2, 1]), 9.6, F + 6.1, 2, -Math.PI / 2);
  // teto de ripas, viga e porta de enrolar
  const rip = wood('#6a4327'), teto = plane(14.6, 9.6, rip, X + 7.2, F + 7.5, Z + 4.8, 0, Math.PI / 2); teto.castShadow = true; for (let i = 0; i < 4; i++) off(box(g, 14.4, .22, .2, wood('#573419'), X + 7.2, F + 7.38, Z + .8 + i * 2.1, .03));
  const ferro = mat('#8b8f86', { metalness: .6, roughness: .5 }); box(g, .5, .75, 9.4, mat('#c98a2a', { roughness: .8 }), X, F + 7.05, Z + 4.7, .04); const rolo = cyl(g, .32, .32, 9.2, ferro, X + .1, F + 6.55, Z + 4.7, 24); rolo.rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) box(g, .05, .13, 9.1, ferro, X + .1, F + 6.2 - i * .14, Z + 4.7, .02);
  box(g, .55, 7, .55, mat('#c98a2a', { roughness: .85 }), X, F + 3.5, Z + .2, .05); box(g, .6, 1.2, .6, '#7e2a1c', X, F + .6, Z + .2, .04);
  // rua
  const pav = plane(3, 90, mat('#fff', { map: tex(256, 256, (c, w) => { c.fillStyle = '#a89a80'; c.fillRect(0, 0, w, w); speck(500, .06, 6)(c, w); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#cbb48c'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#6c604c'; c.lineWidth = 4; c.strokeRect(0, 0, w, w); }, [2, 60]) }), X - 1.5, F - .02, -30, 0, -Math.PI / 2); claro(pav.material, .25);
  box(g, .22, .24, 90, '#c9bb9c', X - 3.05, F - .12, -30, .03); plane(9, 100, mat('#fff', { roughness: .95, emissive: '#3a2c1c', map: tex(256, 256, (c, w) => { c.fillStyle = '#6b6357'; c.fillRect(0, 0, w, w); const r = dice(3); for (let i = 0; i < 1600; i++) { c.fillStyle = r() < .5 ? 'rgba(30,26,22,.25)' : 'rgba(200,180,140,.18)'; c.fillRect(r() * w, r() * w, 3, 3); } }, [4, 40]) }), X - 7.6, F - .22, -30, 0, -Math.PI / 2); box(g, 2.6, .22, 90, '#b9a988', X - 13.3, F - .12, -30, .03);
  const fach = (cor, bar, o) => claro(mat('#fff', { roughness: .92, map: tex(512, 512, (c, w) => { const r = dice(o.length * 91 + 5); c.fillStyle = cor; c.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { const x = r() * w, q = 12 + r() * 40, y = r() * w; const G = c.createLinearGradient(0, y, 0, y + q * 4); G.addColorStop(0, 'rgba(60,35,15,.2)'); G.addColorStop(1, 'rgba(60,35,15,0)'); c.fillStyle = G; c.fillRect(x, y, q, q * 4); } c.fillStyle = bar; c.fillRect(0, 440, w, 72); const jan = (x, y, a, b) => { c.fillStyle = '#f0dfb8'; c.fillRect(x - 8, y - 8, a + 16, b + 16); c.fillStyle = '#2b3a3a'; c.fillRect(x, y, a, b); c.strokeStyle = '#d9c391'; c.lineWidth = 5; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x + a * i / 5, y); c.lineTo(x + a * i / 5, y + b); c.stroke(); } }; jan(60, 70, 120, 110); jan(320, 70, 120, 110); if (o === 'loja') { c.fillStyle = '#7c7a70'; c.fillRect(50, 270, 250, 242); c.strokeStyle = '#5a584f'; c.lineWidth = 4; for (let y = 280; y < 512; y += 14) { c.beginPath(); c.moveTo(50, y); c.lineTo(300, y); c.stroke(); } c.fillStyle = '#4a2c1a'; c.fillRect(360, 300, 100, 212); } else { jan(70, 280, 140, 110); c.fillStyle = '#56321c'; c.fillRect(310, 280, 120, 232); } }) }), .8);
  [['#d98a5c', '#8c3b26', 'loja', 6.4, 7], ['#e3c071', '#5c7a63', 'casa', 5.4, 5.2], ['#7fa394', '#3f5c56', 'loja', 7, 8.6], ['#d9b48c', '#7d4a34', 'casa', 6, 6], ['#c7674a', '#5a2c22', 'loja', 6.6, 7.6], ['#e8d3a0', '#80613c', 'casa', 7, 9.5], ['#9db08a', '#4f5f45', 'loja', 8, 7]].reduce((z, [a, b, o, w, h], i) => { const q = mat(a, { roughness: .95 }), m = new T.Mesh(new T.BoxGeometry(7, h, w), [fach(a, b, o), q, q, q, q, q]); m.position.set(X - 18, F + h / 2, z - w / 2); g.add(m); off(box(g, 7.3, .3, w + .2, '#c9a878', X - 18, F + h, z - w / 2, .04)); if (o === 'loja') { const t = off(box(g, 1.7, .08, w * .55, i ? '#2c6b8c' : '#e0b23a', X - 13.8, F + 3.7, z - w * .32, .02)); t.rotation.z = .28; } return z - w - .1; }, 6);
  // o fim da rua, postes, fios e árvores
  off(box(g, 30, 12, 2, mat('#c99d6a'), X - 9, F + 5, -58, .1)); const fio = (y, o) => { const l = []; for (let z = 8; z > -50; z -= 1) l.push(new T.Vector3(X - 11.9 + o, F + y - Math.sin(((8 - z) % 14.5) / 14.5 * Math.PI) * .55, z)); off(add(g, new T.TubeGeometry(new T.CatmullRomCurve3(l), 120, .025, 4), '#2a211a')); }; fio(8.2, 0); fio(8.6, .4); fio(8.6, -.4);
  for (let i = 0; i < 4; i++) { const z = 8 - i * 14.5; off(cyl(g, .13, .18, 9.4, '#8f8069', X - 11.9, F + 4.7, z, 10)); off(box(g, 1.3, .12, .12, '#5b4630', X - 11.9, F + 8.6, z, .02)); off(cyl(g, .28, .28, .7, '#7d8078', X - 11.6, F + 7.6, z, 14)); }
  const folha = ['#6f8a3a', '#86993f', '#566f30'].map(c => mat(c, { roughness: .95 })), r = dice(41); for (const [x, z, k] of [[X - 12.4, -13, 1], [X - 2.2, -17, 1.2], [X - 12.6, -30, 1.3]]) { off(cyl(g, .16 * k, .26 * k, 3.6 * k, '#5a3b22', x, F + 1.8 * k, z, 9)); for (let i = 0; i < 16; i++) off(add(g, new T.IcosahedronGeometry((.7 + r() * .6) * k, 1), folha[i % 3], x + (r() - .5) * 3 * k, F + (3.7 + r() * 1.7) * k, z + (r() - .5) * 3 * k)); }
  // placa do bar pintada à mão
  const sign = off(plane(4.6, 1.44, mat('#fff', { roughness: .7, map: tex(1120, 350, (c, w, h) => { c.fillStyle = '#e8b52c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b02a1c'; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40); c.textAlign = 'center'; c.font = '148px ' + HAND; c.fillStyle = '#12406f'; c.fillText('Papo Cabeça', w / 2 + 7, 203); c.fillStyle = '#b02a1c'; c.fillText('Papo Cabeça', w / 2, 196); c.fillStyle = '#12406f'; c.font = '700 50px ' + BODY; c.fillText('bar, petisco e carteado', w / 2, 282); c.globalCompositeOperation = 'destination-out'; c.globalCompositeOperation = 'source-over'; const q = dice(8); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(90,60,25,.22)'; c.fillRect(q() * w, q() * h, 1 + q() * 22, 1 + q() * 3); } }) }), 1.2, F + 4.85, Z + .16)); off(box(g, 4.75, 1.58, .12, wood('#5a2c18'), 1.2, F + 4.85, Z + .07, .04));
  const lousa = (w, h, lines, x, y, fs) => { off(box(g, w + .14, h + .14, .1, wood('#5a2c18'), x, y, Z + .08, .03)); plane(w, h, mat('#fff', { roughness: .95, map: tex(w * 200, h * 200, (c, W, H) => { c.fillStyle = '#1d2b26'; c.fillRect(0, 0, W, H); speck(300, .05, 30)(Object.assign(c, {}), 1) ; c.fillStyle = '#1d2b26'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2ead2'; c.textAlign = 'center'; lines.forEach((l, i) => { c.font = (i ? '600 ' + fs * .8 + 'px ' + BODY : fs + 'px ' + HAND); c.fillText(l, W / 2, H * (i + .85) / (lines.length + .3)); }); }) }), x, y, Z + .15); }; lousa(1.7, 1.75, ['Cardápio', 'Pastel de vento  7', 'Torresmo  18', 'Caldinho  12', 'Água da casa  0'], -3, F + 4.55, 40);
  // balcão, estufa e prateleiras
  box(g, 6.4, 2.1, 1.1, wood('#7c4020'), 6.2, F + 1.05, Z + 1.5, .05); box(g, 6.7, .14, 1.35, phys('#e3d9c2', { roughness: .3, clearcoat: .7, clearcoatRoughness: .2 }), 6.2, F + 2.15, Z + 1.5, .05); for (let i = 0; i < 6; i++) box(g, .9, 1.6, .05, wood('#9a5328'), 3.6 + i * 1.04, F + 1.05, Z + 2.06, .02);
  const vid = new T.MeshStandardMaterial({ color: '#fff0d0', transparent: true, opacity: .2, roughness: .05 }); off(box(g, 2.2, .85, .8, vid, 4.6, F + 2.66, Z + 1.5, .04)); off(box(g, 2.2, .08, .82, ferro, 4.6, F + 3.1, Z + 1.5, .02)); for (let i = 0; i < 9; i++) add(g, new T.ConeGeometry(.14, .3, 12), '#c97d2c', 3.8 + (i % 5) * .42, F + 2.38, Z + (i < 5 ? 1.65 : 1.35));
  const cols = ['#3c7a3c', '#7a4018', '#c79a2e', '#9c2c20', '#d9cfae', '#2c5f78']; for (const y of [3.5, 4.55]) { box(g, 3.4, .08, .42, wood('#7a4424'), 6.6, F + y, Z + .25, .02); for (let i = 0; i < 11; i++) { const c = GLASS(cols[(i * 5 + y * 2 | 0) % 6]); cyl(g, .1, .1, .5, c, 5.05 + i * .31, F + y + .3, Z + .25, 14); cyl(g, .035, .06, .22, c, 5.05 + i * .31, F + y + .64, Z + .25, 10); } }
  // geladeira antiga
  const gel = phys('#b8321f', { roughness: .35, clearcoat: .8, clearcoatRoughness: .15 }); box(g, 1.7, 3.7, 1, gel, -1.15, F + 1.9, Z + .75, .14); plane(1.32, 2.5, glow('#ffe9b8', .95), -1.15, F + 2.05, Z + 1.262); for (let q = 0; q < 4; q++) { off(box(g, 1.32, .04, .05, ferro, -1.15, F + .92 + q * .62, Z + 1.28, .01)); for (let i = 0; i < 5; i++) { const c = GLASS(cols[(q * 2 + i) % 6]); cyl(g, .085, .085, .32, c, -1.65 + i * .25, F + 1.11 + q * .62, Z + 1.32, 12); cyl(g, .03, .05, .13, c, -1.65 + i * .25, F + 1.33 + q * .62, Z + 1.32, 8); } } for (const q of [-1, 1]) off(box(g, .1, 2.7, .1, gel, -1.15 + q * .72, F + 2.05, Z + 1.32, .03)); for (let i = 0; i < 5; i++) off(box(g, 1.2, .04, .04, '#5e150c', -1.15, F + .22 + i * .1, Z + 1.27, .01));
  // varal de lâmpadas e cadeira vazia do lado da rua
  const lf = []; for (let i = 0; i <= 90; i++) { const x = X + .3 + i / 90 * 13.6; lf.push(new T.Vector3(x, F + 6.9 - Math.sin((x - X) % 3.4 / 3.4 * Math.PI) * .45, -3.4)); } const lamp = glow('#ffcf80', 6), sock = mat('#20140f'); off(add(g, new T.TubeGeometry(new T.CatmullRomCurve3(lf), 200, .014, 5), sock)); for (let i = 4; i < 90; i += 6) { const p = lf[i]; off(cyl(g, .03, .036, .09, sock, p.x, p.y - .04, p.z, 8)); off(ball(g, .075, lamp, p.x, p.y - .15, p.z, 1, 1.2, 1)); }
  const vazia = new T.Group(); vazia.position.set(-6.1, F + 1.32, -3.4); vazia.rotation.y = 1.1; chair(vazia); g.add(vazia);
  // faixas de sol na poeira do ar
  const raio = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float t; void main(){ float e = smoothstep(0., .3, v.y) * smoothstep(1., .7, v.y) * (1. - v.x) * smoothstep(0., .1, v.x); float s = .65 + .35 * sin(v.y * 23. + sin(v.y * 9. + t * .2) * 2.); gl_FragColor = vec4(vec3(1., .58, .22) * e * s * .05, 1.); }' });
  for (const z of [-5.4, -4, -2.7]) { const q = new T.BufferGeometry(), a = [X, F + 6.1], b = [X, F + 1.2], d = [12, -4.1]; q.setAttribute('position', new T.Float32BufferAttribute([a[0], a[1], z, b[0], b[1], z, a[0] + d[0], a[1] + d[1], z, b[0] + d[0], b[1] + d[1], z], 3)); q.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0], 2)); q.setIndex([0, 1, 2, 2, 1, 3]); const m = new T.Mesh(q, raio); m.renderOrder = 5; m.userData.ar = true; g.add(m); }
  const po = new T.BufferGeometry(), pp = [], pr = dice(77); for (let i = 0; i < 130; i++) pp.push(X + pr() * 9, F + 1 + pr() * 5, -5 + pr() * 7); po.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); const poeira = new T.Points(po, new T.PointsMaterial({ color: new T.Color('#ffc987').multiplyScalar(1.6), size: .028, transparent: true, opacity: .55, depthWrite: false })); g.add(poeira);
  // caramelo dormindo
  const d = new T.Group(); d.position.set(4.6, F, -3.2); d.rotation.y = -.5; g.add(d); const cc = mat('#b87432', { roughness: .9 });
  ball(d, .5, cc, 0, .3, 0, 1.4, .62, .9); ball(d, .3, cc, .72, .28, .2, 1, .85, .9); ball(d, .15, '#dcb27c', .98, .22, .28); ball(d, .055, '#231712', 1.12, .25, .3); box(d, .1, .26, .2, '#8a5522', .68, .36, .46, .05); const tail = box(d, .5, .1, .1, cc, -.8, .2, .3, .05); tail.rotation.y = .6;
  return { dog: d, raio, poeira };
}

// sala de luzes invisível: é ela que aparece nos reflexos do vidro, do metal e do verniz
function room(R) {
  const s = new T.Scene(), p = new T.PMREMGenerator(R), b = (c, k, w, h, d, x, y, z, side) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: side || T.FrontSide })); m.position.set(x, y, z); s.add(m); };
  b('#5b4636', .55, 20, 12, 20, 0, 2, 0, T.BackSide); b('#ffe2b0', 14, 4, .2, 3, -2, 7.6, 2); b('#ffcf90', 6, .2, 3, 5, 9.6, 3, 2); b('#ffb060', 9, .2, 7, 12, -9.7, 2, 0); b('#ff6a3a', 4, 6, .5, .2, 0, 4, -9.6); b('#b8412f', .5, 19, .2, 19, 0, -3.8, 0);
  const t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
export function createScene(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.12;
  const post = createPost(R); let q = post.ok ? 3 : 0; try { q = Math.min(q, +(localStorage['papo.q'] ?? 3)); } catch { /* sem armazenamento */ } if (self.PAPO_Q != null) q = self.PAPO_Q;
  const sc = new T.Scene(); sc.background = tex(8, 256, (c, w, h) => { const k = c.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#8fb0a6'); k.addColorStop(.45, '#f0cf8c'); k.addColorStop(1, '#f7ab54'); c.fillStyle = k; c.fillRect(0, 0, w, h); }); sc.environment = room(R); sc.environmentIntensity = .34;
  const cam = new T.PerspectiveCamera(46, 1, .6, 120);
  // sol baixo entrando pela rua, céu quente e um rebatido frio do fundo do bar
  sc.fog = new T.Fog('#eeb068', 15, 95);
  sc.add(new T.HemisphereLight('#ffe6c6', '#7a4a30', .85));
  const key = new T.DirectionalLight('#ffc27a', 6.4); key.position.set(-14, 4.9, 5.2); key.target.position.set(0, 0, -1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -7, near: 1, far: 34 }); sc.add(key, key.target);
  const rimL = new T.DirectionalLight('#8cc0c4', 1.0); rimL.position.set(7, 4, 3); sc.add(rimL);
  for (const [c, k, x, y, z] of [['#ffc07a', 9, 1, 3.4, -3.4], ['#ffb070', 9, 5.5, 2.4, -4.2], ['#ffd2a0', 15, -1.5, 2.6, 4.8]]) { const l = new T.PointLight(c, k, 11, 1.8); l.position.set(x, y, z); sc.add(l); }
  const env = bar(sc);
  const G = new T.Group(); sc.add(G);
  // mesa amarela de metal
  const table = new T.Group(); G.add(table);
  const top = cyl(table, 1, 1, .12, phys('#fff', { roughness: .38, clearcoat: .9, clearcoatRoughness: .16, map: tex(1024, 1024, (c, w) => { c.fillStyle = '#ffb400'; c.fillRect(0, 0, w, w); c.strokeStyle = '#c0231a'; c.lineWidth = 15; c.beginPath(); c.arc(w / 2, w / 2, w * .455, 0, 7); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#e08f00'; c.font = '118px ' + HAND; c.fillText('Papo Cabeça', w / 2, w * .3); }) }), 0, -.06, 0, 64); top.rotation.y = Math.PI / 2;
  const rim = new T.Mesh(new T.TorusGeometry(1, .035, 12, 96), mat('#d9dee2', { metalness: .9, roughness: .25 })); rim.rotation.x = Math.PI / 2; rim.position.y = -.05; table.add(rim);
  const FERRO = mat('#a9b0b5', { metalness: .85, roughness: .32 }); cyl(G, .16, .16, 2.1, FERRO, 0, -1.2, 0, 32); cyl(G, .9, 1, .1, FERRO, 0, -2.24, 0, 48);
  const CHOPP = phys('#f5ad1c', { transparent: true, opacity: .9, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, emissive: '#7a3c00', emissiveIntensity: .35, envMapIntensity: 1.6 });
  const props = new T.Group(), play = new T.Group(); G.add(props, play);
  const S = { seats: [], rx: 2.9, rz: 2.2, board: [], hole: {}, bets: {}, pot: null, ui: 200, portrait: false, pad: 0, onframe: null };
  const v = new T.Vector3();
  const lemon = new T.Group(); cyl(lemon, .15, .15, .07, '#3f9d3a', 0, .035, 0, 24); cyl(lemon, .125, .125, .075, '#d6ec8a', 0, .036, 0, 24); for (let i = 0; i < 3; i++) box(lemon, .24, .004, .012, '#f6ffd9', 0, .076, 0, .001).rotation.y = i * Math.PI / 3; lemon.visible = false; G.add(lemon);

  // lugar: ângulo 0 = de frente para quem joga; 180 = quem joga
  const at = (a, r, y = 0) => new T.Vector3(Math.sin(a) * S.rx * r, y, -Math.cos(a) * S.rz * r);
  const angle = i => i < 0 || !S.seats[i] ? Math.PI : S.seats[i].a;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    R.setPixelRatio(Math.min(devicePixelRatio, q > 2 ? 2 : q > 0 ? 1.5 : 1.25)); R.setSize(w, h, false); if (q) post.size(canvas.width, canvas.height); const ui = S.pad ? S.ui : S.ui * (S.portrait ? .56 : .66), vis = Math.max(.3, (h - ui - S.pad) / h), asp = w / (h * vis);
    S.portrait = asp < 1.15; S.rx = S.portrait ? 2.05 : 3; S.rz = S.portrait ? 2.65 : 2.15;
    table.scale.set(S.rx, 1, S.rz);
    const n = S.seats.length, sp = [0, 0, .62, .95, 1.25, 1.55, 1.75][n] || 0;
    S.seats.forEach((s, i) => {
      s.a = n > 1 ? -sp + 2 * sp * i / (n - 1) : 0;
      const p = at(s.a, 1); const d = Math.hypot(p.x, p.z); p.multiplyScalar((d + (s.g.userData.p.largo ? .72 : .52)) / d);
      s.g.position.set(p.x, 0, p.z); s.g.userData.y = 0; s.g.rotation.order = 'YXZ'; s.g.rotation.y = Math.atan2(-p.x, -p.z + (S.portrait ? 1.2 : 1.6)); const z = S.portrait ? .84 : 1; s.g.scale.setScalar(z); s.g.userData.legs.scale.y = (2.3 / z - .78) / 1.52; // os pés chegam ao chão
    });
    props.clear();
    S.seats.forEach((s, i) => { if (S.portrait && Math.abs(s.a) > 1.5) return; const p = at(s.a + (s.a < 0 ? -1 : 1) * .22, .86); const gl = new T.Group(); gl.position.copy(p); cyl(gl, .1, .075, .26, CHOPP, 0, .13, 0, 24); cyl(gl, .102, .1, .06, '#fffbe8', 0, .28, 0, 24); props.add(gl); });
    const bt = (x, z) => { const b = new T.Group(); b.position.set(x * S.rx, 0, z * S.rz); cyl(b, .13, .13, .5, GLASS('#6b320c'), 0, .25, 0, 28); cyl(b, .05, .13, .22, GLASS('#6b320c'), 0, .6, 0, 28); cyl(b, .05, .05, .18, GLASS('#6b320c'), 0, .79, 0, 20); cyl(b, .134, .134, .22, '#fff4d6', 0, .26, 0, 28); cyl(b, .1355, .1355, .07, '#c62d22', 0, .26, 0, 28); props.add(b); };
    bt(-.42, -.6); if (!S.portrait) bt(-.52, -.52);
    const pr = new T.Group(); pr.position.set(.46 * S.rx, 0, -.58 * S.rz); cyl(pr, .3, .2, .08, '#f4f1e6', 0, .04, 0, 24); for (let i = 0; i < 16; i++) ball(pr, .05, '#c98b45', Math.cos(i * 2.4) * .05 * Math.sqrt(i), .1, Math.sin(i * 2.4) * .05 * Math.sqrt(i), 1.4, 1, 1); props.add(pr);
    // câmera: cabe a mesa inteira com as cabeças
    const fov = cam.fov * Math.PI / 180, need = S.rx + (S.portrait ? 1.2 : .72) - (S.pad ? .5 : 0);
    const dir = new T.Vector3(S.pad ? .1 : .05, S.portrait ? .36 : .25, 1).normalize(), look = new T.Vector3(0, S.portrait ? .45 : .66, S.portrait ? -.1 : -.3);
    const dist = Math.max(S.pad ? 5.6 : S.portrait ? 7.2 : 6.3, need / (Math.tan(fov / 2) * asp)) / vis;
    cam.aspect = w / h; S.cam = look.clone().addScaledVector(dir, dist * 1.02); S.look = look; cam.setViewOffset(w, h, 0, (ui - S.pad) / 2, w, h);
    cam.updateProjectionMatrix(); place();
  }
  const far = (i, o) => { const a = angle(i); return a < 0 ? a + o : a - o; }; // desvia para o fundo, longe das cartas da mesa
  const bz = () => S.portrait ? 1.12 : .82;
  const TILT = .62, bpos = i => new T.Vector3((i - 2) * .69, .02 + Math.sin(TILT) * .44, bz()); // apoiadas, viradas para quem joga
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
    board(cs, ms) { return Promise.all(cs.map((x, n) => { const i = S.board.length, c = card(x); c.position.set(0, .3, -S.rz * .6); c.rotation.z = Math.PI; play.add(c); S.board.push(c); return new Promise(r => setTimeout(() => move(c, bpos(i), ms, .7, [TILT, 0, 0]).then(r), n * ms * .45)); })); },
    glow(cards, all) { S.board.forEach((c, i) => { const on = !cards || cards.includes(all[i]); c.position.y = bpos(i).y + (on && cards ? .1 : 0); c.material = c.material.map((m, k) => k === 2 && !on ? (m.userData.dim ??= Object.assign(m.clone(), { color: new T.Color('#9b937e') })) : m); }); },
    bet(i, n, bb, ms) { if (S.bets[i]) play.remove(S.bets[i]); if (!n) { delete S.bets[i]; return; } const g = caps(n, bb); S.bets[i] = g; play.add(g); g.position.copy(i < 0 ? new T.Vector3(0, .1, S.rz + .8) : at(angle(i), .95, .1)); return move(g, betp(i), ms, .35); },
    async collect(pot, bb, ms) { const b = Object.values(S.bets); S.bets = {}; await Promise.all(b.map(g => move(g, potp(), ms, .2).then(() => play.remove(g)))); if (S.pot) play.remove(S.pot); S.pot = pot ? caps(pot, bb) : null; if (S.pot) { S.pot.position.copy(potp()); play.add(S.pot); } },
    async award(i, n, bb, ms) { const g = caps(n, bb); g.position.copy(potp()); play.add(g); if (S.pot) { play.remove(S.pot); S.pot = null; } await move(g, i < 0 ? new T.Vector3(0, .2, S.rz + 1.4) : at(angle(i), .95), ms, .6); play.remove(g); },
    act(i, n, d = 1.6) { const s = S.seats[i]; if (s) s.g.userData.act = { n, d, k: 0 }; },
    talk(i, d) { if (S.seats[i]) S.seats[i].g.userData.talk = d; },
    set(i, o) { if (S.seats[i]) Object.assign(S.seats[i].g.userData, o); },
    gone(i, now) { const g = S.seats[i].g; if (now) { g.visible = false; return; } return tween(700, k => { g.position.y = -2.6 * k * k; }).then(() => { g.visible = false; }); },
    lookAt(i) { S.seats.forEach((s, j) => { const u = s.g.userData, p = i < 0 ? new T.Vector3(0, 0, 5) : S.seats[i]?.g.position; if (!p || j === i) { u.lookTo = 0; return; } let a = Math.atan2(p.x - s.g.position.x, p.z - s.g.position.z) - s.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); u.lookTo = Math.max(-.75, Math.min(.75, a)) * .7; }); },
    screen(i, what) { if (what === 'bet') v.copy(betp(i)).setY(.35); else if (what === 'pot') v.copy(potp()).setY(.1); else { const g = S.seats[i].g; v.copy(g.position).setY(what === 'top' ? 1.95 * g.scale.x : .02); } v.project(cam); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; },
    portraits(list) {
      const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(224, 224, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.1;
      const s = new T.Scene(), k = new T.PerspectiveCamera(15.5, 1, .1, 30); s.environment = room(r); s.environmentIntensity = .5; s.add(new T.HemisphereLight('#fff', '#a65', .95)); const b = new T.DirectionalLight('#9ccaff', 1.6); b.position.set(4, 3, -4); s.add(b); const l = new T.DirectionalLight('#fff0da', 2.1); l.position.set(-2, 4, 5); s.add(l); k.position.set(.6, 1.4, 5.7); k.lookAt(0, 1.1, 0);
      const out = {}; for (const p of list) { const g = person(p); g.rotation.y = -.12; pose(g, 0); s.add(g); r.render(s, k); out[p.id] = c.toDataURL(); s.remove(g); } r.dispose(); r.forceContextLoss(); return out;
    },
  };
  let slow = 0, frames = 0, last = performance.now(), mx = 0, my = 0; const cur = new T.Vector3();
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  R.setAnimationLoop(now => {
    const real = Math.min(.4, (now - last) / 1000), dt = Math.min(.05, real); last = now;
    for (const w of tweens) { w.t += real * 1000; const k = Math.min(1, w.t / w.ms); w.fn(k); if (k >= 1) { tweens.delete(w); w.r(); } }
    for (const s of S.seats) { const u = s.g.userData; u.look += ((u.lookTo || 0) - u.look) * Math.min(1, dt * 4); if (s.g.visible) pose(s.g, dt); }
    if (!calm) { env.dog.children[0].scale.y = .62 + Math.sin(now / 900) * .025; env.raio.uniforms.t.value = now / 1000; env.poeira.position.set(Math.sin(now / 9000) * .4, Math.sin(now / 5200) * .15, 0); }
    if (S.cam) { cur.copy(S.cam); if (!calm) { cur.x += mx * .7; cur.y -= my * .35; } if (cam.position.lengthSq() < .01) cam.position.copy(cur); cam.position.lerp(cur, Math.min(1, dt * 5)); cam.lookAt(S.look); }
    S.onframe?.();
    if (q) post.begin(); else R.setRenderTarget(null);
    R.render(sc, cam);
    if (q) post.end(cam, S.cam ? cam.position.distanceTo(S.look) : 9, q);
    // aparelho sofrendo: baixa a qualidade um degrau e lembra disso
    if (self.PAPO_Q == null && q && !document.hidden && real < .39) { slow = real > .03 ? slow + 1 : Math.max(0, slow - 2); if (++frames > 60 && slow > 45) { q--; slow = 0; frames = 0; try { localStorage['papo.q'] = q; } catch { /* sem armazenamento */ } layout(); } }
  });
  new ResizeObserver(layout).observe(canvas);
  return api;
}
