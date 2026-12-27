# Relatório de testes — Ilha Bruma 1.3.0 (branch melhorias)

Data: 27/12/2026. Ambiente: Node v24.22.1; Chromium headless (SwiftShader, sem GPU).
Branch `melhorias` = 1.2.0 (main) + Fases 1–6. Sem merge: aguardando Gabriel.

## Automatizados — todos passando (da raiz)
| Suíte | Comando | Resultado |
|---|---|---|
| Regras/protocolo/modelos | `node testes/test.mjs` | 16/16 ✅ |
| Mundo/seed/biomas/água/clima/sync | `node testes/test-world.mjs` | 21/21 ✅ (snapshot < 9.000 bytes) |
| Sobrevivência | `node testes/test-survival.mjs` | ✅ |
| Ecossistema/IA | `node testes/test-ai.mjs` | ✅ |
| Áudio | `node testes/test-audio.mjs` | 40 verificações ✅ |
| Câmera (Fase 1) | `node testes/test-camera.mjs` | 19 verificações ✅ |
| Visual (Fase 2) | `node testes/test-visual.mjs` | 8 verificações ✅ |
| Animações (Fase 3) | `node testes/test-anim.mjs` | 8 verificações ✅ |
| Interface (Fase 4) | `node testes/test-ui.mjs` | 8 verificações ✅ |
| Diversão (Fase 6) | `node testes/test-fun.mjs` | 8 verificações ✅ |

A Fase 6 cobre: geração de objetivo por sede/fome/dieta, exploração distante,
recompensa + conquista + encadeamento, beber/crescer/companheiro/noite,
evolução Filhote→Jovem→Adulto→Ancião celebrada, evento que começa/age/termina
limpo (migração move herbívoro, frutas regeneram arbusto, lago revigora),
save antigo sem campos novos, bot sem objetivo e renascer preservando conquistas.

## Visual headless (todas as fases)
Servidor local + Chromium headless, modo solo; capturas antes/depois por fase em
`~/workspace/ilha-bruma-qa/fase1..fase6/`. Fase 6: objetivo e evento no HUD,
banner de evento, celebração com partículas douradas, conquista registrada —
mobile 390×700 e desktop 960×540, **zero erros de console**.
Ressalva: QA local usa Three.js vendorizado (CDN jsDelivr responde 403 neste
ambiente); o jogo publicado continua em 0.160 via CDN, sem API nova do Three.

## O que NÃO foi testado (honesto)
- **Aparelho real:** toque (pinça/joystick/botões), FPS em celular intermediário,
  cor da tela, iPhone/Android reais, PWA instalada e service worker em aparelho.
- **Som ouvido:** síntese verificada por grafo/lógica; timbre, música, fanfarra
  e volumes só ouvindo no celular, de preferência de fone.
- **Multiplayer em 2 celulares reais:** protocolo coberto por testes (objetivos e
  eventos viajam no estado oficial do anfitrião); PeerJS real depende de rede.
- **Diversão/ritmo:** objetivos a cada poucos minutos e eventos a cada ~4–7 min
  são calibragem inicial; sensação só jogando.

## Publicação
- Branch `melhorias` pronta; `main` (Pages ao vivo, 1.2.0) intacta.
- Merge para a main = deploy da 1.3.0: **aguardando autorização do Gabriel**.
- Cache do PWA `bruma-1.3.0` incluindo `js/quests.js` no núcleo offline.
- Netlify (opcional): arrastar a pasta em app.netlify.com/drop; atualizar os
  dois aparelhos para a mesma versão.
