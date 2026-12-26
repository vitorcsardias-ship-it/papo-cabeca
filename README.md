# Papo Cabeça

Poker Texas Hold'em em 3D num boteco, apostando tampinhas. Dá para jogar contra o computador ou montar um squad: qualquer pessoa com o link entra, sem login.

## Colocar no ar (Render, plano gratuito)

1. Crie uma conta em render.com entrando com o GitHub.
2. Clique em **New**, depois em **Blueprint**, e escolha este repositório.
3. Confirme. O endereço do jogo aparece no topo da página do serviço.

No plano gratuito o servidor dorme depois de um tempo sem ninguém, e a primeira visita seguinte demora para abrir.

## Rodar no computador

```bash
npm install
```

```bash
npm start
```

Abra http://localhost:3000.

## Como funciona

- `public/`: o jogo. `poker.js` tem as regras, `scene.js` o 3D, `main.js` a partida e o squad, `sala.js` a conexão.
- `server.js`: entrega os arquivos e repassa o estado de cada pessoa para a mesma sala. Não guarda dados.
- O navegador de quem abre a mesa comanda a partida; se cair, outra pessoa da mesa assume. As cartas de cada pessoa passam criptografadas pelo servidor.
- `npm test`: confere as regras e a conexão.
