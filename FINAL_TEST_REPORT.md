# Relatório de testes — Ilha Bruma 1.4.0 (branch melhorias-2)

Data: 27/12/2026. Ambiente: Node v24.22.1; Chromium headless (SwiftShader,
sem GPU). Branch `melhorias-2` = 1.3.0 + Itens 1–7 (um commit por item) +
fechamento. Sem merge: aguardando Gabriel.

## Automatizados — todos passando (da raiz)
| Suíte | Comando | Resultado |
|---|---|---|
| Regras/protocolo/modelos | `node testes/test.mjs` | 16/16 ✅ |
| Mundo/seed/biomas/água/clima/sync | `node testes/test-world.mjs` | 21/21 ✅ (snapshot 5.147 bytes) |
| Sobrevivência | `node testes/test-survival.mjs` | ✅ |
| Ecossistema/IA | `node testes/test-ai.mjs` | ✅ |
| Áudio | `node testes/test-audio.mjs` | 73 verificações ✅ |
| Câmera | `node testes/test-camera.mjs` | 19 verificações ✅ |
| Visual | `node testes/test-visual.mjs` | 8 verificações ✅ |
| Dinossauros (Item 1) | `node testes/test-dino.mjs` | 5 verificações ✅ |
| Vegetação (Item 2) | `node testes/test-flora.mjs` | 6 verificações ✅ |
| Mundo modelado (Item 3) | `node testes/test-mundo.mjs` | 6 verificações ✅ |
| Animações (Item 4) | `node testes/test-anim.mjs` | 12 verificações ✅ |
| Interface (Item 5) | `node testes/test-ui.mjs` | 24 verificações ✅ |
| Diversão (Item 7) | `node testes/test-fun.mjs` | 13 verificações ✅ |

O Item 7 cobre: cadeia de 7 missões em sequência (urgente não avança a
cadeia, capítulo completo recompensa e registra conquista); chegada do
T-Rex longe dos jogadores com rugido sincronizado e aproximação real na
simulação (sem spawn injusto, renascimento longe); ninho do mundo com
ovos, predadores aproximando, defesa pausando o ataque, predador ferido
fugindo, segunda onda, recompensa e falha sem punição; eventos sem
repetir, lua cheia/alfa com efeito e recompensa; celebração ao crescer
uma única vez por estágio; save antigo sem os campos novos; bot fora das
missões; snapshot do anfitrião enxuto (IA interna não viaja, < 9.000
bytes, medido 5.147 no teste do mundo).

## Visual headless (fechamento)
Servidor local + Chromium headless, modo solo; capturas em
`~/workspace/ilha-bruma-qa/melhorias2/`: `depois-retrato.png` e
`depois-paisagem.png` (390×844 e 844×390, comparáveis aos `antes-*.png`),
`depois-menu-retrato.png`/`depois-menu-paisagem.png`, e do Item 7
`depois-item7-trex-retrato.png` (banner do rugido + linha vermelha com
direção/distância), `depois-item7-cresceu-retrato.png` (banner "Você virou
Jovem!") e `depois-item7-ninho-paisagem.png` (banner + ovos 3/3 com
direção/distância/tempo). HUD mostra "Missão 1/7" nos dois sentidos.
**Zero erros de console** nas quatro telas.
Ressalva: QA local usa Three.js vendorizado (CDN jsDelivr responde 403
neste ambiente) e SwiftShader — o dinossauro pálido nas capturas é
artefato desse ambiente, já presente no QA do Item 6; o jogo publicado
continua em Three 0.160 via CDN, sem API nova do Three.

## O que NÃO foi testado (honesto)
- **Aparelho real:** toque (pinça/joystick/botões), FPS em celular
  intermediário (meta 30fps+ nos modos Baixo/Médio/Alto), cor da tela,
  Android/iPhone reais, PWA instalada e service worker em aparelho.
- **Som ouvido:** síntese verificada por grafo/lógica; rugido distante,
  fanfarra de crescimento, pulso de aviso e volumes só ouvindo no celular,
  de preferência de fone.
- **Multiplayer em 2 celulares reais:** protocolo e estado cobertos por
  testes (missões, eventos, T-Rex e ninho viajam no snapshot do
  anfitrião); PeerJS real depende de rede.
- **Diversão/ritmo:** evento a cada ~4–7 min (T-Rex/ninho com pausa maior
  depois), cadeia de 7 missões por capítulo e durações (T-Rex 150 s,
  ninho 120 s) são calibragem inicial; sensação só jogando.

## Publicação
- Branch `melhorias-2` pronta (7 commits de item + fechamento); `main`
  (Pages ao vivo) intacta.
- Merge para a main = deploy da 1.4.0: **aguardando autorização do
  Gabriel**. Depois do merge, os dois aparelhos precisam fechar e abrir o
  jogo para pegar o cache `bruma-1.4.0` (mesma versão nos dois).
