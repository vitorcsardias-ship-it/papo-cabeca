// Quem senta à mesa. firme = só joga com mão boa; bravo = gosta de aumentar; blefe = mente; pavio = cai em provocação
export const PEOPLE = [
  { id: 'joao', n: 'João', firme: .85, bravo: .35, blefe: .1, pavio: .1, bio: 'João do Desce e Quebra. Só entra com mão boa.', tudo: 'Desce e quebra!',
    tell: 'barba', tique: 'coçou a barba', skin: '#c9946c', hair: '#1d1512', shirt: '#f4f2ec', style: 'joao', largo: 1.7, face: [1.06, 1, 1.04], smile: 1.12, lid: .95, calca: '#3b4a63', curta: true, pe: '#22242a',
    up: ['Aqui é sério, hein.', 'Bota mais uma rodada.', 'Essa eu esperei a noite toda.'], call: ['Tá bom, eu vejo.', 'Vou acompanhar.'], fold: ['Dessa eu tô fora.', 'Paciência é virtude.'], win: ['Quem espera sempre alcança.', 'Devagar e sempre.'], re: ['Nem ligo. Tô vendo o jogo.', 'Fala com a minha mão.'] },
  { id: 'fernanda', n: 'Fernanda', firme: .55, bravo: .8, blefe: .45, pavio: .2, bio: 'Faz conta de cabeça e pressiona quem hesita.',
    tell: 'colar', tique: 'mexeu no colar', skin: '#d8a07c', hair: '#15110f', shirt: '#f6f2e8', style: 'fernanda', calca: '#23242b', pe: '#c9a06a', um: -1, lid: .75,
    up: ['Fiz a conta. Sobe.', 'Isso aqui sai caro.', 'Pensa bem antes de pagar.'], call: ['O preço tá bom.', 'Matemática pura.'], fold: ['Não fecha a conta.', 'Passo o prejuízo.'], win: ['Tava na planilha.', 'Previsível.'], re: ['Sua estatística não ajuda.', 'Anotei isso, viu?'] },
  { id: 'vitor', n: 'Vitor', firme: .35, bravo: .7, blefe: .95, pavio: .7, bio: 'Mente com a cara mais limpa do bairro.',
    tell: 'batuca', tique: 'batucou na mesa', skin: '#e2b08c', hair: '#4a2f1e', shirt: '#1d2a4d', style: 'vitor', calca: '#3b5f8f', pe: '#f4f1e6', polo: '#2b3b66', lid: 1.1,
    up: ['Confia em mim.', 'Já ganhei essa. Quer ver?', 'Eu não blefo nunca. Juro.'], call: ['Paguei só de curiosidade.', 'Tô nessa.'], fold: ['Deixei você ganhar.', 'Era tudo teatro.'], win: ['Eu avisei!', 'Hoje a conta não é minha.'], re: ['Tá falando comigo?', 'Agora é pessoal!'] },
  { id: 'miguel', n: 'Miguel', firme: .1, bravo: .15, blefe: .1, pavio: .3, bio: 'Paga pra ver até a conta dos outros.',
    tell: 'amendoim', tique: 'atacou o amendoim', skin: '#d3a27b', hair: '#17110f', shirt: '#202228', style: 'miguel', calca: '#4a4038', pe: '#f4f1e6', polo: '#2f323b', smile: 1.12, lid: .95, face: [.9, 1.05, .95],
    up: ['Opa, essa tá gostosa.', 'Hoje eu tô com sorte.'], call: ['Paguei!', 'Quero ver essa carta aí.', 'Curiosidade mata, né?'], fold: ['Vou focar no torresmo.', 'Essa nem eu pago.'], win: ['Viu? Tem que pagar pra ver!', 'Desce uma porção!'], re: ['Quer amendoim?', 'Relaxa e come.'] },
  { id: 'ana', n: 'Ana', firme: .6, bravo: .5, blefe: .35, pavio: 0, bio: 'Fala pouco e observa tudo. Equilíbrio total.',
    tell: 'tampinha', tique: 'girou uma tampinha', skin: '#96603f', hair: '#191212', shirt: '#8e3440', style: 'ana', calca: '#4f78a8', pe: '#ffc928', bare: true, smile: 1.1,
    up: ['Aumento.', 'Mais.'], call: ['Pago.', 'Hum. Vejo.'], fold: ['Não.', 'Próxima.'], win: ['Obrigada pela contribuição.', 'Hum. Boa.'], re: ['...', 'Terminou?'] },
  { id: 'raissa', n: 'Raissa', firme: .25, bravo: .95, blefe: .6, pavio: .8, bio: 'Aumenta primeiro e olha as cartas depois.',
    tell: 'assobia', tique: 'assobiou pro teto', skin: '#d9a27d', hair: '#130f10', shirt: '#5a3a30', style: 'raissa', calca: '#5a3a30', curta: true, saia: true, pe: '#c9a06a', um: 1, smile: 1.25,
    up: ['Sobe o som e sobe a aposta!', 'Bora animar essa mesa!', 'Tá fraco isso aí.'], call: ['Claro que eu vou.', 'Tô dentro!'], fold: ['Ai, que mão sem graça.', 'Vou buscar um pastel.'], win: ['É festa!', 'Passa pra cá!'], re: ['Ah é? Então segura!', 'Repete se tiver coragem!'] },
  { id: 'matheus', n: 'Matheus', firme: .3, bravo: .6, blefe: .7, pavio: .9, bio: 'Ninguém sabe o que vem. Nem ele mesmo.',
    tell: 'coca', tique: 'coçou a cabeça', skin: '#d8a27a', hair: '#1b1513', shirt: '#24262d', style: 'matheus', calca: '#6b6a4c', pe: '#d8352a', smile: 1.3, lid: 1.35,
    up: ['Tive uma visão.', 'Vai no instinto!', 'Sonhei com esse valete.'], call: ['Por que não?', 'O universo mandou pagar.'], fold: ['Mudei de ideia.', 'O horóscopo avisou.'], win: ['Eu nem entendi como!', 'É o destino!'], re: ['Agora eu vou até o fim!', 'Peraí, peraí!'] },
  { id: 'nova', n: 'Namorada', firme: .5, bravo: .55, blefe: .75, pavio: .35, bio: 'Sorri de canto e leva a mesa sem ninguém perceber.',
    tell: 'colar', tique: 'mexeu no pingente', skin: '#dfa985', hair: '#8a7157', sobr: '#5f4936', shirt: '#1b1a1f', style: 'nova', calca: '#4a6a96', pe: '#f4f1e6', tomara: true, lid: .8, face: [.94, 1.03, .97],
    up: ['Será que eu tenho?', 'Paga pra descobrir.', 'Subi, e agora?'], call: ['Tô de olho em você.', 'Eu vejo, vai.'], fold: ['Essa eu te dou.', 'Guardando pra próxima.'], win: ['Eu nem fiz força.', 'Beijo, tchau!'], re: ['Fofo. Continua.', 'Anotado, viu?'] },
];
// evita marcar gênero onde ninguém informou
PEOPLE[4].win[0] = 'Valeu pela contribuição.';
PEOPLE[6].bio = 'Imprevisível até pra si. Joga no instinto.';
export const BY = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
export const TAUNT = ['Isso é blefe!', 'Paga pra ver, vai.', 'Tá com medo?', 'Garçom, traz um lenço!'];
