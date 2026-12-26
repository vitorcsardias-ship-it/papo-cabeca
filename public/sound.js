// Tudo sintetizado na hora: nenhum arquivo de áudio.
let A, out, mus, on = { fx: true, music: true }, timer, beat = 0, next = 0, noise;
export function wake() {
  if (A) { A.resume?.(); return; }
  try {
    A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = .5; out.connect(A.destination); mus = A.createGain(); mus.gain.value = on.music ? .32 : 0; mus.connect(out);
    noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = A.currentTime + .1; timer = setInterval(loop, 90);
  } catch { A = null; }
}
document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : (A.resume(), next = A.currentTime + .1); });
export function set(o) { Object.assign(on, o); if (A) mus.gain.setTargetAtTime(on.music ? .32 : 0, A.currentTime, .1); }
function tone(f, t, d, v, type = 'sine', to, dst = out) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .02); }
function hiss(t, d, v, f, q = 1, dst = out) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(dst); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
export function fx(n) {
  if (!A || !on.fx) return; const t = A.currentTime;
  if (n === 'card') hiss(t, .07, .5, 2600, .8);
  if (n === 'caps') for (let i = 0; i < 4; i++) { const u = t + i * .045; tone(2300 + Math.random() * 1500, u, .07, .13, 'triangle'); hiss(u, .03, .2, 5200, 2); }
  if (n === 'knock') { tone(190, t, .09, .5, 'sine', 90); tone(190, t + .13, .09, .45, 'sine', 90); }
  if (n === 'fold') hiss(t, .16, .35, 900, .7);
  if (n === 'turn') { tone(660, t, .12, .18, 'triangle'); tone(990, t + .09, .16, .16, 'triangle'); }
  if (n === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .09, .35, .2, 'triangle'));
  if (n === 'lose') [392, 349, 294].forEach((f, i) => tone(f, t + i * .17, .3, .18, 'triangle'));
  if (n === 'trick') { tone(400, t, .25, .16, 'square', 900); }
  if (n === 'truco') { tone(150, t, .5, .8, 'sine', 42); hiss(t, .22, .7, 500, .6); [0, .07, .14].forEach((d, i) => tone([196, 247, 294][i], t + d, .5, .13, 'sawtooth', [196, 247, 294][i] * 1.5)); hiss(t + .1, .7, .16, 1500, .5); }
  if (n === 'festa') { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .11, .4, .2, 'triangle')); for (let i = 0; i < 26; i++) hiss(t + .3 + i * .055 + Math.random() * .03, .05, .22, 1500 + Math.random() * 900, 1.5); }
  if (n === 'gole') { tone(520, t, .09, .22, 'sine', 260); tone(430, t + .13, .1, .22, 'sine', 210); hiss(t + .32, .12, .25, 3200, 2); }
  if (n === 'caiu') { tone(700, t, .5, .14, 'triangle', 120); tone(95, t + .5, .5, .9, 'sine', 36); hiss(t + .5, .25, .7, 420, .6); [0, .06, .15].forEach(d => tone(2600 + d * 4000, t + .58 + d, .12, .1, 'triangle')); }
  if (n === 'special') [392, 523, 659, 988].forEach((f, i) => tone(f, t + i * .07, .35, .2, 'triangle', f * 1.02));
  if (n === 'caught') { tone(880, t, .12, .22, 'square'); tone(880, t + .16, .22, .22, 'square', 500); }
}
// pagodinho: surdo, tamborim e cavaquinho
const CH = [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]], CAV = '1..1.1..1.1.1..1', TAM = '1.1.11.1.1.1.11.';
function loop() {
  if (!A || !on.music || document.hidden) { if (A) next = Math.max(next, A.currentTime + .05); return; }
  const st = 60 / 92 / 4;
  while (next < A.currentTime + .25) {
    const i = beat % 16, ch = CH[(beat / 16 | 0) % 4], t = next;
    if (i % 8 === 0) tone(62, t, .3, .35, 'sine', 48, mus); if (i % 8 === 4) tone(84, t, .34, .6, 'sine', 55, mus);
    if (TAM[i] === '1') hiss(t, .035, i % 4 ? .1 : .2, 3600, 3, mus); hiss(t, .04, i % 4 === 3 ? .1 : .045, 7500, 1.5, mus);
    if (CAV[i] === '1') ch.forEach((n, k) => tone(523.25 * 2 ** (n / 12) / (n > 12 ? 2 : 1), t + k * .009, .17, .075, 'triangle', 0, mus));
    if (i === 0 || i === 6) tone(130.8 * 2 ** (ch[0] / 12) / (ch[0] > 6 ? 2 : 1), t, .4, .24, 'triangle', 0, mus);
    beat++; next += st;
  }
}
