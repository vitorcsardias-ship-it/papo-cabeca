// Ranking da turma. Cada partida online encerrada vira um registro { i: código, t: quando, g: jogo, p: quem jogou, w: quem ganhou }.
// O servidor e a página usam as mesmas contas daqui.
export const TURMA = ['joao', 'fernanda', 'vitor', 'miguel', 'ana', 'raissa', 'matheus', 'nova'];
export const JOGOS = ['poker', 'mineiro', 'paulista', 'capote'], MAX = 1500, VITORIA = 3, PRESENCA = 1;
const DESDE = Date.UTC(2026, 11, 1), gente = (l, a, b) => Array.isArray(l) && l.length >= a && l.length <= b && new Set(l).size === l.length && l.every(c => TURMA.includes(c));
// devolve o registro limpo, ou null se tiver qualquer coisa fora do lugar
export function valida(m, agora = Date.now()) {
  if (!m || typeof m !== 'object' || typeof m.i !== 'string' || !/^[a-z0-9-]{4,24}$/.test(m.i) || !Number.isInteger(m.t) || m.t < DESDE || m.t > agora + 3e5 || !JOGOS.includes(m.g) || !gente(m.p, 2, 7) || !gente(m.w, 0, 2) || !m.w.every(c => m.p.includes(c))) return null;
  return { i: m.i, t: m.t, g: m.g, p: [...m.p], w: [...m.w] };
}
// as mais novas ficam quando passa do limite
export const poda = l => l.length > MAX ? [...l].sort((a, b) => b.t - a.t).slice(0, MAX) : l;
const ordena = l => {
  const r = TURMA.map(id => ({ id, pts: 0, v: 0, n: 0 })), de = Object.fromEntries(r.map(x => [x.id, x]));
  for (const m of l) { for (const c of m.p) { de[c].n++; de[c].pts += PRESENCA; } for (const c of m.w) { de[c].v++; de[c].pts += VITORIA; } }
  return r.sort((a, b) => b.pts - a.pts || b.v - a.v || a.n - b.n); // empate: mais vitórias, depois menos partidas
};
// tabela do jogo pedido ('' = todos); s = quantas posições subiu (+) ou desceu (-) com a última partida
export function tabela(lista, jogo = '') {
  const l = lista.filter(m => !jogo || (jogo === 'truco' ? m.g === 'mineiro' || m.g === 'paulista' : m.g === jogo)).sort((a, b) => a.t - b.t);
  const r = ordena(l), antes = ordena(l.slice(0, -1)).map(x => x.id);
  return { l: r.map((x, k) => ({ ...x, s: l.length > 1 && x.n ? antes.indexOf(x.id) - k : 0 })), n: l.length, ultima: l.at(-1) || null };
}
