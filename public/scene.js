import * as T from './lib/three.js';
import { VAL, SUIT } from './poker.js';
import { createPost } from './post.js';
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
// ---------- materiais ----------
const phys = (c, o) => new T.MeshPhysicalMaterial({ color: c, ...o });
const bump = (w, draw, rep) => { const t = tex(w, w, draw, rep); t.colorSpace = T.NoColorSpace; return t; };
const speck = (n, a, b, seed = 7) => (g, w) => { let k = seed; const r = () => (k = k * 16807 % 2147483647) / 2147483647; g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(r() * w, r() * w, 1 + r() * b, 1 + r() * b); } };
const cloth = bump(128, (g, w) => { for (let y = 0; y < w; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = (x + y) / 4 & 1 ? '#9a9a9a' : '#5c5c5c'; g.fillRect(x, y, 4, 4); } }, [5, 5]);
const kind = {}, of = (n, f) => c => kind[n + c] ??= f(c);
const tint = (c, l) => new T.Color(c).offsetHSL(0, 0, l);
const SKIN = of('p', c => phys(c, { roughness: .56, sheen: .22, sheenRoughness: .5, sheenColor: tint(c, .1), envMapIntensity: .7 }));
const CLOTH = of('t', c => phys(c, { roughness: .92, sheen: .4, sheenRoughness: .6, sheenColor: tint(c, .1), bumpMap: cloth, bumpScale: .6 }));
const HAIRM = of('h', c => phys(c, { roughness: .52, sheen: .3, sheenRoughness: .35, sheenColor: new T.Color('#7a5236') }));
const wood = of('m', c => { const k = new T.Color(c), a = '#' + k.clone().offsetHSL(0, 0, -.09).getHexString(), b = '#' + k.clone().offsetHSL(0, .02, .06).getHexString(); let q = 5; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  return phys('#fff', { roughness: .5, clearcoat: .45, clearcoatRoughness: .35, map: tex(256, 256, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); g.globalAlpha = .34; for (let i = 0; i < 60; i++) { g.strokeStyle = rnd() < .55 ? a : b; g.lineWidth = 1 + rnd() * 3; const x = rnd() * w, d = rnd() * 14; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + d, w / 3, x - d, w * .66, x, w); g.stroke(); } }) }); });
const GLASS = of('v', c => phys(c, { roughness: .08, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6 }));
const glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
const HAND = 'Shrikhand, Georgia, serif', BODY = '"Baloo 2", system-ui, sans-serif';

// ---------- cartas ----------
const faces = {};
const face = c => faces[c] ??= mat('#fff', { roughness: .5, map: tex(200, 284, (g, w, h) => {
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
  const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), M(c), l.length), k = new T.Matrix4();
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
function roundHead(head, p) {
  const e = blob(.6, .6, .53, 2.5, 150), v = e.attributes.position, col = new Float32Array(v.count * 3), S = new T.Color(p.skin), H = new T.Color(p.hair), c = new T.Color();
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i), y = v.getY(i), z = v.getZ(i); const q = Math.abs(x), low = step(.05, -.35, y); x *= 1 + .13 * low; // bochecha cheia embaixo
    const front = step(-.02, .3, z), line = .36 - .1 * step(.3, .5, q), top = step(line - .012, line + .012, y) , side = step(-.12, .34, y) * (1 - front) * .95;
    const hair = Math.max(top * (.72 + .28 * step(.3, .42, y)), side);
    const jaw = step(-.24 + .3 * step(.36, .56, q), -.34 + .3 * step(.36, .56, q), y) * step(-.12, .06, z), chin = step(.13, .05, Math.hypot(x, (y + .43) * 1.3)) * .25;
    const beard = Math.min(.62, jaw * .36 + chin * front);
    c.copy(S).lerp(H, Math.max(hair, beard)); col.set([c.r, c.g, c.b], i * 3); const up = 1 + .03 * top; v.setXYZ(i, x * up, y * up, z * up);
  }
  e.computeVertexNormals(); e.setAttribute('color', new T.BufferAttribute(col, 3)); add(head, e, phys('#ffffff', { vertexColors: true, roughness: .6, envMapIntensity: .7 }), 0, .5, 0);
}
// tronco gordinho: ombro arredondado e barriga caindo para a frente
function barrel(g, L, c) {
  const e = blob(.46 * L, .74, .37 * L, 2.4, 48), v = e.attributes.position;
  for (let i = 0; i < v.count; i++) { const y = v.getY(i), z = v.getZ(i), b = step(.45, -.25, y); v.setX(i, v.getX(i) * (1 + .13 * b)); v.setZ(i, z * (1 + (z > 0 ? .3 : .08) * b)); }
  e.computeVertexNormals(); return add(g, e, c, 0, -.26, 0);
}
const HAIR = { // h já chega como material; p.pele e p.cabelo guardam as cores
  // rosto redondo; cabelo, degradê e barba são pintados na própria cabeça (ver roundHead)
  joao(g, head) {
    for (const q of [-1, 1]) add(head, new T.TubeGeometry(new T.CatmullRomCurve3([[.015, .312, .52], [.08, .322, .522], [.15, .302, .518], [.2, .268, .507]].map(([x, y, z]) => new T.Vector3(q * x, y, z))), 24, .016, 8), '#4a3024');
    ring(g, .33, .035, '#e4e0d6', 0, .43, .02, 1.5);
  },
  // liso puxado para trás, rabo de cavalo no ombro e colar de concha
  fernanda(g, head, h) {
    box(head, 1.2, .86, 1.05, h, 0, .72, -.09, .4); box(head, 1.2, .8, .6, h, 0, .6, -.27, .2);
    ball(head, .2, h, .3, .12, -.5); ring(head, .13, .04, '#2a2420', .42, .02, -.42, 1.2);
    [[.56, .02, -.3, .2], [.68, -.2, -.05, .2], [.66, -.45, .2, .18], [.6, -.72, .34, .15], [.56, -.95, .4, .1]].forEach(([x, y, z, r]) => ball(head, r, h, x, y, z, .85, 1.35, .85));
    ring(g, .3, .018, SILVER, 0, .34, .14, 1.05);
    const c = new T.Group(); c.position.set(0, .1, .385); c.scale.setScalar(1.15); g.add(c); ball(c, .13, SILVER, 0, 0, 0, 1, 1, .22); for (let i = -3; i < 4; i++) { const r = box(c, .035, .22, .035, SILVER, Math.sin(i * .38) * .075, Math.cos(i * .38) * .06 - .03, .02, .015); r.rotation.z = -i * .38; } ball(c, .03, '#ffffff', 0, -.09, .05);
    for (const q of [-1, 1]) { ball(head, .06, SILVER, q * .67, .33, .08, .7, 1, 1); ball(head, .04, SILVER, q * .68, .22, .08, .7, 1.2, 1); }
  },
  // cachos em cima, lateral baixa, bigodinho e corrente dourada
  vitor(g, head, h) {
    box(head, 1.18, .34, .92, '#6d4a35', 0, .76, -.12, .14); box(head, 1.1, .3, .95, h, 0, .98, -.05, .14); const r = dice(11), l = [];
    for (let i = 0; i < 64; i++) { const a = i * 2.39996, d = Math.sqrt(i / 64); l.push([Math.cos(a) * d * .54, 1.2 - d * d * .14 + r() * .07, Math.sin(a) * d * .5, .1 + r() * .045]); } curls(head, h, l);
    for (const q of [-1, 1]) box(head, .15, .035, .04, '#7a5138', q * .09, .285, .535, .015).rotation.z = q * -.2;
    ring(g, .27, .032, GOLD, 0, .4, .1, 1.1);
  },
  // rosto mais fino, ondulado curto, bigode fino, cavanhaque pequeno e barba rala
  miguel(g, head, h) {
    const rala = '#7c5640';
    box(head, 1.175, .62, 1.0, h, 0, .84, -.09, .3); box(head, 1.17, .42, .5, h, 0, .66, -.27, .16); const r = dice(5), l = [];
    for (let i = 0; i < 120; i++) { const a = i * 2.39996, d = Math.sqrt(i / 120), f = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** -.45; l.push([Math.cos(a) * d * f * .54, 1.17 - d ** 4 * .17 + r() * .03, Math.sin(a) * d * f * .49 - .02, .075 + r() * .03]); } curls(head, h, l);
    for (const q of [-1, 1]) {
      const t = (pts, c, w) => add(head, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(q * x, y, z))), 24, w, 8), c);
      t([[.02, .3, .51], [.09, .318, .515], [.17, .295, .505], [.235, .262, .49]], h, .021); // bigode fino, aberto no meio
      t([[.17, .045, .41], [.12, .005, .375], [.02, -.01, .36]], '#3a2a22', .03); // cavanhaque curto
      t([[.553, .62, .16], [.557, .42, .17], [.522, .2, .2], [.42, .06, .25], [.27, -.005, .29], [.14, -.025, .315]], rala, .036); // barba rala no maxilar
    }
    ball(head, .028, h, 0, .09, .45, 1, 1.2, .6); ball(head, .1, h, 0, -.015, .345, 1.1, .5, .6);
  },
  // cacheado curto, redondo e volumoso, caindo mais para um lado
  ana(g, head, h) {
    box(head, 1.18, .5, .9, h, 0, .86, -.14, .2); box(head, 1.18, 1, .4, h, 0, .5, -.38, .16);
    curls(head, h, [...shell(230, 7, .145, (x, y, z) => y > -.82 && !(z > .3 && y < .62 - Math.max(0, x) * .5 && x > -.72 && x < .62), x => 1.12 + Math.max(0, x) * .2), ...shell(150, 23, .11, (x, y, z) => y > -.7 && !(z > .2 && y < .7 && x > -.8 && x < .68), x => 1.32 + Math.max(0, x) * .2), [.42, .98, .5, .15], [.52, .84, .5, .14], [.58, .7, .47, .13], [.24, 1.07, .48, .14], [-.02, 1.1, .46, .12], [.62, .56, .42, .12]]);
  },
  // cachos compridos soltos, um lado jogado para a frente
  raissa(g, head, h) {
    box(head, 1.2, .8, 1.05, h, 0, .74, -.08, .38); box(head, 1.2, 1.1, .36, h, 0, .4, -.42, .15); const r = dice(3), l = shell(170, 9, .125, (x, y, z) => y > .3 && !(z > .3 && y < .6 + Math.max(0, .35 - Math.abs(x - .1)) * .7), () => 1.03);
    const lock = (x, z, y0, y1, w) => { for (let y = y0, k = 0; y > y1; y -= .075, k++) l.push([x + Math.sin(k * 1.1 + x * 9) * .07 * w, y, z + Math.cos(k * 1.1 + x * 9) * .07 * w + (y < -.1 ? .05 : 0), .115 - Math.max(0, .12 - (y - y1)) * .4 + r() * .02]); };
    for (const q of [-1, 1]) { lock(q * .62, .3, .95, q < 0 ? -.75 : -.35, 1); lock(q * .72, .1, .95, q < 0 ? -.7 : -.5, 1.1); lock(q * .74, -.14, .9, -.6, 1.1); lock(q * .6, -.4, .9, -.65, 1.1); } lock(-.52, .42, .8, -.7, .9); lock(-.3, -.52, .6, -.7, 1); lock(.05, -.55, .6, -.7, 1); lock(.35, -.52, .6, -.7, 1);
    curls(head, h, l); ring(g, .29, .012, GOLD, 0, .36, .14, 1.05); ball(g, .035, GOLD, 0, .2, .335);
  },
  // crespo curtinho; a falha na sobrancelha é feita junto com as outras
  matheus(g, head, h) {
    box(head, 1.18, .36, .92, '#4a362c', 0, .78, -.12, .14); box(head, 1.14, .26, .98, h, 0, .99, -.05, .13);
    const r = dice(13), l = []; for (let i = 0; i < 260; i++) { const a = i * 2.39996, d = Math.sqrt(i / 260), f = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** -.6; l.push([Math.cos(a) * d * f * .56, 1.12 - d ** 6 * .16 + r() * .015, Math.sin(a) * d * f * .49 - .03, .05 + r() * .015]); } curls(head, h, l);
  },
};
export function person(p) {
  const g = new T.Group(), head = new T.Group(), arms = [], k = SKIN(p.skin), h = HAIRM(p.hair), L = p.largo || 1; p = { ...p, shirt: CLOTH(p.shirt), calca: CLOTH(p.calca), pele: p.skin, cabelo: p.hair, polo: p.polo && CLOTH(p.polo) };
  const torso = p.largo ? barrel(g, L, p.shirt) : box(g, 1.02, 1.25, .62, p.um ? k : p.shirt, 0, -.18, 0, .26);
  if (p.um) slab(g, [[-.5 * p.um, -.8], [.5 * p.um, -.8], [.51 * p.um, .02], [-.12 * p.um, .4], [-.3 * p.um, .46], [-.5 * p.um, .46, -.52 * p.um, .22]], .62, p.shirt);
  cyl(g, p.largo ? .3 : .17, p.largo ? .35 : .2, .3, k, 0, .48, 0);
  if (p.polo) { for (const q of [-1, 1]) { const c = box(g, .3, .13, .07, p.polo, q * .17, .4, .3, .03); c.rotation.set(-.35, q * .3, q * .5); } box(g, .13, .5, .03, p.polo, 0, .08, .315, .01); for (const y of [.2, .04, -.12]) ball(g, .022, '#dfe3ea', 0, y, .335, 1, 1, .5); }
  head.position.set(0, .62, .04); g.add(head);
  if (p.style === 'joao') roundHead(head, p); else box(head, 1.16, 1.12, 1.02, k, 0, .5, 0, .42);
  ball(head, .13, k, -.6, .46, 0, .6, 1, .8); ball(head, .13, k, .6, .46, 0, .6, 1, .8);
  ball(head, .1, new T.Color(p.pele).offsetHSL(0, .05, -.05).getStyle(), 0, .4, .54, 1, .85, .9);
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .23, .56, .49); head.add(e); ball(e, .115, EYE, 0, 0, 0, .9, 1.15, .4); ball(e, .062, GLASS('#1b1512'), 0, -.005, .035, 1, 1.15, .5); ball(e, .018, '#ffffff', .02, .035, .07); if (p.lid) { const l = add(e, new T.SphereGeometry(.128, 20, 10, 0, 7, 0, p.lid), k); l.scale.set(.92, 1.13, .72); } return e; });
  const brow = p.style === 'fernanda' || p.style === 'raissa' || p.style === 'ana' ? .045 : p.style === 'vitor' ? .05 : .075;
  const brows = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .23, .76, .52); head.add(b); if (p.style === 'matheus' && s < 0) { box(b, .16, brow, .06, h, -.06, 0, 0, .025); box(b, .06, brow, .06, h, .095, 0, 0, .02); } else if (p.style === 'joao') { const a = box(b, .15, .058, .06, h, s * -.045, .004, 0, .028), c = box(b, .13, .044, .06, h, s * .07, 0, 0, .021); a.rotation.z = s * .14; c.rotation.z = s * -.2; } else if (p.style === 'miguel') { const a = box(b, .17, .078, .06, h, s * -.05, -.012, 0, .035), c = box(b, .16, .055, .06, h, s * .085, -.012, 0, .026); a.rotation.z = s * .1; c.rotation.z = s * -.24; b.scale.x = 1.08; } else box(b, .26, brow, .06, h, 0, 0, 0, .022); return b; });
  let mouth;
  if (p.smile) { // sorriso aberto, com os dentes em cima
    mouth = new T.Group(); mouth.position.set(0, .235, .475); head.add(mouth); const w = .17 * p.smile, half = (r, d) => { const s = new T.Shape(); s.moveTo(-r, 0); s.quadraticCurveTo(0, -.035, r, 0); s.bezierCurveTo(r * .85, -d, -r * .85, -d, -r, 0); return new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .01, bevelSegments: 2 }); };
    add(mouth, half(w, .19), p.style === 'ana' || p.style === 'raissa' ? '#b04a50' : '#a85a4e'); add(mouth, half(w * .86, .125), '#ffffff', 0, -.012, .018);
  } else if (p.style === 'fernanda') { mouth = new T.Group(); mouth.position.set(0, .19, .49); head.add(mouth); for (const q of [-1, 1]) ball(mouth, .075, '#a8464c', q * .05, .022, 0, 1.15, .42, .5).rotation.z = q * -.12; ball(mouth, .1, '#b9535a', 0, -.02, 0, 1.15, .4, .5); }
  else { mouth = new T.Group(); mouth.position.set(0, .19, .49); head.add(mouth); box(mouth, .27, .055, .06, '#8c4a40', 0, 0, 0, .026); ball(mouth, .08, '#b06a5e', 0, -.025, .005, 1.2, .4, .5); }
  HAIR[p.style](g, head, h); if (p.face) head.scale.set(...p.face);
  // sentados no banquinho: coxas para a frente, canelas até o chão
  const legs = new T.Group(); legs.position.y = -.78; legs.scale.x = p.largo ? 1.5 : 1; box(g, .98 * L, .3, .62 * L, p.calca, 0, -.74, 0, .13); if (p.saia) box(g, .92, .34, .95, p.calca, 0, -.7, .4, .14);
  for (const s of [-1, 1]) {
    box(g, .4 * L, .33 * (L + 1) / 2, .98, p.calca, s * .25 * (p.largo ? 1.5 : 1), -.72, .42, .14); box(legs, p.curta ? .24 : .32, 1.34, (p.curta ? .25 : .33) * (p.largo ? 1.4 : 1), p.curta ? k : p.calca, s * .25, -.62, .76, .12);
    box(legs, .33, .2, .54, p.pe, s * .25, -1.38, .86, .09); box(legs, .35, .06, .57, p.pe === '#f4f1e6' ? '#c9cdd0' : '#f4f1e6', s * .25, -1.485, .86, .025);
    for (const z of [-.26, .26]) cyl(legs, .035, .045, 1.4, wood('#6d3a1c'), s * .34, -.82, z - .02, 8);
  }
  cyl(legs, .5, .46, .12, wood('#8a4a24'), 0, -.17, 0, 24); g.add(legs);
  for (const s of [-1, 1]) { const a = new T.Group(), nu = p.bare || p.um; a.position.set(s * (p.largo ? .43 * L : .53), .2, .08); { const w = p.largo ? 1.45 : 1; a.scale.set(w, 1, w); } box(a, nu ? .23 : .27, .5, nu ? .24 : .28, nu ? k : p.shirt, 0, -.16, 0, .11); box(a, .2, .55, .2, k, 0, -.5, 0, .09); ball(a, .15, k, 0, -.82, 0); a.rotation.set(-1.22, 0, s * -.32); g.add(a); arms.push(a); }
  g.userData = { p, legs, head, arms, eyes, brows, mouth, torso, t: Math.random() * 9, blink: 2, act: null, mood: 0, talk: 0, fold: 0, look: 0 };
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
  head.rotation.set(hx, hy, hz); arms[1].rotation.set(...R); arms[0].rotation.set(...L); mouth.scale.set(mw, u.p.smile ? 1 + (mh - 1) * .3 : mh, 1);
  g.rotation.x = -.13 * u.fold;
  u.blink -= dt; const b = u.blink < .12 ? .1 : 1; if (u.blink < 0) u.blink = 2 + Math.random() * 3;
  for (const e of eyes) e.scale.y = b * (u.fold ? .65 : 1);
  brows[0].rotation.z = -u.mood * .3; brows[1].rotation.z = u.mood * .3; brows.forEach(x => x.position.y = .76 + (u.mood < 0 ? .06 : 0));
}

// ---------- boteco ----------
function bar(sc) {
  const g = new T.Group(); sc.add(g); const F = -2.3, Z = -6.4;
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; g.add(p); return p; };
  plane(26, 20, phys('#fff', { roughness: .42, clearcoat: .55, clearcoatRoughness: .22, bumpMap: bump(256, (c, w) => { speck(900, .08, 5)(c, w); c.strokeStyle = '#000'; c.lineWidth = 4; c.strokeRect(0, 0, w / 2, w / 2); c.strokeRect(w / 2, w / 2, w / 2, w / 2); }, [13, 10]), bumpScale: 1.2, map: tex(256, 256, (c, w) => { c.fillStyle = '#a8372a'; c.fillRect(0, 0, w, w); c.fillStyle = '#e9d5a6'; c.fillRect(0, 0, w / 2, w / 2); c.fillRect(w / 2, w / 2, w / 2, w / 2); c.strokeStyle = '#7d261d'; c.lineWidth = 3; c.strokeRect(0, 0, w / 2, w / 2); c.strokeRect(w / 2, w / 2, w / 2, w / 2); }, [13, 10]) }), 0, F, 0, 0, -Math.PI / 2);
  const tile = rep => phys('#fff', { roughness: .3, clearcoat: .8, clearcoatRoughness: .12, bumpMap: bump(256, (c, w) => { c.fillStyle = '#999'; c.fillRect(0, 0, w, w); c.strokeStyle = '#000'; c.lineWidth = 8; c.strokeRect(0, 0, w, w); }, rep), bumpScale: 2, map: tex(256, 256, (c, w) => { c.fillStyle = '#f2f4e8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#1f5fa6'; c.fillStyle = '#1f5fa6'; c.lineWidth = 12; for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w]]) { c.beginPath(); c.arc(x, y, 74, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); } c.beginPath(); c.moveTo(w / 2, 84); c.lineTo(172, w / 2); c.lineTo(w / 2, 172); c.lineTo(84, w / 2); c.fill(); c.lineWidth = 3; c.strokeStyle = '#c3cbb9'; c.strokeRect(0, 0, w, w); }, rep) });
  const wall = mat('#15705b', { roughness: .95, bumpMap: bump(256, speck(2600, .14, 7), [9, 3]), bumpScale: 2.5 });
  plane(26, 3.4, tile([26 / .85, 4]), 0, F + 1.7, Z); plane(26, 7, wall, 0, F + 6.9, Z); box(g, 26, .16, .14, '#ffc928', 0, F + 3.45, Z + .05, .03);
  for (const s of [-1, 1]) { plane(18, 3.4, tile([18 / .85, 4]), s * 9.5, F + 1.7, 1, -s * Math.PI / 2); plane(18, 7, wall, s * 9.5, F + 6.9, 1, -s * Math.PI / 2); }
  // placa do bar
  const sign = plane(5.6, 1.75, new T.MeshBasicMaterial({ color: new T.Color(1.15, 1.1, 1), map: tex(1120, 350, (c, w, h) => { c.fillStyle = '#ffc928'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c62d22'; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40); c.textAlign = 'center'; c.font = '148px ' + HAND; c.fillStyle = '#12406f'; c.fillText('Papo Cabeça', w / 2 + 7, 203); c.fillStyle = '#c62d22'; c.fillText('Papo Cabeça', w / 2, 196); c.fillStyle = '#12406f'; c.font = '700 50px ' + BODY; c.fillText('bar, petisco e carteado', w / 2, 282); }) }), 0, F + 5.05, Z + .16);
  box(g, 5.75, 1.9, .16, '#5a2c18', 0, F + 5.05, Z + .05, .05);
  // neon em volta da placa e varal de lâmpadas
  const neon = glow('#ff3b22', 5); for (const [w, h, x, y] of [[5.95, .05, 0, 1.03], [5.95, .05, 0, -1.03], [.05, 2.1, 2.98, 0], [.05, 2.1, -2.98, 0]]) { const m = box(g, w, h, .05, neon, x, F + 5.05 + y, Z + .24, .024); m.castShadow = false; }
  const fio = [], lamp = glow('#ffc266', 9), sock = mat('#20140f'); for (let i = 0; i <= 120; i++) { const x = -10 + i / 6; fio.push(new T.Vector3(x, F + 3.98 - Math.sin((x + 10) % 2.5 / 2.5 * Math.PI) * .22, Z + .62)); }
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(fio), 240, .012, 5), sock).castShadow = false;
  for (let i = 3; i < 120; i += 5) { const p = fio[i]; cyl(g, .028, .034, .08, sock, p.x, p.y - .04, p.z, 8).castShadow = false; ball(g, .062, lamp, p.x, p.y - .13, p.z, 1, 1.2, 1).castShadow = false; }
  // cardápio e aviso
  const board = (w, h, lines, x, y, bg, fg, fs) => { box(g, w + .14, h + .14, .1, '#5a2c18', x, y, Z + .08, .03); plane(w, h, new T.MeshBasicMaterial({ map: tex(w * 200, h * 200, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; lines.forEach((l, i) => { c.font = (i ? '600 ' + fs * .8 + 'px ' + BODY : fs + 'px ' + HAND); c.fillText(l, W / 2, H * (i + .85) / (lines.length + .3)); }); }) }), x, y, Z + .15); };
  board(2.3, 1.7, ['Cardápio', 'Pastel de vento  7', 'Torresmo  18', 'Caldinho  12', 'Água da casa  0'], -4.6, F + 5, '#16241f', '#fff4d6', 54);
  // TV com futebol
  box(g, 2.5, 1.5, .22, '#15171c', 4.8, F + 5, Z + .2, .06);
  const tv = plane(2.3, 1.3, new T.MeshBasicMaterial({ map: tex(460, 260, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i & 1 ? '#3aa655' : '#46b862'; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } c.strokeStyle = '#e9ffe9'; c.lineWidth = 4; c.strokeRect(24, 30, w - 48, h - 52); c.beginPath(); c.arc(w / 2, h / 2, 44, 0, 7); c.moveTo(w / 2, 30); c.lineTo(w / 2, h - 22); c.stroke(); for (let i = 0; i < 12; i++) { c.fillStyle = i & 1 ? '#ffd93b' : '#d8352a'; c.beginPath(); c.arc(50 + (i * 97) % 370, 50 + (i * 61) % 170, 9, 0, 7); c.fill(); } c.fillStyle = '#10151c'; c.fillRect(24, 8, 150, 34); c.fillStyle = '#fff'; c.font = '700 24px ' + BODY; c.fillText('1 x 1   89’', 38, 34); }) }), 4.8, F + 5, Z + .32);
  // balcão, estufa e garrafas
  box(g, 8.4, 2.1, 1.1, wood('#7c4020'), -4.6, F + 1.05, Z + 1.3, .05); box(g, 8.7, .14, 1.35, phys('#ece6d8', { roughness: .25, clearcoat: .8, clearcoatRoughness: .1 }), -4.6, F + 2.15, Z + 1.3, .05);
  for (let i = 0; i < 8; i++) box(g, .84, 1.6, .05, wood('#9a5328'), -8.05 + i * 1, F + 1.05, Z + 1.86, .02);
  const glass = new T.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: .25, roughness: .1 });
  box(g, 2.6, .9, .8, glass, -3.1, F + 2.68, Z + 1.3, .05).castShadow = false; box(g, 2.6, .08, .82, '#c9cdd0', -3.1, F + 3.14, Z + 1.3, .02);
  for (let i = 0; i < 9; i++) { const c = cyl(g, .02, .13, .28, '#d98a32', -4.1 + (i % 5) * .5, F + 2.38, Z + (i < 5 ? 1.45 : 1.15), 12); c.geometry = new T.ConeGeometry(.14, .3, 12); }
  const cols = ['#3c8a3c', '#8a4b1c', '#d9b43a', '#b3352a', '#e8e4d4', '#2c6b8c'];
  for (const y of [3.55, 4.55]) { box(g, 2.2, .08, .4, wood('#8a4a24'), -7.7, F + y, Z + .25, .02); for (let i = 0; i < 7; i++) { const c = cols[(i * 5 + y * 2 | 0) % 6]; cyl(g, .1, .1, .5, GLASS(c), -8.6 + i * .3, F + y + .3, Z + .25, 10); cyl(g, .035, .06, .22, GLASS(c), -8.6 + i * .3, F + y + .64, Z + .25, 8); } }
  // geladeira de bebidas
  box(g, 1.7, 3.6, 1, phys('#c62d22', { roughness: .3, clearcoat: 1, clearcoatRoughness: .08 }), 6.6, F + 1.8, Z + .7, .1); plane(1.4, 2.9, glow('#d8f3ff', 1.5), 6.6, F + 1.75, Z + 1.215);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) cyl(g, .1, .1, .42, GLASS(cols[(r * 2 + i) % 6]), 6.05 + i * .27, F + .7 + r * .72, Z + 1.25, 8);
  // bandeirinhas
  const flag = new T.Shape([new T.Vector2(-.17, 0), new T.Vector2(.17, 0), new T.Vector2(.17, -.42), new T.Vector2(0, -.28), new T.Vector2(-.17, -.42)]), fg = new T.ShapeGeometry(flag), fc = ['#ffc928', '#d8352a', '#fff4d6', '#2a86b8', '#ef6b4a'].map(c => new T.MeshStandardMaterial({ color: c, side: 2 }));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 34; i++) { const x = -8.4 + i * .5, m = new T.Mesh(fg, fc[(i + r * 2) % 5]); m.position.set(x, F + 7.6 - r * .35 - Math.sin((i % 17) / 16 * Math.PI) * .55, Z + 1.2 + r * 1.6); g.add(m); }
  // caramelo dormindo
  const d = new T.Group(); d.position.set(5.2, F, -2.6); d.rotation.y = -.5; g.add(d); const cc = '#cf8a3f';
  ball(d, .5, cc, 0, .3, 0, 1.4, .62, .9); ball(d, .3, cc, .72, .28, .2, 1, .85, .9); ball(d, .15, '#e9c18c', .98, .22, .28); ball(d, .055, '#231712', 1.12, .25, .3); box(d, .1, .26, .2, '#a3652a', .68, .36, .46, .05); const tail = box(d, .5, .1, .1, cc, -.8, .2, .3, .05); tail.rotation.y = .6;
  return { tv, dog: d };
}

// sala de luzes invisível: é ela que aparece nos reflexos do vidro, do metal e do verniz
function room(R) {
  const s = new T.Scene(), p = new T.PMREMGenerator(R), b = (c, k, w, h, d, x, y, z, side) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: side || T.FrontSide })); m.position.set(x, y, z); s.add(m); };
  b('#5b4636', .55, 20, 12, 20, 0, 2, 0, T.BackSide); b('#ffe2b0', 14, 4, .2, 3, -2, 7.6, 2); b('#ffcf90', 6, .2, 3, 5, 9.6, 3, 2); b('#9fd0ff', 5, .2, 4, 3, -9.6, 3, -3); b('#ff6a3a', 4, 6, .5, .2, 0, 4, -9.6); b('#b8412f', .5, 19, .2, 19, 0, -3.8, 0);
  const t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
export function createScene(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.12;
  const post = createPost(R); let q = post.ok ? 3 : 0; try { q = Math.min(q, +(localStorage['papo.q'] ?? 3)); } catch { /* sem armazenamento */ } if (self.PAPO_Q != null) q = self.PAPO_Q;
  const sc = new T.Scene(); sc.background = new T.Color('#0a2a24'); sc.environment = room(R); sc.environmentIntensity = .42;
  const cam = new T.PerspectiveCamera(40, 1, 1, 60);
  // luz quente em cima da mesa, luar frio de lado, lâmpadas e neon iluminando a parede
  sc.add(new T.HemisphereLight('#fff3e2', '#5a3a30', .5));
  const key = new T.SpotLight('#fff0da', 178, 26, .85, .75, 1.7); key.position.set(-2.4, 9.2, 4.6); key.target.position.set(0, 0, -.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.radius = 4; key.shadow.camera.near = 3; key.shadow.camera.far = 22; sc.add(key, key.target);
  const rimL = new T.DirectionalLight('#8fc4ff', 1.3); rimL.position.set(6, 4, -5); sc.add(rimL);
  for (const [c, k, x, y, z] of [['#ffb866', 13, -5, 1.9, -4.7], ['#ffb866', 13, 4.6, 1.9, -4.7], ['#ff5a36', 6, 0, 2.7, -4.9]]) { const l = new T.PointLight(c, k, 11, 1.8); l.position.set(x, y, z); sc.add(l); }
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
    R.setPixelRatio(Math.min(devicePixelRatio, q > 2 ? 2 : q > 0 ? 1.5 : 1.25)); R.setSize(w, h, false); if (q) post.size(canvas.width, canvas.height); const vis = Math.max(.3, (h - S.ui - S.pad) / h), asp = w / (h * vis);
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
    const fov = cam.fov * Math.PI / 180, need = S.rx + (S.portrait ? 1.4 : 1.35) - (S.pad ? .5 : 0);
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
    act(i, n, d = 1.6) { const s = S.seats[i]; if (s) s.g.userData.act = { n, d, k: 0 }; },
    talk(i, d) { if (S.seats[i]) S.seats[i].g.userData.talk = d; },
    set(i, o) { if (S.seats[i]) Object.assign(S.seats[i].g.userData, o); },
    gone(i, now) { const g = S.seats[i].g; if (now) { g.visible = false; return; } return tween(700, k => { g.position.y = -2.6 * k * k; }).then(() => { g.visible = false; }); },
    lookAt(i) { S.seats.forEach((s, j) => { const u = s.g.userData, p = i < 0 ? new T.Vector3(0, 0, 5) : S.seats[i]?.g.position; if (!p || j === i) { u.lookTo = 0; return; } let a = Math.atan2(p.x - s.g.position.x, p.z - s.g.position.z) - s.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); u.lookTo = Math.max(-.75, Math.min(.75, a)) * .7; }); },
    screen(i, what) { if (what === 'bet') v.copy(betp(i)).setY(.35); else if (what === 'pot') v.copy(potp()).setY(.1); else { const g = S.seats[i].g; v.copy(g.position).setY(what === 'top' ? 2 * g.scale.x : .12); } v.project(cam); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; },
    portraits(list) {
      const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(224, 224, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.1;
      const s = new T.Scene(), k = new T.PerspectiveCamera(24, 1, .1, 30); s.environment = room(r); s.environmentIntensity = .5; s.add(new T.HemisphereLight('#fff', '#a65', .95)); const b = new T.DirectionalLight('#9ccaff', 1.6); b.position.set(4, 3, -4); s.add(b); const l = new T.DirectionalLight('#fff0da', 2.1); l.position.set(-2, 4, 5); s.add(l); k.position.set(.5, 1.4, 5.7); k.lookAt(0, 1.18, 0);
      const out = {}; for (const p of list) { const g = person(p); g.rotation.y = -.12; pose(g, 0); s.add(g); r.render(s, k); out[p.id] = c.toDataURL(); s.remove(g); } r.dispose(); r.forceContextLoss(); return out;
    },
  };
  let slow = 0, frames = 0, last = performance.now(), mx = 0, my = 0; const cur = new T.Vector3();
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  R.setAnimationLoop(now => {
    const real = Math.min(.4, (now - last) / 1000), dt = Math.min(.05, real); last = now;
    for (const w of tweens) { w.t += real * 1000; const k = Math.min(1, w.t / w.ms); w.fn(k); if (k >= 1) { tweens.delete(w); w.r(); } }
    for (const s of S.seats) { const u = s.g.userData; u.look += ((u.lookTo || 0) - u.look) * Math.min(1, dt * 4); if (s.g.visible) pose(s.g, dt); }
    if (!calm) env.dog.children[0].scale.y = .62 + Math.sin(now / 900) * .025;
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
