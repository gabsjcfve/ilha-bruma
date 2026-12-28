# Relatório de testes — Ilha Bruma 1.5.0 (branch visual-cinema)

Data: 28/12/2026. Ambiente: Node; Chromium headless (SwiftShader,
sem GPU). Branch `visual-cinema` = 1.4.0 + Cinema Itens 1–12 (um
commit por item) + fechamento. Sem merge: aguardando Gabriel.

## Automatizados — todos passando (da raiz)
| Suíte | Comando | Resultado |
|---|---|---|
| Regras/protocolo/modelos | `node testes/test.mjs` | 16/16 ✅ |
| Mundo/seed/biomas/água/clima/sync | `node testes/test-world.mjs` | 21/21 ✅ |
| Sobrevivência | `node testes/test-survival.mjs` | ✅ |
| Ecossistema/IA | `node testes/test-ai.mjs` | ✅ |
| Áudio | `node testes/test-audio.mjs` | 73 verificações ✅ |
| Câmera | `node testes/test-camera.mjs` | 19 verificações ✅ |
| Visual | `node testes/test-visual.mjs` | 8 verificações ✅ |
| Dinossauros | `node testes/test-dino.mjs` | 5 verificações ✅ |
| Vegetação | `node testes/test-flora.mjs` | 6 verificações ✅ |
| Mundo modelado | `node testes/test-mundo.mjs` | 6 verificações ✅ |
| Animações | `node testes/test-anim.mjs` | 12 verificações ✅ |
| Interface | `node testes/test-ui.mjs` | 24 verificações ✅ |
| Diversão | `node testes/test-fun.mjs` | 13 verificações ✅ |
| Cinema 1–12 | `node testes/test-cinema.mjs` | 12 verificações ✅ |

O Cinema cobre a lógica pura de cada item (js/palette.js): pesos do
chão, pegadas/normais, rugosidade, AO, céu/envMap, sombras, reflexo/
fresnel, SSS, partículas, feixes volumétricos (forte no dourado,
some nublado/chuva/noite, Baixo desligado, alfa com teto), movimento
(some parado, teto por qualidade, blur só no Alto, FOV 58→63) e cor
(exposição/saturação/vinheta por horário, noite legível, Baixo sem
filtro).

## Visual headless (fechamento)
Servidor local + Chromium headless, modo solo; capturas em
`~/workspace/ilha-bruma-qa/cinema/`: `depois-retrato.png`,
`depois-paisagem.png` e `depois-desktop.png` (390×844, 844×390 e
1280×720, mesma cena dos `antes-*.png`: margem do Lago Espelho,
manhã, chão úmido), mais `item10-feixes-paisagem.png` (mata na hora
de ouro), `item11-correndo-retrato/paisagem.png` (correndo de
verdade, motion/FOV/vinheta medidos), `item12-ouro/noite/meiodia-
paisagem.png` (grade por horário). **Zero erros de console** em
todas. QA local usa Three.js vendorizado (CDN jsDelivr responde 403
neste ambiente) e SwiftShader — o dinossauro pálido e o brilho
amarelado no centro de algumas capturas são artefatos desse ambiente,
já presentes nos `antes-*.png`; o jogo publicado continua em Three
0.160 via CDN, sem API nova do Three.

## Custo medido (mesma cena, Alto/desktop, headless)
Antes do pacote: 1.179 draw calls, 230.029 triângulos. Depois dos
12 itens (captura final): 1.213 draw calls, 229.619 triângulos —
triângulos praticamente iguais; draw calls sobem um pouco pelos
feixes do item 10 e instâncias dos itens 2/4/7 (varia ±150 entre
capturas pelo carregamento de patches). Médio/paisagem final: 701
calls, 134.114 triângulos; Médio/retrato: 975 calls, 130.221. Nenhum passe de pós-processamento foi adicionado:
AO, reflexo, SSS, volumétrica, movimento e cor são aproximações
baratas documentadas item a item no LEIAME.md. FPS real só em
aparelho (headless é software, ~poucos fps).

## O que NÃO foi testado (honesto)
- **Aparelho real:** toque, FPS em celular intermediário (meta
  30fps+ Baixo/Médio/Alto), cor da tela, Android/iPhone, PWA/service
  worker (cache novo `bruma-1.5.0`), custo do filtro CSS de cor
  (Médio/Alto) e do backdrop-filter de borda (só Alto correndo).
- **Multiplayer em 2 celulares reais:** nada do pacote toca estado,
  protocolo ou saves (só desenho local por qualidade); PeerJS real
  depende de rede, como antes.
- **Sensação:** feixes, alongamento de partículas e grade são
  calibragem inicial a partir de capturas headless; julgamento final
  é do Gabriel jogando (principalmente FPS/toque/som/multiplayer).

## Publicação
- Branch `visual-cinema` pronta (12 commits de item + fechamento);
  `main` (Pages ao vivo) intacta.
- Merge para a main = deploy da 1.5.0: **aguardando autorização do
  Gabriel**. Depois do merge, os dois aparelhos precisam fechar e
  abrir o jogo para pegar o cache `bruma-1.5.0` (mesma versão nos
  dois).
