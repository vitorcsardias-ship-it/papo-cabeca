import * as T from './lib/three.js';
import { VAL, SUIT } from './poker.js';
import { createPost } from './post.js';
import { praia } from './praia.js';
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
  // número e naipe enormes: a carta é pequena e deitada, e só dá para ler na mesa
  const r = VAL[c >> 2]; g.font = `800 ${r === '10' ? 158 : 196}px ${BODY}`; g.fillText(r, w / 2, 148); g.font = '168px Georgia, serif'; g.fillText(SUIT[s], w / 2, 270);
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
  const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, l[0][3] > .09 ? 2 : 1), M(c), l.length), k = new T.Matrix4();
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
  e.computeVertexNormals(); e.setAttribute('color', new T.BufferAttribute(col, 3)); add(head, e, paint(phys('#ffffff', { vertexColors: true, roughness: .6, envMapIntensity: .7 }), .35), 0, .5, 0);
}
// tronco gordinho: ombro arredondado e barriga caindo para a frente
function barrel(g, L, c) {
  const e = blob(.46 * L, .74, .37 * L, 2.4, 48), v = e.attributes.position;
  for (let i = 0; i < v.count; i++) { const y = v.getY(i), z = v.getZ(i), b = step(.45, -.25, y); v.setX(i, v.getX(i) * (1 + .13 * b)); v.setZ(i, z * (1 + (z > 0 ? .3 : .08) * b)); }
  e.computeVertexNormals(); return add(g, e, c, 0, -.26, 0);
}
// cabelo liso comprido em uma peça só: nasce na risca, abre no rosto, pousa nos ombros e desce pelas costas
const LISO = () => {
  const N = 220, M1 = 46, M2 = 5, A = .69, B = .68, C = .62, P = [], I = [], rad = Math.PI / 180;
  const curva = (l, x) => { for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, u] = l[i - 1], [b, w] = l[i]; return u + (w - u) * step(a, b, x); } return l.at(-1)[1]; };
  // altura onde cada fio termina, pelo ângulo em volta da cabeça (0 = nariz, positivo = lado da franja maior)
  const fim = q => curva([[-180, -1], [-125, -.92], [-88, -.5], [-60, -.44], [-50, .42], [-36, .8], [-17, .99], [8, .93], [30, .8], [45, .6], [53, .34], [63, -.5], [88, -.54], [125, -.92], [180, -1]], q);
  const ponto = (t, s, e, w = 1) => { // s de 0 a 1 é a cúpula; depois disso o fio cai reto
    const f = Math.min(1, s) * Math.PI / 2, k = (1 - Math.min(1, s)) * .3, x0 = Math.sin(f) * Math.sin(t), y0 = Math.cos(f), z = Math.sin(f) * Math.cos(t), x = x0 * Math.cos(k) - y0 * Math.sin(k), y = x0 * Math.sin(k) + y0 * Math.cos(k);
    const n = 2.9, r = (Math.abs(x / A) ** n + Math.abs(y / B) ** n + Math.abs(z / C) ** n) ** (-1 / n), d = Math.max(0, s - 1), fio = w * (.01 * Math.sin(t * 24 + Math.sin(t * 5) * 1.5) + .005 * Math.sin(t * 41 + 1)) * step(.12, .5, s), g = r + fio - e, tras = step(.1, -.5, z / C), m = step(.1, .9, d);
    return [x * g * (1 + .03 * Math.sin(Math.min(1, d) * 3) + .07 * m * (1 - tras) - .12 * m * tras), .5 + y * g - d * .7, z * g * (1 - .2 * m * tras) + .03 * m * (1 - tras)];
  };
  for (let i = 0; i < N; i++) {
    const q = -180 + 360 * i / N, t = q * rad, y0 = fim(q), y = y0 + (.02 * Math.sin(t * 11) + .01 * Math.sin(t * 23)) * step(.2, -.3, y0); let s1 = 1; if (y < .5) s1 = 1 + (.5 - y) / .7; else { let a = 0, b = 1; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; ponto(t, m, 0, 0)[1] > y ? a = m : b = m; } s1 = a; }
    for (let j = 0; j <= M1; j++) P.push(...ponto(t, Math.max(.004, s1 * j / M1), 0, 1 - step(.8, 1, j / M1) * .9)); // por fora
    for (let j = 1; j <= M2; j++) P.push(...ponto(t, Math.max(.004, s1 * (1 - (j === M2 ? .3 : j === 1 ? 0 : j * .02))) + (j === 1 ? .025 : 0), [0, .03, .07, .085, .09, .1][j], .1)); // vira a ponta e volta por dentro
  }
  const W = M1 + M2 + 1; for (let i = 0; i < N; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, b = (i + 1) % N * W + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(P.length / 3 * 2, 2)); e.setIndex(I); e.computeVertexNormals(); return e;
};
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
    box(head, 1.175, .5, 1, '#6d4a35', 0, .83, -.09, .3); box(head, 1.17, .4, .5, '#6d4a35', 0, .68, -.27, .16); box(head, 1.1, .3, .95, h, 0, .98, -.05, .14); const r = dice(11), l = [];
    for (let i = 0; i < 64; i++) { const a = i * 2.39996, d = Math.sqrt(i / 64); l.push([Math.cos(a) * d * .54, 1.2 - d * d * .14 + r() * .07, Math.sin(a) * d * .5, .1 + r() * .045]); } curls(head, h, l);
    for (const q of [-1, 1]) box(head, .15, .035, .04, '#7a5138', q * .09, .285, .535, .015).rotation.z = q * -.2;
    ring(g, .27, .032, GOLD, 0, .4, .1, 1.1);
  },
  // rosto mais fino, ondulado curto, bigode fino e cavanhaque pequeno
  miguel(g, head, h) {
    box(head, 1.175, .62, 1.0, h, 0, .84, -.09, .3); box(head, 1.17, .42, .5, h, 0, .66, -.27, .16); const r = dice(5), l = [];
    for (let i = 0; i < 120; i++) { const a = i * 2.39996, d = Math.sqrt(i / 120), f = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** -.45; l.push([Math.cos(a) * d * f * .54, 1.17 - d ** 4 * .17 + r() * .03, Math.sin(a) * d * f * .49 - .02, .075 + r() * .03]); } curls(head, h, l);
    for (const q of [-1, 1]) {
      const t = (pts, c, w) => add(head, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(q * x, y, z))), 24, w, 8), c);
      t([[.02, .3, .51], [.09, .318, .515], [.17, .295, .505], [.235, .262, .49]], h, .021); // bigode fino, aberto no meio
      t([[.17, .045, .41], [.12, .005, .375], [.02, -.01, .36]], '#3a2a22', .03); // cavanhaque curto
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
  // liso comprido, repartido de lado e jogado por cima de um ombro; correntinha com pingente de flor
  nova(g, head, h) {
    add(head, LISO(), h);
    ring(g, .28, .01, GOLD, 0, .36, .14, 1.05); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; ball(g, .03, GOLD, Math.cos(a) * .034, .2 + Math.sin(a) * .034, .335, 1, 1, .45); } ball(g, .016, '#fff6d8', 0, .2, .352);
    for (const q of [-.16, .16]) ball(g, .045, GOLD, q, -.08, .325, 1, 1, .4); // botões dourados
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const c = box(head, .014, .06, .014, '#1b1512', q * (.29 + i * .022), .655 - i * .018, .52 - i * .008, .005); c.rotation.z = q * -(.35 + i * .25); } // cílios
  },
  // crespo curtinho; a falha na sobrancelha é feita junto com as outras
  matheus(g, head, h) {
    box(head, 1.175, .5, 1, '#4a362c', 0, .83, -.09, .3); box(head, 1.17, .4, .5, '#4a362c', 0, .68, -.27, .16); box(head, 1.12, .26, .97, h, 0, .98, -.05, .13);
    const r = dice(13), l = []; for (let i = 0; i < 260; i++) { const a = i * 2.39996, d = Math.sqrt(i / 260), f = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** -.6; l.push([Math.cos(a) * d * f * .56, 1.12 - d ** 6 * .16 + r() * .015, Math.sin(a) * d * f * .49 - .03, .05 + r() * .015]); } curls(head, h, l);
  },
};
const PLAST = phys('#1f6b52', { roughness: .42, clearcoat: .3, clearcoatRoughness: .4 });
// cadeira de plástico de boteco; y = 0 é a altura do assento
function chair(g) {
  const s = box(g, 1.02, .08, .98, PLAST, 0, 0, .02, .04); s.receiveShadow = true; const tube = (pts, r = .05) => add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 24, r, 8), PLAST);
  tube([[-.55, .1, -.46], [-.56, .75, -.56], [-.36, 1.12, -.63], [0, 1.2, -.66], [.36, 1.12, -.63], [.56, .75, -.56], [.55, .1, -.46]], .06);
  for (let i = -2; i < 3; i++) box(g, .1, 1.08 - Math.abs(i) * .05, .045, PLAST, i * .185, .58, -.55, .02).rotation.x = -.13;
  for (const q of [-1, 1]) { tube([[q * .56, .55, -.52], [q * .62, .56, -.1], [q * .6, .5, .34], [q * .54, .02, .44]], .055); for (const z of [-.42, .42]) { const l = cyl(g, .06, .045, 1.32, PLAST, q * .47, -.68, z, 10); l.rotation.set(z * -.12, 0, q * .06); } }
}
export function person(p) {
  const g = new T.Group(), head = new T.Group(), arms = [], k = SKIN(p.skin), h = HAIRM(p.hair), L = p.largo || 1; p = { ...p, shirt: CLOTH(p.shirt), calca: CLOTH(p.calca), pele: p.skin, cabelo: p.hair, polo: p.polo && CLOTH(p.polo) };
  const torso = p.largo ? barrel(g, L, p.shirt) : box(g, 1.02, 1.25, .62, p.um || p.tomara ? k : p.shirt, 0, -.18, 0, .26);
  if (p.tomara) box(g, 1.05, 1.02, .66, p.shirt, 0, -.36, 0, .22);
  if (p.um) slab(g, [[-.5 * p.um, -.8], [.5 * p.um, -.8], [.51 * p.um, .02], [-.12 * p.um, .4], [-.3 * p.um, .46], [-.5 * p.um, .46, -.52 * p.um, .22]], .62, p.shirt);
  cyl(g, p.largo ? .3 : .17, p.largo ? .35 : .2, .3, k, 0, .48, 0);
  if (p.polo) { for (const q of [-1, 1]) { const c = box(g, .3, .13, .07, p.polo, q * .17, .4, .3, .03); c.rotation.set(-.35, q * .3, q * .5); } box(g, .13, .5, .03, p.polo, 0, .08, .315, .01); for (const y of [.2, .04, -.12]) ball(g, .022, '#dfe3ea', 0, y, .335, 1, 1, .5); }
  head.position.set(0, .62, .04); g.add(head);
  if (p.style === 'joao') roundHead(head, p); else box(head, 1.16, 1.12, 1.02, k, 0, .5, 0, .42);
  ball(head, .13, k, -.6, .46, 0, .6, 1, .8); ball(head, .13, k, .6, .46, 0, .6, 1, .8);
  ball(head, .1, new T.Color(p.pele).offsetHSL(0, .05, -.05).getStyle(), 0, .4, .54, 1, .85, .9);
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .23, .56, .49); head.add(e); ball(e, .115, EYE, 0, 0, 0, .9, 1.15, .4); ball(e, .062, GLASS('#1b1512'), 0, -.005, .035, 1, 1.15, .5); ball(e, .018, '#ffffff', .02, .035, .07); if (p.lid) { const l = add(e, new T.SphereGeometry(.128, 20, 10, 0, 7, 0, p.lid), k); l.scale.set(.92, 1.13, .72); } return e; });
  const brow = ['fernanda', 'raissa', 'ana', 'nova'].includes(p.style) ? .045 : p.style === 'vitor' ? .05 : .075;
  const brows = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .23, .76, .52); head.add(b); if (p.style === 'matheus' && s < 0) { box(b, .16, brow, .06, h, -.06, 0, 0, .025); box(b, .06, brow, .06, h, .095, 0, 0, .02); } else if (p.style === 'joao') { const a = box(b, .15, .058, .06, h, s * -.045, .004, 0, .028), c = box(b, .13, .044, .06, h, s * .07, 0, 0, .021); a.rotation.z = s * .14; c.rotation.z = s * -.2; } else if (p.style === 'miguel') { const a = box(b, .17, .078, .06, h, s * -.05, -.012, 0, .035), c = box(b, .16, .055, .06, h, s * .085, -.012, 0, .026); a.rotation.z = s * .1; c.rotation.z = s * -.24; b.scale.x = 1.08; } else box(b, .26, brow, .06, p.sobr || h, 0, 0, 0, .022); return b; });
  let mouth;
  if (p.smile) { // sorriso aberto, com os dentes em cima
    mouth = new T.Group(); mouth.position.set(0, .235, .475); head.add(mouth); const w = .17 * p.smile, half = (r, d) => { const s = new T.Shape(); s.moveTo(-r, 0); s.quadraticCurveTo(0, -.035, r, 0); s.bezierCurveTo(r * .85, -d, -r * .85, -d, -r, 0); return new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .01, bevelSegments: 2 }); };
    add(mouth, half(w, .19), p.style === 'ana' || p.style === 'raissa' ? '#b04a50' : '#a85a4e'); add(mouth, half(w * .86, .125), '#ffffff', 0, -.012, .018);
  } else if (p.style === 'nova') { // sorriso fechado
    mouth = new T.Group(); mouth.position.set(0, .2, .495); head.add(mouth); const t = (y, r, c, w) => { const m = add(mouth, new T.TubeGeometry(new T.CatmullRomCurve3([[-w, y + .042, -.025], [-w * .55, y + .008, .004], [0, y, .012], [w * .55, y + .008, .004], [w, y + .042, -.025]].map(q => new T.Vector3(...q))), 24, r, 8), c); m.scale.z = .7; }; t(.02, .017, '#b9525c', .135); t(-.006, .024, '#cf6d77', .09);
  } else if (p.style === 'fernanda') { mouth = new T.Group(); mouth.position.set(0, .19, .49); head.add(mouth); for (const q of [-1, 1]) ball(mouth, .075, '#a8464c', q * .05, .022, 0, 1.15, .42, .5).rotation.z = q * -.12; ball(mouth, .1, '#b9535a', 0, -.02, 0, 1.15, .4, .5); }
  else { mouth = new T.Group(); mouth.position.set(0, .19, .49); head.add(mouth); box(mouth, .27, .055, .06, '#8c4a40', 0, 0, 0, .026); ball(mouth, .08, '#b06a5e', 0, -.025, .005, 1.2, .4, .5); }
  HAIR[p.style](g, head, h); if (p.face) head.scale.set(...p.face);
  // sentados na cadeira: coxas para a frente, canelas até o chão
  const legs = new T.Group(); legs.position.y = -.78; legs.scale.x = p.largo ? 1.5 : 1; box(g, .98 * L, .3, .62 * L, p.calca, 0, -.74, 0, .13); if (p.saia) box(g, .92, .34, .95, p.calca, 0, -.7, .4, .14);
  for (const s of [-1, 1]) {
    box(g, .4 * L, .33 * (L + 1) / 2, .98, p.calca, s * .25 * (p.largo ? 1.5 : 1), -.72, .42, .14); box(legs, p.curta ? .24 : .32, 1.34, (p.curta ? .25 : .33) * (p.largo ? 1.4 : 1), p.curta ? k : p.calca, s * .25, -.62, .76, .12);
    box(legs, .33, .2, .54, p.pe, s * .25, -1.38, .86, .09); box(legs, .35, .06, .57, p.pe === '#f4f1e6' ? '#c9cdd0' : '#f4f1e6', s * .25, -1.485, .86, .025);
  }
  const seat = new T.Group(); seat.position.y = -.15; if (p.largo) seat.scale.z = 1.2; chair(seat); legs.add(seat); g.add(legs);
  for (const s of [-1, 1]) { const a = new T.Group(), nu = p.bare || p.um || p.tomara; a.position.set(s * (p.largo ? .43 * L : .53), .2, .08); { const w = p.largo ? 1.45 : 1; a.scale.set(w, 1, w); } box(a, nu ? .23 : .27, .5, nu ? .24 : .28, nu ? k : p.shirt, 0, -.16, 0, .11); box(a, .2, .55, .2, k, 0, -.5, 0, .09); ball(a, .15, k, 0, -.82, 0); a.rotation.set(-1.22, 0, s * -.32); g.add(a); arms.push(a); }
  g.userData = { p, legs, head, arms, eyes, brows, mouth, torso, t: Math.random() * 9, blink: 2, act: null, mood: 0, talk: 0, fold: 0, look: 0 };
  return g;
}
function pose(g, dt) {
  const u = g.userData, { head, arms, brows, mouth, eyes } = u; u.t += dt;
  const t = calm ? 0 : u.t; let hx = Math.sin(t * 1.1) * .025, hy = u.look + Math.sin(t * .47) * .1, hz = Math.sin(t * .8) * .03;
  const s0 = u.seg = (u.seg || 0) + ((u.leque ? 1 : 0) - (u.seg || 0)) * Math.min(1, dt * 7), v0 = Math.sin(t * 1.3) * .02; // segurando as cartas em leque com a mão esquerda
  let R = [-1.22, 0, -.32], L = [-1.22 - (.3 + v0) * s0, 0, .32 + .2 * s0], mw = 1, mh = 1;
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
      case 'truco': { const up = step(0, .28, k) * (1 - step(.4, .52, k)), bate = step(.42, .52, k) * (1 - step(.8, 1, k)); g.position.y = (u.y || 0) + .42 * up; R = [-1.22 - 1.75 * up + .45 * bate, 0, -.32 + .2 * up]; L = [-1.22 - 1.75 * up + .45 * bate, 0, .32 - .2 * up]; hx += -.28 * up + .2 * bate; mh = 1 + 3 * Math.min(1, up + bate); break; } // levanta e bate as duas mãos na mesa
      case 'bebe': { // pega o copo, leva à boca, vira com a cabeça para trás e faz careta
        const pega = step(0, .16, k) * (1 - step(.16, .36, k)), sobe = step(.16, .38, k) * (1 - step(.74, .9, k)), vira = step(.38, .52, k) * (1 - step(.68, .8, k)), eca = step(.76, .84, k) * (1 - step(.93, 1, k));
        R = [-1.22 + .28 * pega - 1.02 * sobe - .3 * vira, 0, -.32 - .17 * sobe]; hx += .16 * pega - .1 * sobe - .5 * vira + .14 * eca; hy = hy * (1 - sobe) + Math.sin(u.t * 26) * .22 * eca; mh = 1 + 1.6 * vira + .8 * eca; u.aperta = Math.max(vira * .8, eca); break;
      }
      case 'triste': hx += .5 * w; break;
    }
    if (a.k >= 1) { u.act = null; u.aperta = 0; g.position.y = u.y || 0; }
  }
  if (u.talk > 0) { u.talk -= dt; mh = 1 + 2.4 * Math.abs(Math.sin(u.t * 15)); }
  if (u.tonto) { hz += Math.sin(t * 1.7) * .15 * u.tonto; hx += Math.cos(t * 1.3) * .07 * u.tonto; } // a pinga vai subindo
  if (u.roda) { hz += Math.sin(u.t * 9) * .38 * u.roda; hx += Math.cos(u.t * 9) * .3 * u.roda; } if (u.cai) { // apagou na cadeira: tronco e cabeça para trás, braços soltos, roncando de boca aberta
    const c = u.cai, r = Math.sin(t * 1.5), m = (a, b) => a.map((x, i) => x + (b[i] - x) * c); R = m(R, [.12 + r * .03, 0, .3]); L = m(L, [.12 + r * .03, 0, -.3]); hx += (-.62 + r * .05 - hx) * c; hy *= 1 - c; hz += (.3 - hz) * c; mh = 1 + c * (1.5 + r * .7);
  }
  hx += u.fold * .1;
  head.rotation.set(hx, hy, hz); arms[1].rotation.set(...R); arms[0].rotation.set(...L); mouth.scale.set(mw, u.p.smile ? 1 + (mh - 1) * .3 : mh, 1);
  const deita = -.4 * (u.cai || 0); g.rotation.x = u.cai ? deita : -.13 * u.fold; u.legs.rotation.x = -deita; g.rotation.z = Math.sin(t * .95) * .05 * (u.tonto || 0) * (u.cai ? 0 : 1);
  if (u.cai) { const z = g.scale.x, py = -.78 * z, dy = py * (1 - Math.cos(deita)), dz = -py * Math.sin(deita) + .1 * u.cai; g.position.set(u.bx + Math.sin(g.rotation.y) * dz, dy, u.bz + Math.cos(g.rotation.y) * dz); } // gira pelo quadril; a cadeira e os pés ficam no lugar
  u.blink -= dt; const b = u.blink < .12 || u.cai > .5 ? .1 : (u.tonto > .45 ? .72 : 1) * (1 - .8 * (u.aperta || 0)); if (u.blink < 0) u.blink = 2 + Math.random() * 3;
  for (const e of eyes) e.scale.y = b * (u.fold ? .65 : 1);
  brows[0].rotation.z = -u.mood * .3; brows[1].rotation.z = u.mood * .3; brows.forEach(x => x.position.y = .76 + (u.mood < 0 ? .06 : 0));
}

function dog(g, x, y, z) {
  const d = new T.Group(); d.position.set(x, y, z); d.rotation.y = -.5; g.add(d); const cc = mat('#b87432', { roughness: .9 });
  ball(d, .5, cc, 0, .3, 0, 1.4, .62, .9); ball(d, .3, cc, .72, .28, .2, 1, .85, .9); ball(d, .15, '#dcb27c', .98, .22, .28); ball(d, .055, '#231712', 1.12, .25, .3); box(d, .1, .26, .2, '#8a5522', .68, .36, .46, .05); const tail = box(d, .5, .1, .1, cc, -.8, .2, .3, .05); tail.rotation.y = .6;
  return d;
}
// tábuas pregadas lado a lado
const plank = c => phys('#fff', { roughness: .72, map: tex(512, 512, (g, w) => { const r = dice(31), k = new T.Color(c); for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = '#' + k.clone().offsetHSL((r() - .5) * .02, 0, (r() - .5) * .1).getHexString(); g.fillRect(x, 0, 64, w); for (let j = 0; j < 16; j++) { g.strokeStyle = r() < .5 ? 'rgba(60,34,14,.16)' : 'rgba(255,240,210,.14)'; g.lineWidth = 1 + r() * 2; const q = x + 5 + r() * 54; g.beginPath(); g.moveTo(q, 0); g.bezierCurveTo(q + r() * 6, w / 3, q - r() * 6, w * .66, q, w); g.stroke(); } g.fillStyle = 'rgba(48,26,10,.7)'; g.fillRect(x, 0, 3, w); g.fillRect(x, r() * w, 64, 3); } }, [3, 2]) });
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
  const pav = plane(3, 124, mat('#fff', { map: tex(256, 256, (c, w) => { c.fillStyle = '#a89a80'; c.fillRect(0, 0, w, w); speck(500, .06, 6)(c, w); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#cbb48c'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#6c604c'; c.lineWidth = 4; c.strokeRect(0, 0, w, w); }, [2, 83]) }), X - 1.5, F - .02, -13, 0, -Math.PI / 2); claro(pav.material, .25);
  box(g, .22, .24, 124, '#c9bb9c', X - 3.05, F - .12, -13, .03); plane(9, 134, mat('#fff', { roughness: .95, emissive: '#3a2c1c', map: tex(256, 256, (c, w) => { c.fillStyle = '#6b6357'; c.fillRect(0, 0, w, w); const r = dice(3); for (let i = 0; i < 1600; i++) { c.fillStyle = r() < .5 ? 'rgba(30,26,22,.25)' : 'rgba(200,180,140,.18)'; c.fillRect(r() * w, r() * w, 3, 3); } }, [4, 54]) }), X - 7.6, F - .22, -13, 0, -Math.PI / 2); box(g, 2.6, .22, 124, '#b9a988', X - 13.3, F - .12, -13, .03);
  const fach = (cor, bar, o) => claro(mat('#fff', { roughness: .92, map: tex(512, 512, (c, w) => { const r = dice(o.length * 91 + 5); c.fillStyle = cor; c.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { const x = r() * w, q = 12 + r() * 40, y = r() * w; const G = c.createLinearGradient(0, y, 0, y + q * 4); G.addColorStop(0, 'rgba(60,35,15,.2)'); G.addColorStop(1, 'rgba(60,35,15,0)'); c.fillStyle = G; c.fillRect(x, y, q, q * 4); } c.fillStyle = bar; c.fillRect(0, 440, w, 72); const jan = (x, y, a, b) => { c.fillStyle = '#f0dfb8'; c.fillRect(x - 8, y - 8, a + 16, b + 16); c.fillStyle = '#2b3a3a'; c.fillRect(x, y, a, b); c.strokeStyle = '#d9c391'; c.lineWidth = 5; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x + a * i / 5, y); c.lineTo(x + a * i / 5, y + b); c.stroke(); } }; jan(60, 70, 120, 110); jan(320, 70, 120, 110); if (o === 'loja') { c.fillStyle = '#7c7a70'; c.fillRect(50, 270, 250, 242); c.strokeStyle = '#5a584f'; c.lineWidth = 4; for (let y = 280; y < 512; y += 14) { c.beginPath(); c.moveTo(50, y); c.lineTo(300, y); c.stroke(); } c.fillStyle = '#4a2c1a'; c.fillRect(360, 300, 100, 212); } else { jan(70, 280, 140, 110); c.fillStyle = '#56321c'; c.fillRect(310, 280, 120, 232); } }) }), .8);
  [['#c9a24f', '#6b4a2a', 'casa', 7, 7.4], ['#86a88c', '#4a6650', 'loja', 7.4, 8.4], ['#d07a5a', '#74331f', 'casa', 6.4, 6.2], ['#e0c48a', '#8a6236', 'loja', 7, 8], ['#8fb0ac', '#3f5c56', 'casa', 6.6, 6.6], ['#d98a5c', '#8c3b26', 'loja', 6.4, 7], ['#e3c071', '#5c7a63', 'casa', 5.4, 5.2], ['#7fa394', '#3f5c56', 'loja', 7, 8.6], ['#d9b48c', '#7d4a34', 'casa', 6, 6], ['#c7674a', '#5a2c22', 'loja', 6.6, 7.6], ['#e8d3a0', '#80613c', 'casa', 7, 9.5], ['#9db08a', '#4f5f45', 'loja', 8, 7]].reduce((z, [a, b, o, w, h], i) => { const q = mat(a, { roughness: .95 }), m = new T.Mesh(new T.BoxGeometry(7, h, w), [fach(a, b, o), q, q, q, q, q]); m.position.set(X - 18, F + h / 2, z - w / 2); g.add(m); off(box(g, 7.3, .3, w + .2, '#c9a878', X - 18, F + h, z - w / 2, .04)); if (o === 'loja') { const t = off(box(g, 1.7, .08, w * .55, i ? '#2c6b8c' : '#e0b23a', X - 13.8, F + 3.7, z - w * .32, .02)); t.rotation.z = .28; } return z - w - .1; }, 40.9);
  // o fim da rua, postes, fios e árvores
  off(box(g, 30, 12, 2, mat('#c99d6a'), X - 9, F + 5, -58, .1)); const fio = (y, o) => { const l = []; for (let z = 37; z > -50; z -= 1) l.push(new T.Vector3(X - 11.9 + o, F + y - Math.sin(((37 - z) % 14.5) / 14.5 * Math.PI) * .55, z)); off(add(g, new T.TubeGeometry(new T.CatmullRomCurve3(l), 180, .025, 4), '#2a211a')); }; fio(8.2, 0); fio(8.6, .4); fio(8.6, -.4);
  for (let i = 0; i < 6; i++) { const z = 37 - i * 14.5; off(cyl(g, .13, .18, 9.4, '#8f8069', X - 11.9, F + 4.7, z, 10)); off(box(g, 1.3, .12, .12, '#5b4630', X - 11.9, F + 8.6, z, .02)); off(cyl(g, .28, .28, .7, '#7d8078', X - 11.6, F + 7.6, z, 14)); }
  const folha = ['#6f8a3a', '#86993f', '#566f30'].map(c => mat(c, { roughness: .95 })), r = dice(41); for (const [x, z, k] of [[X - 12.4, -13, 1], [X - 2.2, -17, 1.2], [X - 12.6, -30, 1.3], [X - 12.5, 2.2, 1.15], [X - 12.5, 16, 1.2]]) { off(cyl(g, .16 * k, .26 * k, 3.6 * k, '#5a3b22', x, F + 1.8 * k, z, 9)); for (let i = 0; i < 16; i++) off(add(g, new T.IcosahedronGeometry((.7 + r() * .6) * k, 1), folha[i % 3], x + (r() - .5) * 3 * k, F + (3.7 + r() * 1.7) * k, z + (r() - .5) * 3 * k)); }
  // o outro lado do bar: fundo da rua, parede de trás, fachada vizinha e teto. São faces de um lado só: somem quando a câmera está atrás delas
  off(box(g, 30, 12, 2, mat('#b98a5e'), X - 9, F + 5, 50, .1)); const viz = plane(38, 8, fach('#cf9a62', '#7d4a34', 'vizinho'), X, F + 4, 29.1, -Math.PI / 2); viz.material.map.wrapS = T.RepeatWrapping; viz.material.map.repeat.set(5, 1);
  plane(14.2, 3.1, tile([16.7, 3.65]), X + 7.1, F + 1.55, 10, Math.PI); plane(14.2, 6, wall([1, 1]), X + 7.1, F + 6.1, 10, Math.PI); plane(14.6, 6.8, rip, X + 7.2, F + 7.5, 6.6, 0, Math.PI / 2);
  const quadro = (w, h, y, p, ry, fn) => { const D = ry ? -Math.PI / 2 : Math.PI, q = plane(w, h, mat('#fff', { roughness: .8, map: tex(w * 160, h * 160, (c, W, H) => { c.fillStyle = '#5a2c18'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(11, 11, W - 22, H - 22); c.clip(); c.textAlign = 'center'; fn(c, W, H); c.restore(); }) }), ry ? 9.54 : p, F + y, ry ? p : 9.95, D); return q; };
  const cartaz = (f, t, a, b, u) => (c, W, H) => { c.fillStyle = f; c.fillRect(0, 0, W, H); c.fillStyle = t; a.forEach((l, i) => { c.font = b[i] + 'px ' + (i ? BODY : HAND); c.fillText(l, W / 2, H * u[i]); }); };
  const janela = (c, W, H) => { const k = c.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#f7c777'); k.addColorStop(1, '#e8935a'); c.fillStyle = k; c.fillRect(0, 0, W, H); c.fillStyle = '#7a8f4a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(i * W / 8, H * .98, W * .13, 0, 7); c.fill(); } c.strokeStyle = '#5a2c18'; c.lineWidth = 14; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H * .45); c.lineTo(W, H * .45); c.stroke(); };
  quadro(2.3, 1.7, 4.75, 1.4, 1, cartaz('#12406f', '#f7e7b8', ['Fiado', 'só amanhã'], [104, 48], [.5, .78])); quadro(1.5, 2, 4.7, -1.9, 1, cartaz('#f0dfb8', '#a3271a', ['Truco', 'toda sexta, 19h', 'traga sua dupla'], [60, 27, 27], [.36, .6, .74])); quadro(2.4, 2, 4.8, 5, 1, janela); quadro(1.4, 1.8, 4.7, 8.2, 1, cartaz('#b8321f', '#fff1cf', ['Pastel', 'feito na hora'], [52, 28], [.48, .7]));
  quadro(2.4, 2, 4.8, -1.5, 0, janela); quadro(2.4, 2, 4.8, 6.6, 0, janela); quadro(1.7, 4, 2, 2.6, 0, (c, W, H) => { c.fillStyle = '#7c4020'; c.fillRect(0, 0, W, H); c.strokeStyle = '#4f2712'; c.lineWidth = 7; for (const y of [.07, .53]) c.strokeRect(W * .16, H * y, W * .68, H * .39); c.fillStyle = '#e8b52c'; c.beginPath(); c.arc(W * .86, H * .5, 10, 0, 7); c.fill(); });
  // fusquinha estacionado do outro lado da rua
  { const k = new T.Group(); k.position.set(X - 10.4, F - .2, 1.2); k.rotation.y = .04; g.add(k); const az = phys('#4f93a8', { roughness: .3, clearcoat: .8 }), esc = mat('#1f1a18'), cr = mat('#d9dcd8', { metalness: .7, roughness: .3 }), vd = mat('#26343a', { roughness: .15 }); off(ball(k, 1, az, 0, .95, 0, .92, .62, 2.05)); off(ball(k, 1, az, 0, 1.42, -.1, .78, .72, 1.12)); for (const q of [-1, 1]) { off(ball(k, 1, vd, q * .1, 1.52, -.1, .74, .5, .88)); off(box(k, .1, .1, 2.2, cr, q * .92, .62, 0, .04)); for (const z of [-1.25, 1.25]) { off(ball(k, 1, az, q * .68, .72, z, .32, .5, .62)); const p = off(cyl(k, .42, .42, .26, esc, q * .78, .42, z, 18)); p.rotation.z = Math.PI / 2; const w = off(cyl(k, .22, .22, .28, cr, q * .78, .42, z, 14)); w.rotation.z = Math.PI / 2; } off(ball(k, .16, '#fff3d0', q * .55, .98, 1.72)); } for (const z of [-2, 2]) off(box(k, 1.5, .14, .12, cr, 0, .6, z, .05)); }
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
  const d = dog(g, 4.6, F, -3.2);
  return { g, tick(now) { if (calm) return; d.children[0].scale.y = .62 + Math.sin(now / 900) * .025; raio.uniforms.t.value = now / 1000; poeira.position.set(Math.sin(now / 9000) * .4, Math.sin(now / 5200) * .15, 0); } };
}

// sala de luzes invisível: é ela que aparece nos reflexos do vidro, do metal e do verniz
function room(R, mar) {
  const s = new T.Scene(), p = new T.PMREMGenerator(R), b = (c, k, w, h, d, x, y, z, side) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: side || T.FrontSide })); m.position.set(x, y, z); s.add(m); };
  if (mar) { b('#9fd0de', .9, 20, 12, 20, 0, 2, 0, T.BackSide); b('#fff4dc', 11, 5, .2, 4, -3, 7.6, 3); b('#e9d3a4', .8, 19, .2, 19, 0, -3.8, 0); b('#39a7b0', 1, 19, 2.5, .2, 0, -1.5, -9.6); b('#ffffff', 5, .2, 5, 9, -9.7, 4, 2); const t = p.fromScene(s, .03).texture; p.dispose(); return t; }
  b('#5b4636', .55, 20, 12, 20, 0, 2, 0, T.BackSide); b('#ffe2b0', 14, 4, .2, 3, -2, 7.6, 2); b('#ffcf90', 6, .2, 3, 5, 9.6, 3, 2); b('#ffb060', 9, .2, 7, 12, -9.7, 2, 0); b('#ff6a3a', 4, 6, .5, .2, 0, 4, -9.6); b('#b8412f', .5, 19, .2, 19, 0, -3.8, 0);
  const t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
export function createScene(canvas, cen) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.12;
  const post = createPost(R); let q = post.ok ? 3 : 0; try { q = Math.min(q, +(localStorage['papo.q'] ?? 3)); } catch { /* sem armazenamento */ } if (self.PAPO_Q != null) q = self.PAPO_Q;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .6, 260), degrade = (...l) => tex(8, 256, (c, w, h) => { const k = c.createLinearGradient(0, 0, 0, h); l.forEach((x, i) => k.addColorStop(i / (l.length - 1), x)); c.fillStyle = k; c.fillRect(0, 0, w, h); });
  // cada cenário traz o céu, a luz e o acabamento dele; só é montado quando alguém escolhe
  const CEN = {
    bar: { faz: bar, ceu: ['#8fb0a6', '#f0cf8c', '#f7ab54'], refl: .34, fog: ['#eeb068', 15, 95], hemi: ['#ffe6c6', '#7a4a30', .85], sol: ['#ffc27a', 6.4, -14, 4.9, 5.2], contra: ['#8cc0c4', 1, 7, 4, 3], lamp: 1, post: { brilho: 1, desf: .7, quente: .95 } }, // sol baixo entrando pela rua
    praia: { faz: x => praia(x, { NOISE, mat, add, box, cyl, ball, tex, phys, wood, GLASS, glow, dice, chair, dog, plank, HAND, BODY, calm }), ceu: ['#3f9bd3', '#86c8e4', '#d3ecea'], refl: .3, fog: ['#bfe0e2', 55, 230], hemi: ['#dff1ff', '#c08a50', .95], sol: ['#ffeec8', 4.1, -10, 8.5, 7], contra: ['#ffd9a0', 1.1, 8, 4, -5], lamp: 0, post: { brilho: .1, desf: .22, quente: 1 } }, // manhã de sol
  };
  const hemi = new T.HemisphereLight(), key = new T.DirectionalLight(), rimL = new T.DirectionalLight(); key.target.position.set(0, 0, -1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -7, near: 1, far: 34 }); sc.add(hemi, key, key.target, rimL);
  const lamps = [['#ffc07a', 9, 1, 3.4, -3.4], ['#ffb070', 9, 5.5, 2.4, -4.2], ['#ffd2a0', 15, -1.5, 2.6, 4.8]].map(([c, k, x, y, z]) => { const l = new T.PointLight(c, k, 11, 1.8); l.position.set(x, y, z); l.userData.k = k; sc.add(l); return l; });
  let env = null, qual = '';
  function cenario(n) {
    if (!CEN[n]) n = 'bar'; if (n === qual) return; qual = n; const c = CEN[n]; if (env) env.g.visible = false; c.env ??= c.faz(sc); env = c.env; env.g.visible = true;
    sc.background = c.bg ??= degrade(...c.ceu); sc.environment = c.amb ??= room(R, n === 'praia'); sc.environmentIntensity = c.refl; sc.fog = new T.Fog(...c.fog);
    hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2]; for (const [l, d] of [[key, c.sol], [rimL, c.contra]]) { l.color.set(d[0]); l.intensity = d[1]; l.position.set(d[2], d[3], d[4]); } lamps.forEach(l => { l.intensity = l.userData.k * c.lamp; }); post.tom(c.post); if (S.cam) layout();
  }
  const G = new T.Group(); sc.add(G);
  // mesa amarela de metal
  const table = new T.Group(); G.add(table);
  const top = cyl(table, 1, 1, .12, phys('#fff', { roughness: .38, clearcoat: .9, clearcoatRoughness: .16, map: tex(1024, 1024, (c, w) => { c.fillStyle = '#ffb400'; c.fillRect(0, 0, w, w); c.strokeStyle = '#c0231a'; c.lineWidth = 15; c.beginPath(); c.arc(w / 2, w / 2, w * .455, 0, 7); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#e08f00'; c.font = '118px ' + HAND; c.fillText('Papo Cabeça', w / 2, w * .3); }) }), 0, -.06, 0, 64); top.rotation.y = Math.PI / 2;
  const rim = new T.Mesh(new T.TorusGeometry(1, .035, 12, 96), mat('#d9dee2', { metalness: .9, roughness: .25 })); rim.rotation.x = Math.PI / 2; rim.position.y = -.05; table.add(rim);
  const FERRO = mat('#a9b0b5', { metalness: .85, roughness: .32 }); cyl(G, .16, .16, 2.1, FERRO, 0, -1.2, 0, 32); cyl(G, .9, 1, .1, FERRO, 0, -2.24, 0, 48);
  const CHOPP = phys('#f5ad1c', { transparent: true, opacity: .9, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, emissive: '#7a3c00', emissiveIntensity: .35, envMapIntensity: 1.6 });
  const props = new T.Group(), play = new T.Group(), copos = new T.Group(); G.add(props, play, copos);
  const VIDRO = phys('#e4f2ee', { transparent: true, opacity: .34, roughness: .08, envMapIntensity: .7, depthWrite: false }), copoG = new T.LatheGeometry([[0, 0], [.078, 0], [.088, .012], [.116, .268], [.114, .28], [.107, .28], [.104, .268], [.08, .05], [0, .045]].map(p => new T.Vector2(...p)), 28), PINGA = phys('#a83c04', { roughness: .35, envMapIntensity: .3, emissive: '#7a2600', emissiveIntensity: .3 });
  const S = { seats: [], rx: 2.9, rz: 2.2, board: [], hole: {}, bets: {}, pot: null, K: 2, tb: [], doses: {}, tonto: 0, cai: 0, pinga: false, ui: 200, portrait: false, pad: 0, lado: 0, perto: false, onframe: null };
  const v = new T.Vector3();
  cenario(cen);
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
      s.g.position.set(p.x, 0, p.z); s.g.userData.y = 0; s.g.userData.bx = p.x; s.g.userData.bz = p.z; s.g.rotation.order = 'YXZ'; s.g.rotation.y = Math.atan2(-p.x, -p.z + (S.portrait ? 1.2 : 1.6)); const z = S.portrait ? .84 : 1; s.g.scale.setScalar(z); s.g.userData.legs.scale.y = (2.3 / z - .78) / 1.52; // os pés chegam ao chão
    });
    props.clear();
    S.seats.forEach((s, i) => { if (S.pinga || S.portrait && Math.abs(s.a) > 1.5) return; const p = at(s.a + (s.a < 0 ? -1 : 1) * .22, .86); const gl = new T.Group(); gl.position.copy(p); cyl(gl, .1, .075, .26, CHOPP, 0, .13, 0, 24); cyl(gl, .102, .1, .06, '#fffbe8', 0, .28, 0, 24); props.add(gl); });
    const bt = (x, z) => { const b = new T.Group(); b.position.set(x * S.rx, 0, z * S.rz); cyl(b, .13, .13, .5, GLASS('#6b320c'), 0, .25, 0, 28); cyl(b, .05, .13, .22, GLASS('#6b320c'), 0, .6, 0, 28); cyl(b, .05, .05, .18, GLASS('#6b320c'), 0, .79, 0, 20); cyl(b, .134, .134, .22, '#fff4d6', 0, .26, 0, 28); cyl(b, .1355, .1355, .07, '#c62d22', 0, .26, 0, 28); props.add(b); };
    bt(-.42, -.6); if (!S.portrait && qual !== 'praia') bt(-.52, -.52);
    if (qual === 'praia') { const c = new T.Group(); c.position.set(-.1 * S.rx, 0, -.74 * S.rz); c.scale.setScalar(.85); ball(c, .23, '#6fa03a', 0, .21, 0, 1, 1.05, 1); cyl(c, .13, .17, .06, '#f3efd8', 0, .42, 0, 18); const k = cyl(c, .014, .014, .42, '#e0402f', .05, .58, 0, 8); k.rotation.z = -.25; props.add(c); }
    const pr = new T.Group(); pr.position.set(.46 * S.rx, 0, -.58 * S.rz); cyl(pr, .3, .2, .08, '#f4f1e6', 0, .04, 0, 24); for (let i = 0; i < 16; i++) ball(pr, .05, '#c98b45', Math.cos(i * 2.4) * .05 * Math.sqrt(i), .1, Math.sin(i * 2.4) * .05 * Math.sqrt(i), 1.4, 1, 1); props.add(pr);
    // câmera: cabe a mesa inteira com as cabeças
    const la = (w - S.lado) / (h * vis), fov = cam.fov * Math.PI / 180, need = S.rx + (S.portrait ? 1.2 : .72) - (S.lado ? -.35 : S.pad ? .5 : 0);
    const dir = new T.Vector3(S.pad ? .1 : .05, S.portrait ? .52 : .42, 1).normalize(), look = new T.Vector3(0, S.portrait ? .45 : .66, S.portrait ? -.1 : -.3);
    const dist = Math.max(S.pad ? 5.6 : S.portrait ? 7.2 : 6.3, need / (Math.tan(fov / 2) * la)) / vis;
    cam.aspect = w / h; S.cam = look.clone().addScaledVector(dir, dist * 1.02); S.look = look;
    if (S.pad && S.perto && n) { const g = S.seats[0].g, k = g.scale.x; look.set(0, 1.02 * k, g.position.z); S.cam = look.clone().addScaledVector(new T.Vector3(.16, .1, 1).normalize(), Math.max(3.9, 1.15 / (Math.tan(fov / 2) * la)) * k / vis); } // de perto na escolha do personagem
    if (S.voo) cam.clearViewOffset(); else cam.setViewOffset(w, h, -S.lado / 2, (ui - S.pad) / 2, w, h);
    cam.updateProjectionMatrix(); place();
  }
  const far = (i, o) => { const a = angle(i); return a < 0 ? a + o : a - o; }; // desvia para o fundo, longe das cartas da mesa
  const bz = () => S.portrait ? 1.12 : .82;
  // cartas deitadas na mesa: cm = as jogadas (no celular em pé a mesa fica longe, então crescem), CB = as cinco do poker
  const CB = .74, cm = () => S.portrait ? .82 : .6, bpos = i => new T.Vector3((i - 2) * .69 * CB, .012, bz());
  const hpos = (i, k, open) => { const a = angle(i), p = at(a, open ? .66 : .7, .015 + k * .012); const s = open ? .3 : S.K > 2 ? .09 : .16; p.x += (2 * k - S.K + 1) * s; return p; };
  // carta jogada para entre o centro e quem jogou; i = null é a vira. x.j = o desvio de cada arremesso
  // leque na mão de quem joga: as costas das cartas viradas para a mesa
  const q1s = new T.Quaternion(), q2s = new T.Quaternion(), EX = new T.Vector3(1, 0, 0), EY = new T.Vector3(0, 1, 0), EZ = new T.Vector3(0, 0, 1), LEQ = .62;
  const leque = (i, k, n) => {
    if (S.hole[i]?.[k]?.userData.testa) { const g = S.seats[i].g, h = g.userData.head, p = new T.Vector3(0, 1.04, .74), q = new T.Quaternion(); g.updateMatrixWorld(true); h.localToWorld(p); h.getWorldQuaternion(q); return { p, q: q.multiply(q1s.setFromAxisAngle(EX, 1.45)), z: g.scale.x * (S.portrait ? 1.05 : .72) }; }
    const g = S.seats[i].g, z = g.scale.x, p = new T.Vector3(0, -.86, 0); g.updateMatrixWorld(true); g.userData.arms[0].localToWorld(p);
    const q = g.quaternion.clone().multiply(q1s.setFromAxisAngle(EX, S.voo && S.hole[i]?.[k]?.userData.x != null ? 1.95 : 1.2)).multiply(q2s.setFromAxisAngle(EY, -(k - (n - 1) / 2) * (n > 3 ? .24 : .3)));
    p.add(new T.Vector3(.04, .02 + k * .012, -.36 * LEQ * 1.05).applyQuaternion(q).multiplyScalar(z)); if (S.hole[i]?.[k]?.userData.x != null) q.multiply(q2s.setFromAxisAngle(EZ, Math.PI)); return { q, p, z: z * LEQ }; // com a frente de verdade: ela fica virada para o dono
  };
  const segura = () => S.seats.forEach((s, i) => { const l = S.hole[i] || []; s.g.userData.leque = l.some(c => !c.userData.open && !c.userData.testa); l.forEach((c, k) => { if (!c.userData.mao) return; const f = leque(i, k, l.length); c.position.copy(f.p); c.quaternion.copy(f.q); c.scale.setScalar(f.z); }); });
  const tpos = (i, j) => { const p = i == null ? new T.Vector3(0, 0, -.08) : i < 0 ? new T.Vector3(0, 0, S.rz * .45) : at(angle(i), .36 + .16 * Math.min(1, Math.abs(angle(i)))); p.y = .012; if (j) { p.x += j.x; p.z += j.z; p.y += j.n * .01; } return p; };
  const jeito = () => ({ x: (Math.random() - .5) * .1, z: (Math.random() - .5) * .08, r: (Math.random() - .5) * .5, n: S.tb.length });
  // arremesso: sobe em arco girando, bate na mesa antes do ponto final, quica baixinho e escorrega até o atrito parar
  function lanca(c, to, ry, ms, alto = .75) {
    const o = c.position.clone(), z0 = c.rotation.z, x0 = c.rotation.x, d = to.clone().sub(o).setY(0), cai = to.clone().addScaledVector(d, -.2), giro = (Math.random() < .5 ? -1 : 1) * (2.2 + Math.random() * 1.6), bat = .52, tor = (Math.random() - .5) * .5; ms *= 1.55;
    return tween(ms, k => {
      if (k < bat) { const e = k / bat, h = 4 * e * (1 - e); c.position.lerpVectors(o, cai, e); c.position.y = o.y + (to.y - o.y) * e * e + alto * h * (.55 + .45 * (1 - e)); c.rotation.set(x0 * (1 - e) - .5 * h, ry + giro * (1 - e), z0 * (1 - e * e) + tor * e); }
      else { const e = (k - bat) / (1 - bat), f = 1 - (1 - e) ** 3, q = Math.max(0, 1 - e * 1.7); c.position.lerpVectors(cai, to, f); c.position.y = to.y + Math.abs(Math.sin(e * Math.PI * 2.6)) * .1 * q * q + Math.abs(tor) * .31 * cm() * q; c.rotation.set(0, ry - giro * .1 * Math.sin(f * Math.PI), tor * q * Math.cos(e * 15)); }
      if (k >= 1) { c.position.copy(to); c.rotation.set(0, ry, 0); }
    });
  }
  const betp = i => i < 0 ? new T.Vector3(0, 0, S.rz * .8) : at(far(i, .2), .5);
  // copinhos de pinga: dois de fundo, ao lado de cada pessoa. O índice k conta do último a ser bebido
  const dpos = (i, k) => { const a = i < 0 ? 0 : far(i, -.3), p = i < 0 ? new T.Vector3(1.02, 0, S.rz * .74) : at(a, .85), c = (k >> 1) * .27, f = (k & 1) * .27; if (i < 0) { p.x += c; p.z -= f; } else { const l = angle(i) < 0 ? -1 : 1, n = Math.hypot(p.x, p.z); p.x += l * Math.cos(a) * c - p.x / n * f; p.z += l * Math.sin(a) * c - p.z / n * f; } return p; };
  const boca = i => { if (i < 0) return new T.Vector3(.1, 1.1, S.rz + 2.3); const g = S.seats[i].g, z = g.scale.x; return new T.Vector3(g.position.x + Math.sin(g.rotation.y) * .72 * z, .92 * z, g.position.z + Math.cos(g.rotation.y) * .72 * z); };
  // copo na mão de quem bebe; e = quanto já virou
  const naMao = (g, e, c, w = 1) => { g.updateMatrixWorld(true); const p = g.userData.arms[1].localToWorld(new T.Vector3(0, -.9, .05)); const z = g.scale.x, y = g.rotation.y; p.y += (-.1 + .27 * e) * z; p.x += Math.sin(y) * .24 * e * z; p.z += Math.cos(y) * .24 * e * z; c.position.lerp(p, w); c.rotation.set(-1.95 * e * w, g.rotation.y, 0, 'YXZ'); };
  const nivel = (c, f) => { const l = c.children[1]; l.visible = f > .02; l.scale.y = Math.max(.02, f); l.position.y = .235 - .09 * f; };
  // quem joga bebe na frente da câmera: a própria mão segura o copo
  let meu = null; const frente = (c, x, y, z, r) => {
    if (!meu) { meu = new T.Group(); meu.userData.k = S.pele; const k = SKIN(S.pele || '#d9a074'); ball(meu, .1, k, .04, .1, .07); box(meu, .15, 1.5, .15, k, .29, -.62, .13, .07).rotation.z = .32; copos.add(meu); }
    cam.updateMatrixWorld(); c.position.copy(cam.localToWorld(new T.Vector3(x, y, z))); c.quaternion.copy(cam.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), r));
    meu.visible = true; meu.position.copy(cam.localToWorld(new T.Vector3(x, y, z))); meu.quaternion.copy(cam.quaternion);
  };
  const vazio = c => { c.children[1].visible = false; c.rotation.set(0, 0, 0, 'XYZ'); c.position.y = 0; };
  const alto = (i, o) => { const k = 1 - o.n / o.l.length; if (i < 0) S.tonto = k; else if (S.seats[i]) S.seats[i].g.userData.tonto = k; };
  function place() { // reposiciona tudo ao mudar a tela
    for (const i in S.doses) S.doses[i].l.forEach((c, k) => { const p = dpos(+i, k); c.position.set(p.x, 0, p.z); }); for (const i in S.pal) if (S.pal[i]) S.pal[i].position.copy(ppos(+i));
    S.board.forEach((c, i) => c.position.copy(bpos(i))); S.tb.forEach(x => x.c.position.copy(tpos(x.i, x.j)));
    for (const i in S.hole) S.hole[i].forEach((c, k) => c.userData.open && c.position.copy(hpos(+i, k, true)));
    for (const i in S.bets) S.bets[i].position.copy(betp(+i)); if (S.pot) S.pot.position.copy(potp()); if (S.dealer != null) lemon.position.copy(lem(S.dealer));
  }
  const potp = () => new T.Vector3(0, 0, S.portrait ? -.35 : -.25);
  const lem = i => i < 0 ? new T.Vector3(-.95, 0, S.rz * .8) : at(far(i, S.portrait ? .34 : .27), .84);
  const ppos = i => i < 0 ? new T.Vector3(-.3, 0, S.rz * .84) : at(far(i, S.portrait ? .3 : .24), .6);
  const CC = ['#d8352a', '#2a86b8', '#2f8f4e', '#fff4d6'];
  function caps(n, bb) { const g = new T.Group(); let c = Math.min(24, Math.max(1, Math.round(n / bb * 1.5))); const per = 6; for (let i = 0; i < c; i++) { const s = i / per | 0, m = add(g, capGeo, CC[(s * 3 + i) % 4], (s % 3 - (Math.min(3, Math.ceil(c / per)) - 1) / 2) * .27, i % per * .058, (s / 3 | 0) * .26); m.rotation.y = i; } return g; }

  const api = {
    S, layout, tween, person, cenario,
    seat(list) { S.seats.forEach(s => G.remove(s.g)); S.seats = list.map(p => { const g = person(p); G.add(g); return { g, a: 0 }; }); layout(); },
    clear() { play.clear(); S.board = []; S.tb = []; S.hole = {}; S.bets = {}; S.pot = null; S.pal = {}; },
    dealer(i) { S.dealer = i; lemon.visible = true; return move(lemon, lem(i), 350, .4); },
    // testa = a carta vai para a testa, virada para os outros; x = que carta é
    dealTo(i, k, ms, testa, x) { const c = card(x); c.userData.testa = !!testa; if (!testa && x != null) c.userData.x = x; c.rotation.set(0, 0, 0); c.position.copy(S.dealer != null ? lem(S.dealer) : new T.Vector3()); c.position.y = .2; if (i < 0) { play.add(c); return move(c, new T.Vector3(k * .3 - .15, .4, S.rz + 1.6), ms, .5).then(() => play.remove(c)); } c.scale.setScalar(.5); play.add(c); const l = S.hole[i] ??= []; l.push(c); const o = c.position.clone(), q0 = c.quaternion.clone();
      return tween(ms, e => { if (!S.seats[i] || c.userData.mao || !l.includes(c)) return; const f = leque(i, l.indexOf(c), l.length); c.position.lerpVectors(o, f.p, e); c.position.y += Math.sin(e * Math.PI) * .4; c.quaternion.copy(q0).slerp(f.q, e); c.scale.setScalar(.5 + (f.z - .5) * e); if (e >= 1) c.userData.mao = true; }); },
    vira(x, ms) { S.tb = S.tb.filter(o => { if (o.i === null) play.remove(o.c); return o.i !== null; }); const c = card(x); c.position.copy(S.dealer != null ? lem(S.dealer) : new T.Vector3()); c.position.y = .2; c.rotation.z = Math.PI; c.scale.setScalar(cm()); play.add(c); const j = { x: 0, z: 0, r: .12, n: 0 }; S.tb.push({ i: null, c, j }); return lanca(c, tpos(null, j), j.r, ms, .5); },
    joga(i, x, h, ms) { const m = S.hole[i] || [], a = m.findIndex(c => c.userData.x === x), o = a < 0 ? m.pop() : m.splice(a, 1)[0], c = card(h ? null : x); c.scale.setScalar(cm()); if (o) { c.position.copy(o.position); play.remove(o); } else c.position.set(0, .5, S.rz + 1.3); if (i >= 0) c.rotation.x = .9; if (i >= 0 && !h && !o?.userData.testa) c.rotation.z = Math.PI; play.add(c); const j = jeito(); S.tb.push({ i, c, j }); return lanca(c, tpos(i, j), j.r + (i < 0 ? 0 : -angle(i) * .22), ms); },
    // destaca a carta que levou (w = lugar; null = empate) e depois recolhe
    leva(w) { for (const x of S.tb) if (x.i != null && x.i !== w) x.c.material = x.c.material.map((m, k) => k === 2 ? (m.userData.dim ??= Object.assign(m.clone(), { color: new T.Color('#9b937e') })) : m); },
    recolhe(w, ms) { const l = S.tb.filter(x => x.i != null); S.tb = S.tb.filter(x => x.i == null); const to = w == null ? new T.Vector3(0, .05, -.2) : w < 0 ? new T.Vector3(0, .2, S.rz + 1.4) : at(angle(w), .95, .1); return Promise.all(l.map(x => move(x.c, to, ms, .12, [0, Math.random() * 1.6 - .8, 0]).then(() => play.remove(x.c)))); },
    muck(i) { const cs = S.hole[i] || []; delete S.hole[i]; return Promise.all(cs.map(c => move(c, potp().setY(.02), 380, .3).then(() => play.remove(c)))); },
    reveal(i, cards) { return Promise.all((S.hole[i] || []).map((o, k) => { const c = card(cards[k]); c.userData.open = true; c.position.copy(o.position); c.rotation.set(0, 0, Math.PI); play.remove(o); play.add(c); S.hole[i][k] = c; c.scale.setScalar(.8); return move(c, hpos(i, k, true), 480, .7, [.12, 0, 0]); })); },
    board(cs, ms) { return Promise.all(cs.map((x, n) => { const i = S.board.length, c = card(x); c.position.set(0, .3, -S.rz * .6); c.rotation.z = Math.PI; c.scale.setScalar(CB); play.add(c); S.board.push(c); return new Promise(r => setTimeout(() => lanca(c, bpos(i), (Math.random() - .5) * .07, ms, .35).then(r), n * ms * .45)); })); },
    glow(cards, all) { S.board.forEach((c, i) => { const on = !cards || cards.includes(all[i]); c.position.y = bpos(i).y + (on && cards ? .06 : 0); c.material = c.material.map((m, k) => k === 2 && !on ? (m.userData.dim ??= Object.assign(m.clone(), { color: new T.Color('#9b937e') })) : m); }); },
    bet(i, n, bb, ms) { if (S.bets[i]) play.remove(S.bets[i]); if (!n) { delete S.bets[i]; return; } const g = caps(n, bb); S.bets[i] = g; play.add(g); g.position.copy(i < 0 ? new T.Vector3(0, .1, S.rz + .8) : at(angle(i), .95, .1)); return move(g, betp(i), ms, .35); },
    async collect(pot, bb, ms) { const b = Object.values(S.bets); S.bets = {}; await Promise.all(b.map(g => move(g, potp(), ms, .2).then(() => play.remove(g)))); if (S.pot) play.remove(S.pot); S.pot = pot ? caps(pot, bb) : null; if (S.pot) { S.pot.position.copy(potp()); play.add(S.pot); } },
    async award(i, n, bb, ms) { const g = caps(n, bb); g.position.copy(potp()); play.add(g); if (S.pot) { play.remove(S.pot); S.pot = null; } await move(g, i < 0 ? new T.Vector3(0, .2, S.rz + 1.4) : at(angle(i), .95), ms, .6); play.remove(g); },
    act(i, n, d = 1.6) { const s = S.seats[i]; if (s) s.g.userData.act = { n, d, k: 0 }; },
    // n copos cheios de um total; i = null tira todos
    doses(i, n, tot) {
      if (i == null) { copos.clear(); meu = null; S.doses = {}; S.tonto = S.cai = 0; return; } const v = S.doses[i]; if (v && v.n === n) return; v?.l.forEach(c => copos.remove(c));
      const o = S.doses[i] = { n, l: Array.from({ length: tot }, (_, k) => { const c = new T.Group(); c.add(new T.Mesh(copoG, VIDRO)); cyl(c, .1, .08, .18, PINGA, 0, .145, 0, 20); c.position.copy(dpos(i, k)); if (k >= n) vazio(c); copos.add(c); return c; }) }; alto(i, o);
    },
    async bebe(i, q, ms) { // vira q copos, um de cada vez
      const o = S.doses[i], de2 = new T.Vector3(); for (; o && q > 0 && o.n > 0; q--) {
        const c = o.l[--o.n], k = o.n, s = S.seats[i], p = dpos(i, k), solto = new T.Quaternion();
        if (s && !calm) {
          const u = s.g.userData, a = u.act = { n: 'bebe', d: Infinity, k: 0 }, de = c.position.clone();
          await tween(ms, e => { if (u.act === a) a.k = Math.min(.999, e); if (e < .8) { naMao(s.g, step(.38, .52, e) * (1 - step(.7, .79, e)), c, 1); const g = step(.05, .2, e); if (g < 1) c.position.lerpVectors(de, c.position.clone(), g); nivel(c, 1 - step(.46, .68, e)); de2.copy(c.position); } else { const g = step(.8, 1, e); c.position.lerpVectors(de2, p, g); c.position.y += Math.sin(g * Math.PI) * .15; c.quaternion.slerp(solto, g); } });
          if (u.act === a) { u.act = null; u.aperta = 0; } if (S.doses[i] !== o) return; vazio(c); c.position.copy(p); alto(i, o); continue;
        }
        if (i < 0) {
          const de = c.position.clone(), q0 = c.quaternion.clone(), q1 = new T.Quaternion();
          await tween(ms, e => {
            const g = step(0, .26, e), b = step(.34, .5, e), v = step(.8, 1, e); frente(c, .2 - .2 * b, -.3 + .06 * b, -1.7 + .6 * b, 1.95 * b); nivel(c, 1 - step(.46, .7, e));
            if (g < 1) { q1.copy(c.quaternion); c.position.lerpVectors(de, de2.copy(c.position), g); c.quaternion.copy(q0).slerp(q1, g); }
            if (v > 0) { c.position.lerp(p, v); c.quaternion.slerp(solto, v); }
            meu.position.copy(c.position); meu.visible = g > .45 && v < .3; if (v > 0) meu.position.addScaledVector(cam.up, -v * 3);
          });
          if (meu) meu.visible = false; if (S.doses[i] !== o) return; c.position.copy(p); vazio(c); alto(i, o); continue;
        }
        await move(c, boca(i), ms * .34, .15); await tween(ms * .3, e => { c.rotation.x = -1.9 * e; if (e > .6) c.children[1].visible = false; }); if (S.doses[i] !== o) return; await move(c, p, ms * .3, .2); vazio(c); alto(i, o);
      }
    },
    // a cabeça roda e a pessoa apaga para trás na cadeira, e fica assim até o fim; now = já estava apagada
    async capota(i, now) {
      const u = S.seats[i]?.g.userData; if (u) { u.fold = 0; u.act = null; if (now || calm) { u.cai = 1; return; } await tween(900, k => { u.roda = k; }); await tween(620, k => { u.cai = Math.max(.001, k * k); u.roda = 1 - k; }); u.roda = 0; return; }
      if (now || calm) return; await tween(900, k => { S.cai = k * k * k; }); await tween(1300, () => {}); await tween(500, k => { S.cai = 1 - k; }); S.cai = S.tonto = 0;
    },
    // tampinhas do palpite: prata = falta fazer, dourada = já fez, vermelha = passou da conta
    palpite(i, bid, made) { S.pal ??= {}; if (S.pal[i]) play.remove(S.pal[i]); const n = Math.max(bid, made), g = S.pal[i] = new T.Group(); for (let k = 0; k < n; k++) { const m = add(g, capGeo, k >= bid ? '#d8352a' : k < made ? '#ffc21f' : '#c9d2d6', (k % 3 - (Math.min(3, n) - 1) / 2) * .25, 0, (k / 3 | 0) * .25); m.rotation.y = k; } g.position.copy(ppos(i)); play.add(g); },
    // voo livre de quem só assiste
    voar(on) { if (on) { const d = cam.getWorldDirection(new T.Vector3()); S.voo = { p: cam.position.clone(), y: Math.atan2(-d.x, -d.z), i: Math.asin(d.y), mv: [0, 0, 0], v: new T.Vector3(), alvo: null }; } else { S.voo = null; S.seats.forEach(s => { s.g.userData.head.visible = true; }); } cam.near = on ? .12 : .6; lugar.visible = !!on; layout(); },
    olha(x, y) { const o = S.voo; if (!o) return; o.alvo = null; o.y += x; o.i = Math.max(-1.35, Math.min(1.2, o.i + y)); },
    avanca(d) { const o = S.voo; if (!o) return; o.alvo = null; o.p.addScaledVector(cam.getWorldDirection(v), d); },
    // pelos olhos da pessoa: a cabeça dela some enquanto a câmera está ali
    atras(i) { const o = S.voo; if (!o || !S.seats[i]) return; o.quem = i; o.alvo = {}; mira(o); },
    // câmera chega perto de alguém (-1 = meio da mesa) e volta sozinha; treme = pancada na mesa
    foco(i, ms) { if (calm) return; const s = S.seats[i]; foc = { t: performance.now() + ms, p: s ? s.g.position.clone().setY(1.05) : new T.Vector3(0, .3, 0) }; },
    // chega perto e pega a pessoa meio de perfil, pelo lado mais aberto da mesa
    perfil(i, ms) {
      const s = S.seats[i]; if (calm || !s) return; const g = s.g, th = g.rotation.y, z = g.scale.x, k = z * (S.portrait ? 1.75 : 1), folga = S.seats.length < 5, d = s.a > .05 ? -1 : 1, f = folga ? 2.1 : 2.7, l = (folga ? 2.2 : 1.5) * d;
      const p = new T.Vector3(g.userData.bx, 1 * z, g.userData.bz); foc = { t: performance.now() + ms, p, c: p.clone().add(new T.Vector3((Math.sin(th) * f + Math.cos(th) * l) * k, .45 * k, (Math.cos(th) * f - Math.sin(th) * l) * k)) };
    },
    solta() { if (foc) foc.t = 0; },
    treme(ms, f) { if (!calm) tre = { t: performance.now(), ms, f }; },
    talk(i, d) { if (S.seats[i]) S.seats[i].g.userData.talk = d; },
    set(i, o) { if (S.seats[i]) Object.assign(S.seats[i].g.userData, o); },
    gone(i, now) { const g = S.seats[i].g; if (now) { g.visible = false; return; } return tween(700, k => { g.position.y = -2.6 * k * k; }).then(() => { g.visible = false; }); },
    lookAt(i) { S.seats.forEach((s, j) => { const u = s.g.userData, p = i < 0 ? new T.Vector3(0, 0, 5) : S.seats[i]?.g.position; if (!p || j === i) { u.lookTo = 0; return; } let a = Math.atan2(p.x - s.g.position.x, p.z - s.g.position.z) - s.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); u.lookTo = Math.max(-.75, Math.min(.75, a)) * .7; }); },
    screen(i, what) { if (what === 'bet') v.copy(betp(i)).setY(.35); else if (what === 'pot') v.copy(potp()).setY(.1); else if (what === 'vale') v.set(0, 0, S.tb.some(x => x.i == null) ? (S.portrait ? .7 : .46) : .02); else { const g = S.seats[i].g; v.set(g.userData.bx, 0, g.userData.bz).setY(what === 'top' ? (g.userData.cai ? 1.8 : 2.02) * g.scale.x : .02); } v.project(cam); if (S.voo && v.z > 1) return [-9999, -9999]; /* atrás de quem está voando */ return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; },
    portraits(list) {
      const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(224, 224, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.1;
      const s = new T.Scene(), k = new T.PerspectiveCamera(24, 1, .1, 30); s.environment = room(r); s.environmentIntensity = .5; s.add(new T.HemisphereLight('#fff', '#a65', .95)); const b = new T.DirectionalLight('#9ccaff', 1.6); b.position.set(4, 3, -4); s.add(b); const l = new T.DirectionalLight('#fff0da', 2.1); l.position.set(-2, 4, 5); s.add(l); k.position.set(.5, 1.4, 5.7); k.lookAt(0, 1.18, 0);
      const out = {}; for (const p of list) { const g = person(p); g.rotation.y = -.12; pose(g, 0); s.add(g); r.render(s, k); out[p.id] = c.toDataURL(); s.remove(g); } r.dispose(); r.forceContextLoss(); return out;
    },
  };
  // a cadeira de quem saiu da mesa, que só aparece para quem está voando
  const lugar = new T.Group(); chair(lugar); lugar.rotation.y = Math.PI; lugar.visible = false; G.add(lugar);
  const LIM = { bar: [-15, 9, -1.7, 4.9, -5.9, 9.4], praia: [-19, 22, -1.8, 9, -12, 24] };
  function mira(o) { // acompanha a mão da pessoa enquanto ninguém mexe na câmera
    const s = S.seats[o.quem]; if (!s) { o.alvo = null; return; } const g = s.g, z = g.scale.x, f = new T.Vector3(0, 0, 1).applyQuaternion(g.quaternion), c = new T.Vector3(), h = (S.hole[o.quem] || []).filter(k => k.userData.mao && !k.userData.testa);
    if (h.length) h.forEach(k => c.addScaledVector(k.position, 1 / h.length)); else { c.set(0, -.86, 0); g.userData.arms[0].localToWorld(c); c.addScaledVector(f, .15); }
    const p = c.clone().addScaledVector(f, (S.portrait ? -1.35 : -1.15) * z); p.y += (S.portrait ? 1 : .8) * z; if (!S.portrait) c.y += .12; const d = c.sub(p); o.foco = d.length(); d.normalize(); o.alvo.p = p; o.alvo.y = Math.atan2(-d.x, -d.z); o.alvo.i = Math.asin(d.y);
  }
  function voa(o, dt) {
    const k = Math.min(1, dt * 6), [a, b, c] = o.mv; if (a || b || c) { o.alvo = null; o.foco = 0; } if (o.alvo) mira(o); if (o.alvo) { const d = o.alvo; o.p.lerp(d.p, k * .8); o.y += Math.atan2(Math.sin(d.y - o.y), Math.cos(d.y - o.y)) * k * .8; o.i += (d.i - o.i) * k * .8; }
    v.set(a * Math.cos(o.y) - c * Math.sin(o.y) * Math.cos(o.i), b + c * Math.sin(o.i), -a * Math.sin(o.y) - c * Math.cos(o.y) * Math.cos(o.i)).multiplyScalar(4.6); o.v.lerp(v, k); o.p.addScaledVector(o.v, dt);
    const l = LIM[qual]; o.p.set(Math.max(l[0], Math.min(l[1], o.p.x)), Math.max(l[2], Math.min(l[3], o.p.y)), Math.max(l[4], Math.min(l[5], o.p.z))); cam.position.copy(o.p); cam.rotation.set(o.i, o.y, 0, 'YXZ'); S.seats.forEach(s => { const h = s.g.userData.head; h.getWorldPosition(v); v.y += .4; h.visible = v.distanceTo(o.p) > 1.15; }); lugar.position.set(0, 0, S.rz + .62);
  }
  const lk = new T.Vector3(); let foc = null, fk = 0, tre = null; let slow = 0, frames = 0, last = performance.now(), mx = 0, my = 0; const cur = new T.Vector3();
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  R.setAnimationLoop(now => {
    const real = Math.min(.4, (now - last) / 1000), dt = Math.min(.05, real); last = now;
    for (const w of tweens) { w.t += real * 1000; const k = Math.min(1, w.t / w.ms); w.fn(k); if (k >= 1) { tweens.delete(w); w.r(); } }
    for (const s of S.seats) { const u = s.g.userData; u.look += ((u.lookTo || 0) - u.look) * Math.min(1, dt * 4); if (s.g.visible) pose(s.g, dt); } segura();
    env.tick(now);
    fk += ((foc && now < foc.t ? 1 : 0) - fk) * Math.min(1, dt * 7);
    if (S.voo) voa(S.voo, real); else if (S.cam) { cur.copy(S.cam); lk.copy(S.look); if (foc && fk > .002) { cur.lerp(foc.c || foc.p, fk * (foc.c ? 1 : .36)); lk.lerp(foc.p, fk * (foc.c ? 1 : .8)); } if (!calm) { cur.x += mx * .7; cur.y -= my * .35; } if (cam.position.lengthSq() < .01) cam.position.copy(cur); cam.position.lerp(cur, Math.min(1, dt * (5 + fk * 6))); cam.lookAt(lk); }
    if (S.voo) { /* voando ninguém fica tonto */ } else if (!calm && S.tonto) cam.rotateZ(Math.sin(now / 1300) * .022 * S.tonto); if (S.cai && !S.voo) { cam.rotateX(S.cai * .85); cam.rotateZ(S.cai * .35); }
    if (tre) { const e = (now - tre.t) / tre.ms, k = e < 1 ? tre.f * (1 - Math.max(0, e)) ** 2 : 0; cam.rotateZ(Math.sin(now * .09) * k * .3); cam.rotateX(Math.sin(now * .11) * k * .22); play.position.y = props.position.y = Math.abs(Math.sin(now * .03)) * k * 1.4; if (e >= 1) tre = null; }
    S.onframe?.();
    if (q) post.begin(); else R.setRenderTarget(null);
    R.render(sc, cam);
    if (q) post.end(cam, S.voo ? S.voo.foco || Math.max(2, cam.position.length()) : S.cam ? cam.position.distanceTo(S.look) : 9, q);
    // aparelho sofrendo: baixa a qualidade um degrau e lembra disso
    if (self.PAPO_Q == null && q && !document.hidden && real < .39) { slow = real > .03 ? slow + 1 : Math.max(0, slow - 2); if (++frames > 60 && slow > 45) { q--; slow = 0; frames = 0; try { localStorage['papo.q'] = q; } catch { /* sem armazenamento */ } layout(); } }
  });
  new ResizeObserver(layout).observe(canvas);
  return api;
}
