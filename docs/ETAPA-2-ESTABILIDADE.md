# Etapa 2 — Estabilidade e jogabilidade (Documento Mestre)

**2.1.0 publicada**. Base 2.0.0 publicada. Backup em
`~/workspace/ilha-bruma-backup-pre-etapa2/`. Documento mestre em
`docs/DOCUMENTO-MESTRE.md`.

## 1. O que mudou e em quais arquivos

Auditoria medida antes de corrigir (6 seeds no mundo; parâmetros por espécie
na jogabilidade). Defeitos reais encontrados e corrigidos na causa:

**Mundo/colisões**
- `js/world.js`: Árvore Anciã do Planalto estava dentro do canal do rio
  (profundidade 1,44–1,60 m) e selava a rota do nadador Lago do Planalto →
  mar nas 6 seeds medidas. Movida para a margem (657,594).
- `js/world.js`: pedra/espigão não nasce mais em parede (slope > 1,6) — eram
  58 pedras flutuando > 0,5 m na seed do jogo, pior 16,65 m. Gigante de
  samambaia checa o anel depois de escalar. Sólidos 17.459 → 17.379.
- `js/scenery.js` (fora da lista prevista, só visual): saia do LOD do terreno
  com queda mínima de 28 m — havia frestas de até ~25 m na costura em
  penhasco. Sem efeito em estado/colisão.
- `js/motion.js`: `solidTop` com o topo real da copa (tall 14→22·s etc.) —
  voo e câmera atravessavam o topo das árvores.
- Água fora da terra continua **0 m²**, rede de água conectada, rios sem
  interrupção, determinismo intacto (fingerprint novo `634ea56d` só pelos
  sólidos acima; relevo/água/geografia idênticos).

**Jogabilidade/peso**
- `js/game.js`: aceleração/frenagem com inércia real por massa (antes todo
  terrestre atingia 90% da velocidade em 0,23–0,50 s e o apatossauro parava
  em menos distância que o velociraptor); teto de velocidade angular por
  massa (giro de 180° não é mais instantâneo); freio na curva
  (`top × max(.35, cos erro)`, mesma regra da IA); histerese de corrida
  (reengata só com fôlego > 15, sem oscilar andar/correr).
- `js/motion.js`: salto do plesiossauro sai da água de verdade (antes o ramo
  normal amortecia e ele nunca emergia, gastando fôlego por nada);
  pterodáctilo em stall pousa (antes flutuava a 1,1 m do solo para sempre
  sem segurar Descer, drenando fôlego).
- `js/rules.js`: combate justo — mira assistida só até ~104° e girando no
  limite do corpo (antes apatossauro de costas girava 180° instantâneo e
  matava), tolerância vertical curta (antes mordia 13 m acima), dano cheio
  no alvo principal e metade nos demais (antes T-Rex matava 5 de uma vez com
  dano cheio), fôlego nunca negativo em pulo/ataque.
- `js/combat.js`: barra de alvo não aparece para quem voa alto; alvo travado
  solta se afastar demais na vertical.
- `js/camera.js`: distância mínima escala com o corpo (câmera não entra no
  apatossauro), zoom máximo de gigante 3→2,2 (não afasta a ~150 m);
  `js/game.js`: antecipação de foco proporcional à distância (filhote).
- `js/game.js`: setas e Shift direito funcionam; segurar Atacar/Comer-Beber
  repete no ritmo da recarga.

**Rede/save/carregamento**
- `js/sim.js`: **protocolo 11 → 12** porque sólidos/colisão mudaram — os dois
  aparelhos precisam da mesma versão (a tela de versões diferentes já existe).
  Posição/animação/ataques/clima/horário já viajavam do anfitrião e foram
  conferidos nos testes de protocolo existentes.
- `js/save.js`: `normalize()` — save antigo ganha campos novos com padrão
  (evento, peixes, clima, missões, descobertas, conquistas) e números sãos,
  sem perder espécie/posição/crescimento/missões/descobertas. Chaves
  `bruma-solo`/`bruma-sala4` intactas.
- `index.html` + `css/ui.css` + marcas em `js/game.js`: carregamento com
  progresso real por etapa (menu → rede → motor → pronto), erro com mensagem
  e botão "Tentar de novo", aviso se demorar — sem tela preta nem botões
  vazios sem explicação.
- `sw.js`: cache preparado `bruma-2.1.0` (publicação depois da aprovação).

Preservado: HUD limpo, pesca anel verde, mistérios, voo/nado/câmera 360/1ª
pessoa, sem olhos-bola, sem balanço de rabo por código, pé conectado,
dia 60/noite 30, FBX intactos, nada removido.

## 2. Testes e resultados

- Base antes: 28 arquivos de teste verdes.
- Depois: suíte inteira verde — 29 arquivos (novo `testes/test-etapa2.mjs`,
  8 verificações: anciã fora do rio, sem pedra em parede, salto do plesio,
  stall pousa, combate justo, fôlego ≥ 0, save antigo, protocolo/câmera).
  Expectativas atualizadas só onde a mudança foi intencional e declarada:
  protocolo 12 (6 arquivos), fingerprint/contagem de sólidos, limites de
  câmera.
- QA jogando (`testes/qa-etapa2.mjs`): erro de carregamento simulado mostra
  mensagem + "Tentar de novo"; carregamento normal chega a "Pronto 100%" e
  some; solo jogando sem erros de página.

## 3. O que não foi testado

- **Critério final da etapa: dois celulares reais jogando 20 minutos sem
  travar nem dessincronizar — julgamento do Gabriel no aparelho.**
- Sensação do peso novo (inércia/giro/freio na curva) no toque real.
- FPS/toque/som/multiplayer PeerJS real.
- Tronco caído: pontas ainda podem flutuar/atravessar (colisão é um círculo
  no centro) — correção visual de inclinação ficou pendente declarada, não
  fingida. Pulo terrestre continua arco visual (não pula obstáculo).

## 4. Capturas

- `capturas/etapa2/erro-carregamento.png` — erro com nova tentativa.
- `capturas/etapa2/menu-carregado.png` — menu após "Pronto 100%".
- `capturas/etapa2/solo-jogando.png` — solo jogando, HUD limpo intacto.

## 5. Riscos, pendências e como desfazer

- Protocolo 12: se um aparelho ficar na 2.0.0, a sala recusa com mensagem de
  versões diferentes — atualizar os dois juntos (fechar e reabrir o app).
- Peso novo muda a sensação aprovada na 2.0; se ficar pesado demais no toque,
  os coeficientes estão isolados (`accel/brake × 0,75`, teto angular
  `2,8 − 1,6·massa`) e ajustam sem tocar no resto.
- Desfazer: restaurar `~/workspace/ilha-bruma-backup-pre-etapa2/` (2.0.0
  exata) — nada foi publicado, a main continua na 2.0.0.
- Pendente p/ etapas seguintes: inclinação visual do tronco caído/ossadas,
  gargalo de profundidade Lago Alto→Espelho em seeds fora do jogo (0,272 m
  na seed atual, acima do mínimo de nado).
