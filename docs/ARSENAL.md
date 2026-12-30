# 2.6.0 — Arsenal de dinossauros + nova tela inicial + ícone novo (candidato local)

Pedido do Gabriel (30/12/2026), aprovado o desenho antes de implementar.
**Não publicado** — aguardando aprovação dele. Base 2.5.4, protocolo **14 → 15**.

## Arsenal de dinossauros (só sala multiplayer)

- Menu **Mais → Trocar dinossauro** abre a grade das 9 espécies com o
  estágio/progresso de cada uma do jogador ("Adulto 62%", nunca jogada
  "Novo", atual marcada "Você agora"). Escolha + confirmação na tela.
- Troca nasce no mesmo lugar: terrestre no meio do lago nasce na margem
  mais próxima, nadador em terra nasce na água navegável perto, voador
  pousado. Companheiros veem na hora e recebem o aviso "X trocou para Y"
  (`swapSeq`/`swapTo` viajam no estado).
- Cada dinossauro guarda o próprio progresso em `p.ars[9]`: crescimento/
  estágio, vida, fome, sede, energia/fôlego, temperatura, ferimentos,
  cor (`tint`), geração, habilidade e recarga, estatísticas e histórico.
  Voltar é como deixou. O dinossauro deixado descansa no arsenal — não
  vira NPC e ninguém o mata enquanto o jogador está com outro.
- Descobertas/mistérios/mapa explorado/conquistas/missões são do jogador
  e valem para todos os dinossauros dele.
- Anti-abuso: espera de **2 min** entre trocas, sem trocar em **combate
  recente** (8 s após atacar/usar habilidade/apanhar) nem **morrendo de
  fome/sede** (15% ou menos), nem morto. O motivo aparece na tela.
- Solo intacto: sem botão de troca, Legado/ovo como estava (pôr ovo limpa
  os registros velhos da espécie antiga/nova p/ não ressuscitar progresso).
- Save da sala guarda o arsenal dos 3 jogadores (por slot/aparelho);
  cair e voltar mantém. Save antigo abre: o arsenal nasce do dinossauro
  atual e as outras espécies entram como "Novo".
- Só o anfitrião executa a troca (`swap0`..`swap8` na rede); convidado
  pede pela fila de ações. **Protocolo 15**: ao publicar, todos os
  aparelhos atualizam juntos (fechar e reabrir).
- Sem borboletas, HUD limpo (troca mora no menu Mais), cor igual para
  todos, código da sala grande na tela intacto.

Arquivos: novo `js/arsenal.js` (puro, testável); `js/game.js` (botão,
grade, confirmação, aviso), `js/net.js` (ações `swap0..8`), `js/sim.js`
(protocolo 15, timers), `js/save.js` (normaliza arsenal), `js/rules.js`
+ `js/ai.js` (marca combate recente), `index.html`/`css/ui.css` (diálogo),
`js/icons.js` (ícone trocar), `sw.js` (cache `bruma-2.6.0`, `arsenal.js`
no CORE). Backup pré-candidato: `~/workspace/ilha-bruma-backup-pre-arsenal/`.

## Nova tela inicial (arquivo do Gabriel adaptado)

Gabriel enviou `ilha-bruma-nova-tela.html` pedindo a tela inicial bonita
em celular horizontal e vertical. O arquivo trazia fonte externa do
Google e imagens embutidas: **nada foi executado/importado** — o desenho
foi adaptado com o código do jogo (prévia 3D real da espécie continua).

- Identidade do desenho: céu/mar em degradê, título inclinado com
  contorno ("Ilha" creme, "Bruma" amarelo), caixas creme com borda grossa
  e sombra dura, grade de espécies colorida (uma cor por espécie),
  ficha com dieta/tag/estatísticas, vagas da turma (Você + 2 livres),
  Jogar sozinho em lava, Criar sala em amarelo, Entrar em verde.
- Retrato: título, ficha+grade e caixa de jogar empilhados, rolável sem
  corte; paisagem: espécie | jogar lado a lado numa tela só; pequeno
  360×640 sem sobreposição. Alvos de toque ≥44 px medidos no QA.
- Nome, código da sala, criar/entrar/solo/continuar/retomar, gráficos e
  bichos funcionando nos mesmos IDs de sempre.

## Ícone novo do app instalado

O ícone antigo era uma porta escura com olhos — nada a ver com o jogo.
Novo ícone gerado de captura real do jogo (prévia 3D do espinossauro,
cores vivas, legível pequeno): `icons/icon-192.png`, `icon-512.png`,
`icon-maskable-512.png` (zona segura) e `apple-touch-icon.png` (180).
Manifest atualizado (maskable, tema `#10303a`, fundo `#7fd4dc`) e cache
do service worker em `bruma-2.6.0`. **Ícones são binários**: ao publicar,
precisam de upload web no GitHub (como os FBX da 1.9.0), o snapshot de
texto não os leva. Quem já instalou pode precisar reinstalar p/ trocar
o ícone na tela inicial do aparelho.

## Testes (antes de entregar)

- Suíte inteira verde: **37 arquivos** (`testes/test*.mjs` de dentro de
  `testes/`, `test.mjs` da raiz), incluindo o novo `test-arsenal.mjs`
  (8 verificações: grade, troca guarda progresso, ida/volta iguais,
  cooldown/combate/fome/sede bloqueiam com motivo, margem/água/voador,
  3 jogadores com arsenais independentes e troca sincronizada, save
  antigo, cooldown no sim). Expectativas de protocolo atualizadas
  14 → 15 nos testes antigos (mudança intencional declarada).
- QA 3 abas (`testes/qa-arsenal.mjs`, PeerJS falso): sala com 3, troca
  pela UI de verdade (Mais → Trocar → grade → confirmar), companheiros
  veem e recebem "Gabriel trocou para Plesiossauro!", cooldown mostrado
  ao reabrir, volta ao espinossauro Adulto 62% com a vida guardada nos três,
  convidada troca para pterodáctilo pelo anfitrião, solo sem botão de
  troca, zero erros de página. Capturas em `capturas/arsenal/`.
- QA tela inicial (`testes/qa-tela-inicial.mjs`): retrato 390×844,
  paisagem 844×390 e pequeno 360×640 — zero sobreposição, nada fora da
  tela, nenhum alvo <44 px, zero erros. Capturas em `capturas/arsenal/`.

## Custo e limites honestos

- Custo de desenho: zero (troca só muda espécie/estado; grade é DOM leve
  fora do HUD). Estado da sala cresce um pouco (até 8 registros parados
  por jogador no snapshot/save).
- Não testado: 3 celulares reais com PeerJS de verdade (aqui 3 abas),
  toque/FPS no aparelho, ícone na tela inicial real (exige publicar +
  reinstalar), troca com a partida cheia de eventos ao mesmo tempo.
- Dinossauro guardado não envelhece nem sente fome enquanto descansa —
  decisão do desenho aprovado (arsenal, não mundo paralelo).
