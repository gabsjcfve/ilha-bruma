# Etapa 6 — Crescimento e sobrevivência (+ pterodáctilo pescando)

**2.5.0 publicada** para Gabriel testar no aparelho e
aprova antes de publicar (regra do Documento Mestre). Base: 2.4.0
publicada (PR #21). Backup da 2.4.0 em
`~/workspace/ilha-bruma-backup-pre-etapa6/`.

Pedido do Gabriel junto da etapa: *"ajuste para o que voa poder comer
peixes e tals. Ok? Igual o de água"*.

## 1. O que mudou e em quais arquivos

### Pterodáctilo pesca de verdade
- `js/fish.js`: pterodáctilo (7) entrou em `FISH_EATERS`, junto de
  espinossauro e plesiossauro — mesmo sistema, mesmo anel honesto.
  Alcance vertical do rasante `FISH_VERT_FLY=4,6 m` (a garra alcança a
  superfície voando baixo); alto demais o anel **não** promete.
  `fishHint` devolve `above` (altura sobre a água) p/ o HUD ensinar.
  Selvagem faminto desce rasante e pesca sozinho (a IA de voo já mira
  surf+3 perseguindo; pousado longe não pesca).
- `js/game.js`: prompt próprio — "Cardume abaixo a X m — desça rasante
  sobre a água até o anel ficar verde" e, no verde, "Peixe ao alcance!
  Toque em ATACAR p/ fisgar no rasante". Comer/Beber também pesca
  (mesma regra dos outros), e a habilidade de caça fisga na hora.
  Com Reconhecimento ativo, o anel aparece de mais longe (90 m).
- `js/tutorial.js`: passo Comer do pterodáctilo ensina o rasante;
  passo Atacar avisa do botão ★ ao virar Jovem.

### Estágios claramente diferentes
- Novo `js/growth.js` (puro, sem DOM): escala visual filhote **0,34** →
  Jovem 0,58 → Adulto 0,84 → Ancião **1,08** (antes 0,42→1,04);
  força `stagePower` 0,55→1,25; resistência `stageResist` 1,25→0,75;
  aparência por estágio (filhote claro/lavado, jovem vivo, adulto
  cheio, ancião acinzentado) e 3 cores naturais (Natural/Clara/Escura)
  por indivíduo — a cor muda a cada geração do ovo.
- `js/models.js`: aparência aplicada por código nos materiais
  clonados (cache por estágio/cor), **FBX intactos**. Selvagem jovem
  usa a escala `sc`; jogador usa o crescimento.
- `js/rules.js`: dano do ataque usa a força do estágio; massa
  acompanha a nova escala. `js/ai.js`: tamanho usa a mesma escala;
  dano no jogador aplica resistência/escudo/proteção; terrestre
  selvagem atualiza `y` com o relevo (não fica o y velho do spawn —
  defeito achado pelo teste da habilidade).

### Habilidade por espécie (recarga e limite)
Botão **★** junto aos primários (tecla Q), sem poluir o HUD: ocupa o
canto da fileira do Atacar. Desbloqueia no **Jovem (25%)**, nível 2 no
Adulto, nível 3 no Ancião com recarga 25% menor. Sempre custa fôlego
e tem recarga (18–40 s); o botão mostra "★ 25%" bloqueado, "★ 12s"
recarregando e pulsa quando pronto. Só o anfitrião executa
(`js/rules.js`, ação `abil`).

| Espécie | Habilidade | Efeito |
|---|---|---|
| Velociraptor | Agilidade | Arrancada (impulso), fôlego de volta, ataque libera, bando acompanha |
| Parassauro | Chamado de alerta | Herbívoros fogem, predadores marcados, reconhecimento curto |
| Tricerátopo | Investida | Carga frontal com dano/empurrão + pele dura breve + impulso |
| T-Rex | Mordida devastadora | Dano enorme à frente, sangramento, pavor |
| Estegossauro | Defesa com a cauda | Varredura em volta, dano e empurrão |
| Apatossauro | Grande resistência | Metade do dano por 10–22 s + cura leve |
| Espinossauro | Caça aquática | Alcance de pesca/dano maiores por um tempo + impulso; fisga na hora |
| Pterodáctilo | Voo e reconhecimento | Cardumes/perigo de longe, fôlego de volta, impulso |
| Plesiossauro | Mergulho e caça aquática | Fôlego de mergulho cheio, alcance de pesca maior; fisga na hora |

### Estatísticas e histórico de vida
- `js/growth.js` + `js/sim.js`: tempo de vida, distância, peixes,
  usos de habilidade, crescimentos e mortes contam no anfitrião;
  histórico (últimos 12 fatos: virou Jovem e desbloqueou a habilidade,
  caiu e renasceu…) em `js/quests.js`/`js/rules.js`.
- `js/legacyui.js`: tela do Legado ganhou Habilidade, Estatísticas,
  cor/aparência e Histórico de vida. Painel expandido do HUD mostra
  habilidade, nível e cor.

### Multiplayer: filhote jogável ao lado do adulto
- Junto do companheiro (<34 m): filhote apanha 40% menos, gasta 20%
  menos fome/sede, cresce 35% mais rápido (filhote/jovem) e cura mais
  rápido descansando (`js/survival.js`, `js/ai.js`, `js/sim.js`).
- Atrás do companheiro (>26 m): +18% de velocidade p/ alcançar o
  grupo (`js/game.js`). Impulso de habilidade também acelera.

### Ferimentos e descanso sem obrigação
- Descansar cura de verdade (ferimento 0,85/s, vida 2,6/s) e o
  sangramento estanca mesmo sem descansar (0,35/s); jovem recupera
  fôlego mais rápido que ancião. Nada virou obrigação nova.

### Rede, save, cache
- **Protocolo 12 → 13**: a ação `abil` é nova na rede e o snapshot do
  animal leva `sc` (escala do filhote selvagem). Os dois aparelhos
  atualizam juntos; tela de versões diferentes já existente.
- Save antigo abre mantendo crescimento/descobertas: estatísticas,
  histórico e cor ganham padrão (`js/save.js`, `fillGrowth`).
- Cache `bruma-2.5.0`, `js/growth.js` no CORE do `sw.js`.
- Sem borboletas (não voltaram), sem olhos-bola, sem balanço de rabo
  por código, pesca de anel verde preservada e estendida ao voador.

Arquivos: `js/growth.js` (novo), `js/fish.js`, `js/rules.js`,
`js/survival.js`, `js/ai.js`, `js/sim.js`, `js/net.js`, `js/save.js`,
`js/quests.js`, `js/models.js`, `js/game.js`, `js/tutorial.js`,
`js/legacyui.js`, `js/icons.js`, `index.html`, `css/ui.css`, `sw.js`,
`LEIAME.md`, testes novos/atualizados.

## 2. Testes rodados e resultados

- Antes: suíte inteira verde, **34/34 arquivos** (linha de base).
- Novo `testes/test-etapa6.mjs` — 9 verificações: estágios distintos;
  ptero pesca rasante/pousado e alto não promete; ptero selvagem
  pesca; 9 habilidades (desbloqueio/custo/recarga/níveis/dano);
  efeitos por espécie; filhote junto do adulto (cresce mais, gasta
  menos, apanha menos); ferimento/descanso; estatísticas/histórico +
  save antigo; protocolo 13 dos dois lados (convidado usa habilidade
  pelo anfitrião, snapshot leva o estado).
- Expectativas antigas atualizadas só onde a mudança foi intencional:
  `VERSION` 12→13 em 7 testes.
- QA jogando (`testes/qa-etapa6.mjs`, navegador): pterodáctilo sobre
  o cardume com anel verde + prompt de rasante, clique real em
  **Atacar** → peixe comido, fome 40→50, estatística contou;
  habilidade do ptero (reconhecimento) e do T-Rex (devastadora,
  alvo 200→132 de vida) pelo botão ★; filhote × adulto lado a lado.
  Capturas em `capturas/etapa6/`.
- Suíte inteira depois: ver resumo da entrega (35/35 com o teste novo).

## 3. O que não foi testado

- Aparelho real: sensação do rasante no toque, FPS, som, vibração e
  multiplayer em dois aparelhos com o protocolo 13.
- Equilíbrio fino das habilidades em partida longa (recargas/danos são
  ponto de partida, ajustáveis num número cada).
- Cor/aparência por estágio no olho do Gabriel (captura mostra, o
  julgamento é dele).

## 4. Capturas

- `capturas/etapa6/ptero-rasante-anel-verde.png` — rasante com anel
  verde, prompt e botão ★ Voo.
- `capturas/etapa6/ptero-peixe-comido.png`
- `capturas/etapa6/trex-habilidade.png` — mordida devastadora.
- `capturas/etapa6/filhote-x-adulto.png` — filhote × adulto.

## 5. Riscos, pendências e como desfazer

- Protocolo 13 exige os dois aparelhos na mesma versão (fechar e
  reabrir o app nos dois).
- Filhote menor (0,34) muda a leitura de tamanho e a câmera no começo
  — se ficar pequeno demais, é um número em `js/growth.js`.
- Habilidades de dano em área podem assustar a fauna em volta (fuga) —
  intencional nas de pavor; frequência depende da recarga.
- Desfazer: backup completo da 2.4.0 em
  `~/workspace/ilha-bruma-backup-pre-etapa6/`; a candidata não foi
  publicada, então a versão no ar continua a 2.4.0.
