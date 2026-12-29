# Etapa 3 — Desempenho e gráficos (2.2.0)

Documento Mestre, Etapa 3. Base: 2.1.0 publicada (Etapa 2 aprovada pelo
Gabriel no aparelho). Backup da base em
`~/workspace/ilha-bruma-backup-pre-etapa3/`. Publicada como 2.2.0 com OK do Gabriel
("Publica pra eu testar"); o julgamento no aparelho fecha a etapa. A meta da etapa
(30 FPS estáveis no Baixo no celular dele) só se fecha jogando no aparelho;
aqui vão os números comparáveis e o diagnóstico p/ ele medir.

Inclui, a pedido do Gabriel durante a etapa: **borboletas removidas**
(ficavam no caminho como quadradinhos coloridos). Saíram o spawn, a malha
instanciada e o helper; pássaros, caranguejos, flores e vagalumes ficam.
Teste `test-2-0-vivo.mjs` atualizado intencionalmente (vida ambiente:
3 → 2 draw calls, `butterflies === 0`).

## 1. O que mudou e em quais arquivos

- **`js/graphics.js` (novo, puro/sem DOM)** — presets `QUALITY` (movidos de
  `scenery.js`, que reexporta), personalizado normalizado com faixas,
  resolução modo→pacote (`resolveGraphics`), detecção automática
  (`detectAuto`/`autoStep`), faixas de IA/animação e busca espacial
  (`SpatialGrid`) + pool com teto (`createPool`).
- **Diagnóstico opcional** (`index.html`, `css/ui.css`, `js/ui.js`,
  `js/game.js`) — desligado por padrão, liga em Ajustes. Mostra FPS atual
  (EMA) e médio da sessão, ping, chamadas de desenho, triângulos,
  resolução efetiva, animais ativos/total, pool, qualidade em uso e
  modelos baixados (n/9 e MB). Ping vem das estatísticas WebRTC do
  PeerJS (`candidate-pair.currentRoundTripTime`) — **sem mudar o
  protocolo**; no solo mostra "solo".
- **Gráficos personalizados** (`js/ui.js`, `index.html`, `js/game.js`,
  `js/scenery.js`, `js/atmosphere.js`, `js/particles.js`, `js/life.js`) —
  distância de visão (120–420 m), sombras (desligadas/512/1024/2048),
  vegetação, água (simples/reflexo/reflexo+brilhos), partículas, névoa,
  resolução (teto de pixelRatio) e limite de FPS (30/45/60/sem limite).
  Baixo/Médio/Alto continuam com os mesmos números de sempre.
  **Automático**: detecta memória/núcleos/tela ao abrir e, jogando, sobe ou
  desce um degrau a cada janela de 4 s (desce abaixo de 26 FPS médios,
  sobe acima de 55, 10 s de folga entre trocas). Persiste em
  `bruma-q` + `bruma-cfg` (campo novo `gfx`/`diag` com padrão; save antigo
  abre igual). Qualidade muda só o desenho — estado, colisão e rede não.
- **IA em três faixas** (`js/ai.js`) — decisão a cada 0,25 s perto
  (<120 m do jogador), 1 s no meio (120–260 m), 3 s longe (>260 m, como
  já era). O movimento continua em todo passo de simulação: sem
  teleporte, sem atravessar obstáculo (o `walk` e as colisões são os
  mesmos). Só o anfitrião simula, como antes.
- **Animação em faixas** (`js/game.js`) — perto todo quadro, meio a cada
  2, longe a cada 4, sempre com o dt acumulado (sem salto visual).
  Jogadores animam todo quadro.
- **Busca espacial dos animais** (`js/ai.js` + `js/graphics.js`) —
  `world.nearby` já cobria os sólidos do terreno; faltava as entidades
  vivas. Grade de 40 m refeita por passo alimenta a decisão (raio 160 m)
  e a separação entre animais (raio 14 m, só perto/meio), no lugar de
  varrer a fauna inteira por animal.
- **Pooling/descarte por distância** (`js/game.js`) — malha de animal além
  de 1,25× a distância de visão sai da cena e volta p/ um pool por espécie
  (teto 2; excedente solta os materiais clonados — a geometria é do cache
  e não é descartada). Partículas e vegetação já eram pools instanciados;
  terreno detalhado distante já era descartado.
- **Peso dos modelos** (`js/models.js`) — medido: 9 FBX somam
  **10.223.356 bytes (~10,2 MB)**. A regra do documento proíbe alterar
  FBX, então o ganho é o carregamento preguiçoso que já existia, agora
  medido e visível no diagnóstico: o modelo só baixa quando a espécie
  aparece (prévia do menu, jogador, fauna perto) e fica no cache do
  service worker. No QA solo: **2/9 modelos, 2,0/9,7 MB** baixados.
  Proposta p/ reduzir de verdade, se um dia ele autorizar mexer nos
  arquivos: reexportar com menos chaves de animação ou converter p/ GLB
  com compressão — fora desta etapa, pela regra.
- **`sw.js`** — cache `bruma-2.2.0`, `js/graphics.js` entra no `CORE`.
- **Protocolo continua 12** (gráficos/diagnóstico não mudam a rede),
  seed/geografia/save intactos.

## 2. Números antes/depois

Mesmo ponto/câmera/hora, fauna afastada p/ a IA não contaminar
(`node testes/bench-perfis.mjs <pasta>`, SwiftShader — só comparativo):

| Perfil | Chamadas antes → depois | Triângulos antes → depois |
|---|---|---|
| Baixo | 383 → **382** | 87.368 → **86.808** |
| Médio | 402 → **401** | 126.452 → **125.444** |
| Alto | 439 → **438** | 230.287 → 236.048* |

\* Alto: a contagem de plantas carregadas no ponto variou entre as
rodadas (360 → 458 instâncias, carregamento progressivo) — não é custo
novo da etapa; chamadas caíram 1 (a malha das borboletas) nos três.

Simulação (`node testes/bench-etapa3.mjs <pasta>`, 1.800 passos de 1/30,
seed fixa, VM compartilhada): antes 0,49–0,54 ms/passo, depois
0,49–0,50 ms/passo — **igual dentro do ruído**; o ganho estrutural é a
decisão do meio/longe rodar 4–12× menos e a busca não varrer a fauna
inteira, o que segura o custo quando houver mais bichos. Geração do mundo
não mudou (mesmo código; medianas de 6,3–7,0 s nesta VM, variância alta).

Personalizado de verdade no QA (visão 140 m): 366 chamadas / 78k
triângulos no mesmo aparelho emulado, contra 401/125k do Médio padrão —
quem quer FPS tem onde cortar sem perder o jogo.

## 3. Testes rodados e resultados

- Suíte inteira de `testes/test*.mjs` (31 arquivos, incl. novo
  `test-etapa3.mjs` com 28 verificações: presets intactos, personalizado
  normalizado, automático, faixas, grade espacial, pool, peso dos
  modelos, cfg antigo, protocolo 12, 20 s de ecossistema sem teleporte).
- `test-2-0-vivo.mjs` atualizado pela remoção das borboletas.
- QA jogando (`testes/qa-etapa3.mjs`): solo, Ajustes → Personalizado
  (controles visíveis), diagnóstico ligado mostrando FPS/ping/chamadas/
  triângulos/animais/modelos, visão curta + limite 30 aplicados,
  Automático resolvendo "Automático (Médio)", **zero erros de página**.
- Benchmarks antes/depois acima (`bench-perfis.mjs`, `bench-etapa3.mjs`).

## 4. Capturas

`capturas/etapa3/`: `ajustes-personalizado.png` (controles novos),
`diagnostico-jogando.png` (diagnóstico no canto, sem cobrir o objetivo),
`automatico.png`. O desenho dos presets não mudou (mesmos números), então
antes/depois visual de bioma fica p/ a Etapa 4, como o documento manda.

## 5. O que não foi testado / riscos / como desfazer

- **Não testado:** FPS real, toque, som e ping no aparelho do Gabriel
  (meta 30 FPS no Baixo é o julgamento dele, com o diagnóstico ligado);
  multiplayer em dois aparelhos com personalizado/automático diferentes
  em cada um (por desenho não afeta rede, mas só o jogo real prova);
  automático subindo/descendo em aparelho quente.
- **Riscos:** animação a cada 2/4 quadros pode parecer menos suave em
  animal do meio/longe (dt acumulado evita salto, mas o olho dele manda);
  automático pode trocar de degrau no meio da partida (folga de 10 s e um
  degrau por vez mitigam); pool reusa malha com estado de animação
  anterior (reset de `first` recoloca no lugar sem deslizar).
- **Desfazer:** backup completo da 2.1.0 em
  `~/workspace/ilha-bruma-backup-pre-etapa3/`; a candidata não foi
  publicada, então nada muda p/ quem joga até ele aprovar.
