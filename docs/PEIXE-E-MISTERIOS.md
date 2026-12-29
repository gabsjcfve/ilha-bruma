# Ilha Bruma 1.11.0 — peixe comestível + mistérios

Rodada de 29/12/2026 a pedido do Gabriel, que jogou a 1.10.0 com a Sarah e
relatou "não estamos conseguindo comer peixe", pedindo também mais locais de
mistério/exploração. Base 1.10.0 publicada; backup completo antes em
`~/workspace/ilha-bruma-backup-pre-misterios/`. **Nada publicado, sem PR/merge**
— entrega local com capturas p/ julgamento dele.

## Por que não comiam peixe (causa medida)
1. **Espinossauro não alcançava os cardumes dos lagos grandes.** Os cardumes
   ficavam no centro fundo; ele só vadeia até ~2,07 m. Medido no mundo real
   (seed 20261): no Lago Espelho o peixe mais perto da margem vadeável ficava
   a **28 m** (alcance da mordida: 7,7 m); Lago Alto 13,7 m, Lagoa das Garças
   15 m, Lago da Cratera 16,6 m — impossíveis. Em simulação de aproximação
   andando em linha reta, 14 de 20 cardumes deram zero capturas p/ ele.
   Reproduzido no jogo antigo (backup) em QA: espinossauro na margem do Lago
   Espelho atacou 3×, `fishN=0`, nenhum peixe visível nem aviso na tela
   (`capturas/qa-1110/antes-espino-lago-espelho-sem-peixe.png`).
2. **Nada na tela dizia que dava p/ pescar, nem quando.** Sem indicador de
   alcance, peixe pequeno (~1 m) e fundo (mediana 0,89 m abaixo da
   superfície, 10% a mais de 1,8 m — fora do alcance vertical antigo de
   1,8 m p/ quem nada na superfície), fugindo até 2,8 m de quem chega.
3. **O botão natural não pescava:** Comer/Beber só comia carcaça/arbusto e
   bebia; peixe era só no Atacar, e o tutorial destacava o Comer/Beber no
   passo "Comer" mesmo p/ os pescadores.

## Como ficou (como pescar)
- **Cardume de margem em todos os 8 lagos** (profundidade ~1,7 m, onde o
  espinossauro entra vadeando) + cardumes de centro/rios/mar: 20 → **26
  cardumes, 245 peixes**. Todo lago tem peixe alcançável pelo espinossauro
  (teste novo simula ele pescando em cada lago).
- **Indicação óbvia e honesta:** anel amarelo + aviso "Cardume a X m" ao
  chegar perto; **anel verde pulsante + "🐟 Peixe ao alcance! Toque em
  ATACAR para pescar" + botão Atacar pulsando** quando a mordida pega — o
  indicador usa exatamente a mesma regra da captura (`findCatch`).
- **Alcance generoso:** horizontal `reach+3,4 m` (plesio 8,4 m, espino
  9,3 m), vertical 3,4 m (superfície pega peixe fundo e mergulho pega peixe
  de cima; filhote idem), colado (<5 m) morde em qualquer direção, fuga do
  peixe menor (1,6 m), peixe 30% maior e mais perto da superfície, respingos
  no cardume perto.
- **Comer/Beber também pesca** quando o peixe está ao alcance (sem carcaça
  por perto; com sede de verdade e água doce, bebe primeiro).
- Tutorial/missão ensinam o anel verde; tutorial destaca o Atacar p/
  pescadores. Evento **Lago generoso**: peixe vale +50%. IA selvagem
  pescando mantida. Cardume repõe em 50–80 s, como antes.
- Passo a passo p/ o jogador: ache um cardume (respingos/anel amarelo) →
  chegue perto (espino: entre na água rasa da margem; plesio: nade ou
  mergulhe com Descer) → anel verde + aviso → toque **Atacar** (ou
  Comer/Beber) → "Peixe! Fome +X", splash, vibração.

## Mistérios (9 lugares escondidos)
Espalhados pela ilha, p/ explorar a pé, voando rasante, nadando e
mergulhando. Pistas (sem localização exata): ruínas de pedra na planície;
esqueleto gigante na praia do sul; gruta de cristais atrás da cachoeira do
noroeste; naufrágio na lagoa azul do sudoeste; ninho antigo entre as
samambaias do sudeste; altar nos terraços vermelhos do leste; arco submerso
no fundo do lago do centro; árvore oca na clareira da árvore mais velha;
círculo de ossos nas ilhotas do norte.
- **Descoberta ao chegar perto do jeito certo:** terra/caverna a pé ou voo
  rasante (voo alto por cima não entrega), naufrágio nadando, arco só
  mergulhando fundo. Banner com nome e contador x/9, recompensa uma única
  vez por jogador (vida/fôlego+energia/crescimento/banquete), conquista
  registrada, **só entra no mapa depois de descoberto** (✦ dourado).
- **Diário de exploração:** linha no objetivo "✦ Mistérios x/9 · pista: …"
  (região, sem seta nem distância) e contador no rodapé do mapa.
- **Pistas de longe sem entregar:** feixe de luz suave + pássaros circulando
  sobre mistérios não descobertos (somem depois de descobrir).
- **Evento dinâmico — Lua cheia:** durante o evento, as pistas brilham mais
  (raio de descoberta ×1,5), a recompensa vale metade a mais e os cristais
  da gruta acendem forte. Sem punição.
- Descobertas persistem no save, sobrevivem a morte e ovo (linhagem), são
  por jogador e decididas pelo anfitrião (convidado descobre no estado dele
  e recebe no snapshot).

## Declarações
- **Protocolo continua 11** (campos aditivos `p.mys`, como `ach`/`fishN`;
  snapshot segue <14 KB testado). Save antigo abre (completado no sim).
- **Mapa/seed/geografia não mudam** (seed 20261, 1,84 km). O que muda é a
  distribuição dos cardumes (derivada da seed+água, determinística nos dois
  aparelhos; `eaten` antigo só vira respawn de outro peixe, inofensivo).
- Cache do service worker: `bruma-1.11.0` (+ `js/mysteries.js` no CORE).
  Sem dependências novas; Three 0.160; sem build/TS.
- 9 espécies, animações, voo/nado/câmera/1ª pessoa preservados (diff restrito
  a fish/mysteries/game/map/sim/rules/tutorial/quests/index/css/sw + testes).

## Testes e QA
- Suíte inteira antes: **24/24 verdes** (1.10.0). Depois: **25/25 verdes**
  (com `test-misterios` novo; `test-voo-nado-camera` atualizado p/ a regra
  vertical nova, mantendo o limite "de muito acima não pega").
- `test-peixes` ganhou: cardume de margem pescável pelo espinossauro em
  **todos os lagos**, indicador honesto (anel verde == alcance real),
  superfície/mergulho, filhote/adulto, Lago generoso. Uma asserção antiga
  mudou de propósito: "de costas a 3 m não captura" virou a regra nova
  (colado morde em qualquer direção; longe de costas continua não).
- `test-misterios` novo (11 verificações): catálogo/pistas, lugares
  visitáveis, descoberta a pé/voo rasante/nado/mergulho/caverna, recompensa
  uma vez, lua cheia, save antigo, snapshot do convidado, diário, morte.
- QA headless jogando (`testes/qa-misterios.mjs`, Chromium+SwiftShader,
  three@0.160 local interceptado, nada disso entra no jogo): **QA OK, zero
  erros de página** — plesiossauro nadou até o cardume (amarelo→verde),
  clicou no **botão Atacar real** e comeu (fome 40→54), mergulhou e comeu
  de novo (→67), descobriu o arco mergulhando e o naufrágio nadando;
  espinossauro vadeou na margem do Lago Espelho, anel verde, Atacar comeu
  (40→53) e **Comer/Beber pescou o segundo**; andou até as ruínas, entrou
  na gruta e descobriu os cristais na lua cheia, mapa com ✦ e contador 2/9.
  Modo `antes` no backup prova o problema original (fishN=0).
- Capturas em `capturas/qa-1110/` (antes, cardume perto, anel verde+prompt,
  peixe comido ×2, pesca mergulhando, espino na margem, 9 mistérios, mapa).

## Custo (antes/depois, mesmo ponto, SwiftShader — só comparativo)
`testes/qa-perfis.mjs` no backup (1.10.0) e na candidata, mesmo ponto de
vista (fauna aleatória torna as chamadas ruidosas entre rodadas):

| perfil | chamadas antes → depois | triângulos antes → depois | fps headless antes → depois |
|---|---|---|---|
| Baixo | 565 → 377 | 78.776 → 82.696 | 2,44 → 2,41 |
| Médio | 773 → 575 | 119.076 → 123.746 | 0,97 → 0,93 |
| Alto | 993 → 1.474 | 211.281 → 233.153 | 0,58 → 0,54 |

Triângulos +4–10% (mais peixes desenhados perto + estruturas dos mistérios);
fps headless praticamente igual. Mistérios: 1 mesh fundida por lugar
(culling por distância/perfil) + feixes e pássaros instanciados
(2 chamadas) + cristais; peixes seguem 1 InstancedMesh (+2 chamadas do
anel/seta quando visível).

## Limites honestos
- Não testado em aparelho real (FPS/toque/som/multiplayer PeerJS real):
  julgamento no celular continua pendente, como nas rodadas anteriores.
- Mistérios são estruturas procedurais low-poly (sem colisão própria: dá p/
  atravessar pedras/ossos; o arco e o naufrágio não barram o nado).
- Completar os 9 pede mais de um modo de vida (mergulho/nado/terra) — por
  desenho, p/ a linhagem e p/ jogar a dois com espécies diferentes.
- O diário mostra uma pista por vez (a do próximo da lista), sem seta.
