// Confere as contas do ranking e o que o servidor aceita guardar
import assert from 'node:assert'; import fs from 'node:fs'; import { valida, tabela, poda, MAX, TURMA } from '../public/ranking.js';
const t = Date.UTC(2026, 11, 20), m = (k, g, p, w) => ({ i: 'mesa-' + k, t: t + k, g, p, w }), l = [m(1, 'poker', ['ana', 'vitor'], ['ana']), m(2, 'mineiro', ['ana', 'vitor', 'joao'], ['vitor', 'joao']), m(3, 'capote', ['vitor', 'nova'], ['vitor']), m(4, 'capote', ['ana', 'nova'], [])];
assert(l.every(x => valida(x))); const g = tabela(l); assert.deepEqual(g.l.slice(0, 4).map(x => [x.id, x.pts, x.v, x.n]), [['vitor', 9, 2, 3], ['ana', 6, 1, 3], ['joao', 4, 1, 1], ['nova', 2, 0, 2]]); assert.equal(g.l.length, 8); assert.equal(g.ultima.i, 'mesa-4');
assert.equal(tabela(l, 'truco').n, 1); assert.equal(tabela(l, 'poker').l[0].id, 'ana'); assert.equal(tabela(l.slice(0, 2)).l.find(x => x.id === 'vitor').s, 1 - tabela(l.slice(0, 2)).l.findIndex(x => x.id === 'vitor')); assert.equal(tabela([]).n, 0);
for (const x of [null, 'x', {}, { ...l[0], i: '<b>' }, { ...l[0], p: ['ana'] }, { ...l[0], p: ['ana', 'ana'] }, { ...l[0], w: ['joao'] }, { ...l[0], g: 'x' }, { ...l[0], t: Date.now() + 9e6 }, { ...l[0], t: 5 }, { ...l[0], p: ['ana', 'toString'] }]) assert.equal(valida(x), null, JSON.stringify(x));
assert.equal(poda(Array.from({ length: MAX + 9 }, (_, k) => m(k, 'poker', ['ana', 'vitor'], []))).length, MAX);
const pe = fs.readFileSync(new URL('../public/people.js', import.meta.url), 'utf8'); for (const c of TURMA) assert(pe.includes(`id: '${c}'`), c);
console.log('ranking ok');
