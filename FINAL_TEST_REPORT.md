# Relatório de testes — Ilha Bruma 1.2 (final-release)

Data: 27/12/2026. Ambiente: Node v24.22.1; Chromium headless (SwiftShader, sem GPU).

## Automatizados — todos passando
| Suíte | Comando (da raiz) | Resultado |
|---|---|---|
| Regras/protocolo/modelos | `node testes/test.mjs` | 16/16 ✅ |
| Mundo/seed/biomas/água/clima/sync | `node testes/test-world.mjs` | 21/21 ✅ |
| Sobrevivência | `node testes/test-survival.mjs` | ✅ |
| Ecossistema/IA | `node testes/test-ai.mjs` | ✅ |
| Áudio (novo) | `node testes/test-audio.mjs` | 23 verificações ✅ |

O teste de áudio cobre: 6 perfis vocais distintos, superfícies de passo,
mistura ambiente por bioma/horário/clima/caverna, e o grafo WebAudio com
contexto falso (buses, compressor, convolver de caverna, PannerNode posicional,
eventos de passo/mordida/chamada/morte/trovão gerando nós sem erro).

## Visual headless
Servidor local + Chromium headless (SwiftShader), modo solo iniciado por clique:
- Desktop 960×540 e mobile 390×844: mundo, raptor filhote, HUD, joystick e
  botões renderizam; "Descoberto: Clareira do Ninho"; companheiro bot presente.
- Console: nenhum erro de JavaScript do jogo (só avisos do FBXLoader sobre
  pesos de skinning > 4, já conhecidos, e erros de dbus do ambiente headless).
- Ressalva: o QA local usou Three.js 0.187 vendorizado porque o CDN jsDelivr
  respondeu 403 neste ambiente; o jogo publicado continua em 0.160 via CDN.
  O código alterado não usa API nova do Three.

## O que NÃO foi testado (honesto)
- **Som ouvido de verdade:** não. A síntese foi verificada por grafo/teste e
  lógica; timbre, volume e equilíbrio só dá para julgar ouvindo no celular.
- **Multiplayer em 2 celulares reais:** não. Protocolo coberto por testes
  (Host/Guest, fila com ack, anti-teletransporte); PeerJS real depende de rede.
- **FPS em celular intermediário:** não medido (sem GPU aqui). Mitigações já
  existentes: qualidade Baixo/Médio/Alto, resolução adaptativa, instancing,
  animais só perto, IA simplificada longe, teto de 8 vozes simultâneas.
- **iPhone/Android reais, PWA instalada, service worker em aparelho:** não.
  SW atualizado para `bruma-1.2.0` incluindo `js/audio.js` no núcleo offline.

## Publicação
- Branch `final-release` com o código 1.2; `main` (Pages ao vivo) intacta.
- Merge para a main = deploy: **aguardando autorização do Gabriel**.
- Netlify (opcional): arrastar a pasta em app.netlify.com/drop; atualizar os
  dois aparelhos para a mesma versão.
