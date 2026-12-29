# Ilha Bruma 2.0 — Reforma geral

Base 1.11.1 publicada. Backup em `~/workspace/ilha-bruma-backup-pre-2-0/`.
Teto honesto: low-poly estilizado procedural, sem assets pagos/download, sem
GPU, celular 30 fps nos perfis Baixo/Médio/Alto. Não é "cinematográfico
AAA": é o salto real possível dentro desse teto. Protocolo continua **11**,
seed/geografia/save intactos (fingerprint de relevo+sólidos idêntico ao da
1.11.1, provado em `testes/test-2-0-mundo.mjs`).

## 1. Animações
- **Causa do pterodáctilo batendo asas no chão:** os clipes Walk/Run dele
  foram autorados como voo (cruzeiro batida+glide / voo rápido) e a pose
  mandava Walk/Run também pousado. Correção na causa (`js/pose.js`): pousado
  a base é o Idle de asas dobradas e as pernas andam por camada procedural
  (`js/posture.js` createAnimLayer); no ar Walk=cruzeiro/planagem,
  Run=batida rápida. Amplitude de asa medida: chão 0,000, planagem 0,100,
  batida 1,000.
- Pterodáctilo: caminhada/corrida terrestre com pernas alternando e
  frequência casada com a velocidade (pé em apoio sem deslize médio), asas
  recolhidas, preparação de decolagem (agacha dobrado → desdobra e bate),
  voo, planagem de asas abertas paradas, curvas inclinando, pouso com flare
  (asas freando, pernas p/ baixo; flare também amortece a descida em
  `js/motion.js`). Transições por blend com taxa limitada, sem corte.
- Plesiossauro: 4 nadadeiras em pares sincronizados com traseiras defasadas
  1,9 rad das dianteiras (remada, não caminhada), amplitude/frequência por
  velocidade, ondulação sutil do corpo inteiro (sem girar osso de cauda —
  regra 1.8.4), pescoço acompanha virada e mergulho/emergir, ataque com
  pescoço que enrola-dispara-recolhe.
- Espinossauro: peso/balanço contido em terra, cabeça contrapeso, vela
  atrasando, natação com corpo submerso e rolo, transição terra-água por
  blend (wade → swim).
- Outras 6 espécies: personalidade por espécie (bob/cabeça/rolo/respiração/
  inclinação/banco e velocidade de resposta — raptor ágil, apatossauro lento
  e pesado etc.), lift anti-penetração desligado em voo/nado (não flutua
  nem bobeia). Pé conectado (separação zero), sem olhos-bola, FBX intactos.

## 2–3. Ambientes e biomas
- Variantes novas: anciã oca, cogumelos, broto pré-histórico enrolado;
  sub-bosque mais denso onde é mata (19.525 plantas na amostra do teste, 0
  afogadas), vegetação com vento em rajadas que atravessam a mata em onda.
- Vulcão marcante sobre a mesma geografia: basalto/cinza, fendas de lava,
  fumaça/cinza caindo perto, brasas, som grave próprio (ver áudio).
- Praia com arrebentação (espuma que avança/recua) e transição
  floresta-areia; rio com correnteza visual; penhasco/cânion com estratos;
  caverna com estalactites/estalagmites na mesma malha (0 draw call novo).
- Biomas com identidade (`BIOME_MOOD`): névoa/densidade/dossel/rebote
  próprios por bioma, transição suave, legibilidade noturna preservada.
- Água contida nas margens (0 m² fora) e rede conectada — sem regressão
  1.8.5; geografia da seed não mudou.

## 4. Dia/noite — 90 min
Ciclo completo de 90 min reais: dia (nascer→pôr) 60 min, noite 30 min
(`js/sim.js` advanceTime, coeficientes calibrados por integração; medido
3600 s / 1800 s em `testes/test-2-0-ciclo.mjs`). A fase visual W.time não
mudou (céu/IA/save iguais), só a velocidade, com transição suave no
horizonte. Só o anfitrião avança o relógio e W.time viaja no estado: os
dois aparelhos veem o mesmo horário.

## 5. Clima
Rajada de vento com frentes (vegetação/chuva reagem), barriga escura de
nuvem de chuva/tempestade, respingo da chuva no chão, relâmpago com
repique (duas descargas), cinza caindo perto do vulcão.

## 6. Mundo vivo / IA
Manada com coesão real (vaga estável em anel + separação), idle vivo com
prazo (pastar/farejar/coçar/olhar ao redor/passo curto; parado >14 s força
deslocamento), caça em bando, vigilância social sem alerta eterno, voador
pousa p/ descansar, nadador sobe/mergulha em ciclo, peso na fauna
(acelera/freia/curva por massa), IA distante mais barata. Vida ambiente:
bando de pássaros em V, borboletas, caranguejos na areia, vagalumes,
brasas no vulcão (+3 draw calls instanciados). Peixes fogem com arranque,
coesão e mergulho; anel verde continua honesto.

## 7–8. Jogabilidade e interação
Peso por espécie no jogador (aceleração/frenagem/curva por massa via
moveProfile), custo de pulo/ataque por massa, arco de ataque nomeado e
legível, sobrevivência recalibrada p/ dia de 60 min (fome ~90–108/dia,
sede ~122–147/dia: ~2 refeições e 3–4 idas à água por dia). Partículas:
ondulação de nado, pegada temporária, brasa, poeira/respingo/folhas/
impacto mantidos, pooling com teto por perfil.

## 9. Desempenho (antes → depois, mesmos pontos/câmera, Médio)
| ponto | chamadas | triângulos |
|---|---|---|
| floresta | 385 → 393 | 149.460 → 150.666 |
| rio-margem | 397 → 403 | 127.131 → 126.993 |
| cachoeira | 389 → 408 | 114.205 → 145.285 |
| praia | 390 → 398 | 129.166 → 129.960 |
| pântano | 384 → 392 | 140.146 → 144.995 |
| vulcão | 386 → 395 | 116.750 → 117.810 |

Baixo (floresta/vulcão): 368→376 e 361→371 chamadas; triângulos +0,7%/+1,4%.
Alto: 410→420 e 422→431 chamadas; triângulos +1,1%/+0,5%. O salto da
cachoeira no Médio é vegetação nova no ponto (plantas 0 → 388). FPS real
só no aparelho; headless é comparativo e não foi usado como prova.

## 10. Áudio (WebAudio sintetizado, sem samples)
Vulcão: camada grave contida + roncos/estalos, fauna some perto;
respiração por esforço; whoosh de ataque; passos por superfície/peso e
ambientes por bioma mantidos, com variação anti-repetição. Não ouvido
aqui — validado por estrutura/testes; julgamento no aparelho.

## 11. Interface/multiplayer
HUD limpo 1.11.1 preservado, sem regressão. Multiplayer sincroniza como
antes (jogadores/dinos/animações pelo estado, clima e horário do
anfitrião). Protocolo 11 mantido; campos de IA novos são internos do
anfitrião e não viajam na rede. Save antigo abre.

## Testes
Suíte inteira: 29 arquivos (25 antigos + 4 novos da 2.0:
test-2-0-anim/ciclo/mundo/vivo). Três expectativas antigas atualizadas por
mudança intencional declarada (custo de pulo por massa, anciã com 2
variantes, bruma por bioma). Capturas antes/depois nos mesmos pontos em
`capturas/antes-2-0/` e `capturas/depois-2-0/` (mundo, espécies, pôr do
sol, noite, chuva), zero erros de página nas capturas.

## Limites honestos
- Animação dos 3 novos continua procedural sobre rig simples: melhor que
  antes, não igual a clipe autorado à mão; ptero pousado anda com pernas
  curtas (anatomia do modelo).
- Vulcão/ambientes são low-poly procedural: lava/fumaça contidas p/ custo.
- Vida ambiente e áudio não julgados em aparelho real (tamanho/som/FPS/
  toque/multiplayer em dois aparelhos = julgamento do Gabriel).
- Cachoeira no Médio ficou ~27% mais pesada em triângulos naquele ponto.
