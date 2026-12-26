// Quem senta à mesa. firme = só joga com mão boa; bravo = gosta de aumentar; blefe = mente; pavio = cai em provocação
export const PEOPLE = [
  { id: 'joao', n: 'João', firme: .85, bravo: .35, blefe: .1, pavio: .1, bio: 'Só entra com mão boa. Se aumentou, pense duas vezes.',
    tell: 'tv', tique: 'olhou pra TV', skin: '#c98a5e', hair: '#2b1d16', shirt: '#2f8f4e', style: 'bone',
    up: ['Aqui é sério, hein.', 'Bota mais uma rodada.', 'Essa eu esperei a noite toda.'], call: ['Tá bom, eu vejo.', 'Vou acompanhar.'], fold: ['Dessa eu tô fora.', 'Paciência é virtude.'], win: ['Quem espera sempre alcança.', 'Devagar e sempre.'], re: ['Nem ligo. Tô vendo o jogo.', 'Fala com a minha mão.'] },
  { id: 'fernanda', n: 'Fernanda', firme: .55, bravo: .8, blefe: .45, pavio: .2, bio: 'Faz conta de cabeça e pressiona quem hesita.',
    tell: 'oculos', tique: 'ajeitou os óculos', skin: '#8a5636', hair: '#1f1412', shirt: '#ef6b4a', style: 'cachos',
    up: ['Fiz a conta. Sobe.', 'Isso aqui sai caro.', 'Pensa bem antes de pagar.'], call: ['O preço tá bom.', 'Matemática pura.'], fold: ['Não fecha a conta.', 'Passo o prejuízo.'], win: ['Tava na planilha.', 'Previsível.'], re: ['Sua estatística não ajuda.', 'Anotei isso, viu?'] },
  { id: 'vitor', n: 'Vitor', firme: .35, bravo: .7, blefe: .95, pavio: .7, bio: 'Mente com a cara mais limpa do bairro.',
    tell: 'batuca', tique: 'batucou na mesa', skin: '#e0ac82', hair: '#3a2417', shirt: '#f4f1e6', style: 'topete',
    up: ['Confia em mim.', 'Já ganhei essa. Quer ver?', 'Eu não blefo nunca. Juro.'], call: ['Paguei só de curiosidade.', 'Tô nessa.'], fold: ['Deixei você ganhar.', 'Era tudo teatro.'], win: ['Eu avisei!', 'Hoje a conta não é minha.'], re: ['Tá falando comigo?', 'Agora é pessoal!'] },
  { id: 'miguel', n: 'Miguel', firme: .1, bravo: .15, blefe: .1, pavio: .3, bio: 'Paga pra ver até a conta dos outros.',
    tell: 'amendoim', tique: 'atacou o amendoim', skin: '#b97a50', hair: '#4a2a18', shirt: '#2a86b8', style: 'barba',
    up: ['Opa, essa tá gostosa.', 'Hoje eu tô com sorte.'], call: ['Paguei!', 'Quero ver essa carta aí.', 'Curiosidade mata, né?'], fold: ['Vou focar no torresmo.', 'Essa nem eu pago.'], win: ['Viu? Tem que pagar pra ver!', 'Desce uma porção!'], re: ['Quer amendoim?', 'Relaxa e come.'] },
  { id: 'ana', n: 'Ana', firme: .6, bravo: .5, blefe: .35, pavio: 0, bio: 'Fala pouco e observa tudo. Equilíbrio total.',
    tell: 'tampinha', tique: 'girou uma tampinha', skin: '#f0c5a0', hair: '#17141c', shirt: '#4b56b8', style: 'franja',
    up: ['Aumento.', 'Mais.'], call: ['Pago.', 'Hum. Vejo.'], fold: ['Não.', 'Próxima.'], win: ['Obrigada pela contribuição.', 'Hum. Boa.'], re: ['...', 'Terminou?'] },
  { id: 'raissa', n: 'Raissa', firme: .25, bravo: .95, blefe: .6, pavio: .8, bio: 'Aumenta primeiro e olha as cartas depois.',
    tell: 'assobia', tique: 'assobiou pro teto', skin: '#a3683f', hair: '#5b1f22', shirt: '#c22f78', style: 'coque',
    up: ['Sobe o som e sobe a aposta!', 'Bora animar essa mesa!', 'Tá fraco isso aí.'], call: ['Claro que eu vou.', 'Tô dentro!'], fold: ['Ai, que mão sem graça.', 'Vou buscar um pastel.'], win: ['É festa!', 'Passa pra cá!'], re: ['Ah é? Então segura!', 'Repete se tiver coragem!'] },
  { id: 'matheus', n: 'Matheus', firme: .3, bravo: .6, blefe: .7, pavio: .9, bio: 'Ninguém sabe o que vem. Nem ele mesmo.',
    tell: 'coca', tique: 'coçou a cabeça', skin: '#d79a6c', hair: '#ead9a0', shirt: '#7a3fa8', style: 'nevou',
    up: ['Tive uma visão.', 'Vai no instinto!', 'Sonhei com esse valete.'], call: ['Por que não?', 'O universo mandou pagar.'], fold: ['Mudei de ideia.', 'O horóscopo avisou.'], win: ['Eu nem entendi como!', 'É o destino!'], re: ['Agora eu vou até o fim!', 'Peraí, peraí!'] },
];
// evita marcar gênero onde ninguém informou
PEOPLE[4].win[0] = 'Valeu pela contribuição.';
PEOPLE[6].bio = 'Imprevisível até pra si. Joga no instinto.';
export const BY = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
export const TAUNT = ['Isso é blefe!', 'Paga pra ver, vai.', 'Tá com medo?', 'Garçom, traz um lenço!'];
