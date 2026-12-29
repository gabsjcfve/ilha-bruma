# Etapa 4 — Mundo visual (2.3.0)

Base publicada 2.2.0 (PR #19, protocolo 12). Gabriel testa no aparelho e aprova
antes de publicar, pela regra do Documento Mestre. Backup da 2.2.0 em
`~/workspace/ilha-bruma-backup-pre-etapa4/`. Sem borboletas (removidas na
2.2.0 a pedido dele e não reintroduzidas).

## 1. O que mudou e em quais arquivos

**Árvores e vegetação — `js/flora.js`, `js/world.js` (só `plants()`)**
- Silhueta/cor por variante, mesmos kinds: anciã dossel/oca com espigão de
  galho morto, nó oco, arcos de raiz, cortinas de musgo e fungos-prateleira;
  mangue com 5 arcos de raiz + pneumatóforos e barba pálida, cipreste em
  2 andares; palmeira-real ereta, coqueiro/touceira com saia seca; emergente
  de copa achatada, guarda-chuva com bromélias; seca com galhos nus também no
  far, buracos de pica-pau e casca descolando; caída com prato de raízes,
  samambaias e prateleiras no tronco; conífera verde-azulada com pinhas,
  araucária em andares, cycad com pinha central. Atlas com fissuras/musgo na
  casca e copa em 3 camadas (0 triângulos).
- Distribuição por bioma+altitude com campos determinísticos (bosque×clareira
  ~80 m, tufos ~17 m, altitude, margem a ≤9 m da água, borda de trilha):
  núcleo de bosque × clareira interna, flor em manchas de prado, arbusto em
  moitas, serra por andar (topo pedra+tufo seco), cânion verde só perto da
  água, praia com linha de vegetação, pântano com taboa em tufos, faixas de
  margem, borda de trilha só planta baixa e menor (corredor legível).
- Amostra da grade: plantas 19.525 → 18.862 (−3,4%), triângulos de planta
  −2,5%; agrupamento flor/taboa 4,6×, samambaia 2,5× (uniforme ≈1).
  Fingerprint `634ea56d` e 17.379 sólidos inalterados; geografia/seed/save
  intactos, ninguém dentro de pedra/água.

**Cenário, água, terreno, vulcão — `js/scenery.js`, `js/particles.js`,
`js/game.js` (1 linha: esteira com porte real)**
- Grama/planta baixa amassa e desvia para longe do jogador (~3,4 m, topo
  deita mais que a base; `uTrample` Baixo 0,45/Médio 1/Alto 1,15).
- Pegada proporcional ao peso: pesado marca mais fundo, largo e duradouro e
  deixa sinal até em terra seca; leve marca menos fora da lama; pedra/
  montanha/cânion/caverna sem pegada; jitter p/ não parecer carimbo.
- Esteira de anéis ao nadar (único draw call novo; teto 16/28/40 por perfil),
  tamanho/vida/força pelo porte e velocidade reais; `ripple` de partículas
  virou anéis concêntricos + espuma proporcionais.
- Água (só fragmento, `uDetail` Baixo 0,3): renda de espuma na margem que
  lambe e recua, flocos na correnteza, remoinho de margem; cachoeira com
  véu de fios verticais e poço fervendo; praia com segunda arrebentação e
  listras de areia no raso. Água fora da terra continua 0 m² (3 seeds).
- Terreno (só cor/fragmento): estratos finos e cascalho em encosta, neve
  irregular cintilante, areia com ondinhas e grão, lama em placas, caminho
  com miolo gasto + pedrinhas + borda de terra solta; pedras com musgo na
  margem, neve no alto, pedra quente no cânion; caverna com estratos,
  umidade e brilho mineral.
- Vulcão: onda de calor descendo as fendas + crosta escura, canais de cinza
  e aro de cratera, brilho de calor pulsante (mais à noite), fumaça em dois
  tons, brasas pulsando. Sem distorção de calor (custo).

**Atmosfera e som por bioma — `js/atmosphere.js`, `js/palette.js`,
`js/audio.js`**
- Cada bioma com cor de luz própria, bruma, propensão a poça e abrigo de
  vento, interpolados na transição; vulcão vira overlay gradual por
  proximidade (antes só cinza/ronco). Tint só de dia e fora da caverna —
  noite/crepúsculo calibrados da 1.6.0 intactos.
- Amanhecer/entardecer graduais (smoothstep entre chaves do céu, extremos
  idênticos); névoa sobre os lagos ao amanhecer pousando na lâmina d'água;
  chuva com poças que aparecem cedo e demoram a secar (molhado visual por
  bioma alimentando o reflexo que já existia); relâmpago com envelope
  clarão→vale→repique redesenhando o traço; rajada abafada na mata e
  canalizada na serra/praia/cânion.
- Áudio ambiente com assinatura: gaivotas na costa, borbulha em pântano/lago,
  eco em cânion/serra, insetos no campo ao entardecer, sapos de dia no
  pântano, coruja na serra, timbre de pássaro por bioma. Sintetizado, picos
  contidos, sem loops novos.

**Versão:** cache `bruma-2.3.0` em `sw.js` (sem arquivo novo no CORE),
entrada no `LEIAME.md`. Protocolo continua 12 (visual não muda a rede);
qualidade só muda desenho; FBX intactos; HUD/pesca/mistérios/dia 60/noite 30
preservados.

## 2. Testes rodados e resultados

- Antes: suíte inteira verde (31 arquivos). Depois: **34/34 arquivos verdes**
  (3 novos: `test-etapa4-flora` 11 verificações, `test-etapa4-cenario` 7,
  `test-etapa4-atmosfera` 8). `test-ui` atualizado só na invariante da bruma
  (fórmula nova com `lakeMist`, mesma exigência).
- QA em navegador headless (swiftshader): capturas por bioma sem erros de
  página nos três perfis; bench de perfis sem erros.
- Água fora da terra 0 m² nas 3 seeds; fingerprint/sólidos inalterados;
  determinismo de `world.js` conferido no teste novo.

## 3. Custo de desenho antes/depois (mesmos pontos/câmera/hora)

Médio, 12 pontos (floresta, pântano, vulcão, montanhas, praia, cânion,
lago-rio, cachoeira, caverna, amanhecer, entardecer, chuva): chamadas
**+1 em todos** (a esteira), triângulos **+1,5% a +2,9%** (ex.: floresta
394→395 chamadas, 156,6k→159,3k tri; vulcão 394→395, 116,5k→118,8k;
amanhecer 419→419, 127,3k→130,0k).
Baixo (4 pontos): chamadas +0 a +2, triângulos +0,4% a +1,8%.
Alto (4 pontos): chamadas +1 a +5 (praia, variação de pool), triângulos
+1,6% a +2,4%. Bench de perfis (ponto da Etapa 3): Médio 401→402 chamadas,
125,4k→127,3k tri (+1,5%); Alto 438→439. Dentro da meta: desenho não
explodiu; FPS real só no aparelho, com o diagnóstico da Etapa 3.

## 4. Capturas de antes e depois

`capturas/etapa4-antes/` × `capturas/etapa4-depois/` (Médio, 12 pontos:
8 biomas + cachoeira + amanhecer/entardecer/chuva) e
`etapa4-antes-low/high` × `etapa4-depois-low/high` (floresta, vulcão, praia,
amanhecer). Roteiro reproduzível: `testes/capturas-etapa4.mjs`.
Conferidas visualmente: amanhecer no lago com bruma e margem florida,
pântano com mangue de raízes em arco e lama em placas leem bem; o ponto de
floresta tem copa colada na câmera (fade pontilhado) igual no antes — é o
ponto de câmera, não regressão.

## 5. O que não foi testado

- Aparelho real: FPS/toque/cor/som, intensidade do amassado/esteira/espumas
  e do tint por bioma no celular dele; vento audível mais baixo na mata.
- Multiplayer em dois aparelhos (nada de rede mudou, protocolo 12).
- Atlas mais denso pode ler mais opaco; palmeira-real mais alta (10,5 m);
  arcos de raiz alcançam ~3,5–4 m visualmente além do raio de colisão
  (só visual, como já era); flor total −23% fora dos prados (intencional:
  mancha > salpico; 1 número p/ reflorir se ele quiser).

## 6. Riscos, pendências e como desfazer

- Risco principal é gosto visual e FPS no aparelho — por isso candidata
  local, sem publicar. Botões de ajuste fino já existem: `uTrample`,
  `uDetail`, teto da esteira por perfil, `meadow` da distribuição.
- `uni.wet` visual também alimenta a força da pegada: marca um pouco mais
  cedo na chuva (coerente com chão molhado).
- Desfazer: restaurar `~/workspace/ilha-bruma-backup-pre-etapa4/` (2.2.0
  publicada) — nenhum save/protocolo/geografia foi tocado.
