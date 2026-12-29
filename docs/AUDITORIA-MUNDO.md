# Auditoria do mundo — World Overhaul (sobre a 1.8.2)

Backup pré-overhaul: `~/workspace/ilha-bruma-backup-pre-world/`.
Ferramenta nova: `testes/diagnostico-mundo.mjs` (mede terreno, água,
margens, assentamento, inclinação, spawns, biomas e seed; sem DOM).
Capturas nos mesmos 12 pontos antes/depois: `capturas/antes-mundo/` e
`capturas/depois-mundo/` (`testes/capturas-mundo.mjs`, Médio, meio-dia).
**Não publicado** — aguardando OK do Gabriel.

## Diagnóstico → causa → correção

### 1. Água vazando pela margem / borda suspensa (prioridade máxima)
- Medido antes (seed 20261): 16 células de borda suspensa, 19 amostras de
  margem seca abaixo do nível do rio, 20 pontos de borda de lago abaixo
  do nível. Perfil longitudinal: margem 0,5–3 m abaixo do nível em
  trechos longos dos rios 0 e 1.
- Causa: a margem era uma mistura fraca (`mix(...,smooth(best/16))`) que
  mal levantava terreno naturalmente abaixo do nível do rio; o nível da
  água era atribuído até 3 m fora do canal; o meandro do canal era
  ±9 m, descolando leito, margem e linha central; lago não tinha perfil
  de borda.
- Correção (`js/world.js`): margem com perfil próprio — piso sobe do
  leito (nível−0,3) até nível+0,9 em ~6 m, face externa desce em rampa
  de 0,5/m (sem parede artificial), dique some perto da foz/pântano
  (nível baixo) e o vau da trilha continua raso; meandro do canal
  reduzido para ±4 m; nível atribuído até 2,5 m fora do canal; borda de
  lago com perfil (nível−0,1 → nível+0,7) exceto perto de rio
  (entrada/saída não represada); passada de margem reforçada
  (5 passadas, alcance 2,4 m).
- Depois: borda suspensa 16→**1**, margem seca abaixo do nível 19→**0**,
  borda de lago 20→**1**, trecho de rio sem água **0** (antes e depois,
  pelo critério de haver água funda a 6 m da linha central).

### 2. Praia comendo a ilha / areia no interior
- Medido antes: bioma praia = 6.311 células de 6 m (~40% da terra),
  2.169 sem mar a 40 m. Marco "Praia Longa" (−60,448) caía em mata a
  8,7 m de altura — a areia de verdade só começava ~80 m adiante.
- Causa: o relevo achatava um anel de ~120 m em volta da ilha para
  h≈0,9–1,7 e o bioma praia era `h<3` longe do centro.
- Correção: faixa de areia estreita no relevo (mistura a partir de
  r=0,79) e bioma praia só `h<1,9` e longe do centro. Floresta costeira
  volta entre a mata e a areia.
- Depois: praia 6.311→**4.028** células, praia longe do mar
  2.169→**544**, floresta+ mata 21.012→**23.383** células. Sólidos
  12.315→13.209 (mais árvore onde era areia vazia).

### 3. Objetos afogados / assentamento
- Antes: 134 sólidos com profundidade >0,1 m — 80 árvores de pântano e
  30 mortas (esperado no pântano), mas 9 arbustos pequenos e 14 troncos
  caídos afogados; plantas de margem em encosta >1.
- Correção: profundidade máxima por tipo (pântano/morta 0,55 m, caído
  0,35, pequeno 0,15, resto seco); planta de margem não nasce em
  encosta >1. Árvore em encosta impossível: 0 antes e depois.
- Depois: pequeno afogado 9→**1**, caído 14→**3** (restam os de
  pântano, intencionais). Props dentro d'água: 0. Arbustos
  comestíveis dentro d'água: 0.

### 4. Margem úmida legível e água menos plástica
- Faixa de lama/areia molhada no vértice do terreno entre o nível da
  água e +1 m (antes só escurecia até +0,7 sem cor de lama): dá para
  distinguir terra seca / margem úmida / raso / fundo, coerente com a
  profundidade que a simulação usa.
- Shader da água: teto do reflexo 0,72→0,58, brilho pontual
  0,35→0,20 e água turva do pântano mais escura e menos refletiva
  (antes lia como lâmina leitosa; visto na captura do pântano).
  Causa raiz: cores do corpo d'água estavam em sRGB num shader que
  converte linear→sRGB na saída; corrigidas para linear.

### 5. Desempenho
- Bloco de terreno/água cujo ponto mais perto já passou do fim da
  névoa não desenha mais (antes desenhava até `view+CS`).
- Medido nas capturas (mesmos pontos): Médio ~383–405 draw calls
  antes, ~379–401 depois, triângulos ~95–148 mil nos dois; Baixo
  365–379 calls / 72–100 mil triângulos; Alto 389–421 calls /
  126–235 mil. Sem geometria nova; instancing preservado.

## Geração procedural e seed
Ordem já era a correta e foi mantida: relevo → rios/lagos (leito e
margem) → pântano/cavernas → passada de margem → sólidos → props →
arbustos → plantas sob demanda. Mesma seed = mesmo mapa, provado por
fingerprint (`test-overhaul.mjs`). **O mapa da mesma seed muda em
relação à 1.8.2** (fingerprint `edb8bb21` → `d320b4dc`): margens, faixa de
praia e distribuição de sólidos são outras. Multiplayer continua
gerando dos dois lados a partir da seed do anfitrião, protocolo
intacto — os dois aparelhos precisam estar na mesma versão, como
sempre. Saves não guardam geometria e não foram tocados.

## Testes
- Suíte inteira verde antes e depois (20 arquivos com o novo).
- Novo `testes/test-overhaul.mjs`: seeds 20261 e 777 — borda suspensa,
  margem abaixo do nível, rio seco, borda de lago, praia interior,
  spawn, assentamento e reprodutibilidade.
- `test-mundo.mjs`: contagem exata de sólidos atualizada
  12.315→13.209 (mudança de mapa declarada, assert continua exato).
- Exploração: todos os marcos alcançáveis a pé (teste existente);
  rotas andando com `move()` real — praia→ninho→lago, ninho→rio→
  pântano, ninho→Garças, ninho→Sul e as três trilhas (serra, leste,
  oeste) sem travar. Linha reta ninho→serra fora da trilha trava no
  cânion do rio, como esperado do relevo.
- Seeds auditadas: 20261, 777, 424242 (diagnóstico completo).

## Inspeção visual
Capturas antes/depois nos mesmos pontos: aérea do Lago Espelho,
margem de rio, cachoeira, margem de lago, praia, floresta, montanha,
pântano, planície, tributário, Garças e vulcão. Observado no antes:
água pálida com borda reta na margem do rio, planície de areia vazia
na praia, margem escura larga sem faixa de lama. No depois: margem
contida com faixa úmida, floresta costeira antes da areia. A primeira
versão do dique criava parede cinza na face externa — vista na
captura, corrigida com a rampa de 0,5/m e recapturada.

## Pendências honestas
- Inclinação: p99 do terreno em terra ~2,0 (serra, vulcão e penhascos
  do nordeste são íngremes de propósito); `move()` barra subida >1,05
  e as trilhas são o caminho — não suavizei a serra para não achatar
  os marcos nem mexer no nível do Lago Alto.
- "Praia Longa" continua sendo marco em mata costeira (a areia fica
  ~60–80 m ao sul); mover o marco é decisão de conteúdo, não fiz.
- Pilar do Arco de Pedra (14,−36) fica dentro do rio (profundidade
  ~1,6 m): lê como pedra no vau e colide; não movi o marco.
- Galope/ataque/morte dos clipes e FPS/toque/multiplayer em dois
  aparelhos: fora deste overhaul, julgamento no aparelho do Gabriel.
- Plantas em encosta >1 (não-pedra): 8 na amostra — resíduo de
  margem/pedra; visualmente desprezível, registrado.
