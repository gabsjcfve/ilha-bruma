# Etapa 5 — Ecossistema vivo (2.4.0)

Base publicada 2.3.0 (PR #20, protocolo 12). Gabriel testa no aparelho e
aprova antes de publicar, pela regra do Documento Mestre. Backup da
2.3.0 em `~/workspace/ilha-bruma-backup-pre-etapa5/`. **Sem borboletas**
— removidas na 2.2.0 a pedido do Gabriel e não reintroduzidas, apesar de
o documento citá-las.

## 1. O que mudou e em quais arquivos

**Rotina com motivo — `js/ai.js`**
- Descanso em local seguro (`safeRestSpot`): cobertura perto, chão
  plano/seco (nadador: água navegável), longe de predador percebido.
  Se o lugar atual é ruim, o animal ruma ao ponto seguro antes de
  deitar/recuperar; se nenhum melhora, descansa onde está.
- Arbusto esgotado não prende mais o herbívoro: ele regrowna
  0,03/passo e o animal ficava em loop decide→Grazing→Idle no arbusto
  vazio (medido: tricerátopo 111 s parado). Arbusto só vale a viagem
  com comida de verdade (>2,5).
- Fontes novas p/ herbívoro sem estado novo: **pasto local** (capim,
  lento) e **ramoneio em árvore** (apatossauro/parassauro, mais
  rápido), sessão que esgota o retalho e manda procurar outro lugar.
  Arbusto continua sendo a fonte boa.

**Manada, filhotes, caça, sons — `js/ai.js`, `js/sim.js`, `js/game.js`**
- Filhotes selvagens nas espécies de manada/bando (velociraptor,
  parassauro, apatossauro): escala 0,58 derivada do índice+espécie —
  mesma conta nos dois aparelhos, **sem campo novo na rede**; vida e
  carne proporcionais, respawn mantém o porte, save antigo = adulto.
- Adulto protege filhote/companheiro ferido: põe-se entre a ameaça e
  o vulnerável, chama (alarme sincronizado) e enfrenta se fechar.
- Predador só caça com fome (hu>45; alfa >30) — antes continuava a
  caçada mesmo saciado.
- Presa foge ao ouvir (já existia, mantido); animal **investiga
  sons**: chamado/ataque ouvido vira investigação cautelosa, inclusive
  o Chamar do jogador.

**Territórios perceptíveis — `js/ai.js`, `js/game.js`**
- Aviso antes do ataque: territorial (tricerátopo, estegossauro,
  T-Rex, espinossauro, plesiossauro) encara, chama e cava o chão por
  ~6 s; só ataca se o intruso insistir e fechar distância. HUD mostra
  "⚠ Território defendido — recue ou prepare-se" no aviso único
  (abaixo do peixe ao alcance, acima do cardume).
- Habituação: intruso que não fecha deixa de ser avisado (cooldown
  35 s) — sem Alert eterno; fome/sede críticas vencem o aviso.
- Correção exposta pelo aviso: prompt do HUD quebrava se houvesse
  texto sem cardume (`fh.catchable` com `fh` nulo).

**Desvio de obstáculos e anti-preso — `js/ai.js`**
- Rumo candidato pontuado por progresso + folga dos sólidos −
  penalidade de água funda/declive (antes aceitava o primeiro que
  passava; espinossauro e parassauro prendiam em barranco de rio).
- Anti-preso: querendo andar e não saindo do lugar, abandona o alvo e
  segue rota de fuga persistente (não é sobrescrita por
  patrulha/manada); preso de novo, **escala devagar** p/ o ponto
  passável — sem teleporte (a primeira versão recolocava o animal e
  o teste da Etapa 3 reprovou; corrigido). Nadador nunca escala p/
  terra seca.

**Pequenos animais — `js/life.js`**
- Já existiam pássaros em V, caranguejos, vagalumes/pólen. Novo:
  **sapinhos discretos na margem** (4/7/10 por perfil, 1 draw call),
  salto curto e fuga se o jogador chegar perto — longe do caminho,
  sem repetir o incômodo das borboletas.

Cache `bruma-2.4.0` em `sw.js` (nenhum arquivo novo de jogo; CORE
inalterado). **Protocolo continua 12**, seed/geografia/save intactos,
faixas de distância da Etapa 3 preservadas, qualidade só desenho.

## 2. Testes e resultados

- `test-ai.mjs` cobre as regras novas: escala do filhote, adulto
  protegendo filhote e chamando, aviso territorial antes do ataque,
  predador sem fome não caça, investigar som, descanso seguro,
  pasto/ramoneio, saída do arbusto esgotado. Expectativa antiga
  atualizada intencionalmente: herbívoro sem arbusto agora pasta o
  capim (antes ficava sem comer).
- **Observação de 10 min** (`testes/observacao-etapa5.mjs`, mundo e
  sim reais, dt 0,25 s, observador longe): antes **2 janelas preso +
  2 parados sem motivo >20 s (máx 131,5 s)**; depois **0 presos, 0
  parados sem motivo (máx 3 s)**, 31/31 vivos, rotinas cumpridas
  (pastar/beber/descansar/explorar/caçar). Segunda seed (777) também
  0/0. Alert de guarda do ninho conta como motivo.
- Suíte inteira: **34/34 arquivos verdes** (única falha na rodada foi a
  expectativa antiga de prioridade do aviso em `test-ui.mjs`, atualizada
  intencionalmente p/ incluir o território e reverde; `test.mjs` da raiz,
  resto de `testes/`).
- QA jogando (`testes/qa-etapa5.mjs`, solo, cenas montadas via
  debug): manada com filhotes escala 0,58 confirmada, tricerátopo em
  Alert chamando com aviso de território no HUD, herbívoro rumando a
  comida, **zero erros de página**. Capturas em `capturas/etapa5/`
  (a manada fugiu do jogador na captura — poeira à esquerda).

## 3. O que não foi testado

- Aparelho real: sensação da proteção de filhote, frequência do aviso
  territorial, sapinhos no caminho ou não, som dos chamados, FPS,
  multiplayer em dois aparelhos (protocolo não mudou, mas o critério
  é do Gabriel).
- Filhote usa o mesmo modelo/animação do adulto em escala menor —
  sem proporção de filhote nem comportamento de seguir a mãe além da
  coesão de manada existente.

## 4. Capturas

`capturas/etapa5/manada-filhote.png`,
`capturas/etapa5/territorio-aviso.png` (aviso no HUD + tricerátopo),
`capturas/etapa5/herbivoro-pastando.png`.

## 5. Riscos, pendências e como desfazer

- Risco: aviso territorial pode parecer frequente em área de
  tricerátopo/estegossauro; habituação e cooldown limitam, ajuste é
  um número (`warnCd`/raio `terr`).
- Risco: pasto local pode deixar herbívoro menos dependente de
  arbusto; ritmo é 45% do arbusto e o retalho esgota.
- Pendente declarado: sinais físicos de território (marcas no chão)
  não entraram — o sinal é o animal encarando/chamando + HUD.
- Desfazer: restaurar `~/workspace/ilha-bruma-backup-pre-etapa5/`
  (2.3.0) ou reverter o PR da etapa; save antigo abre nos dois lados.
