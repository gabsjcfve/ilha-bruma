# Ilha Bruma 1.10.0 — voo, nado, câmera, 1ª pessoa e mapa 1,84 km

Rodada de 29/12/2026, publicada como 1.10.0 com aprovação do Gabriel. Base 1.9.0; backup completo em
`~/workspace/ilha-bruma-backup-pre-voo-camera/` (126 MB).

## Declarações
- **Protocolo 10 → 11**: altitude, velocidade vertical, estado de voo,
  respiração e entrada vertical sincronizam no multiplayer. Os dois aparelhos
  precisam atualizar juntos; versão antiga não entra na sala nova.
- **Seed continua 20261, mas a geografia muda** (mapa maior): lugares antigos
  seguem, a borda da ilha é nova. Save antigo abre: estado vertical é
  completado, terrestre em água funda do mapa novo é resgatado p/ a margem,
  arbustos são completados até o total novo.
- Cache do service worker: `bruma-1.10.0`. Sem dependências novas; Three 0.160.
- 9 espécies preservadas, sem olhos-bola, animações intactas.

## Controles do jogador
- **Pterodáctilo**: segure **Subir** p/ decolar e ganhar altura, **Descer**
  p/ baixar e pousar (botões contextuais, só p/ quem voa/nada). Pular pousado
  também decola. Teclado: Espaço (segurar = subir), X = descer. Cruzeiro
  1,45×, impulso com Correr 2,15×, curva inclinando, teto 235 m absolutos /
  150 m acima da superfície. Subir gasta fôlego, planar gasta pouco, descer
  quase nada; sem fôlego não sobe. Colisão com encosta, copa e rocha desliza
  sem atravessar nem prender. HUD mostra altitude ou "Pousado".
- **Plesiossauro**: **Descer** mergulha com profundidade controlável,
  **Subir** volta; flutuação neutra (não afunda sozinho), não atravessa fundo
  nem superfície. Respiração leve **sem dano**: sem fôlego ele sobe sozinho.
  Câmera submersa com fog azul-esverdeado legível. Peixe fundo exige
  mergulhar (alcance vertical do ataque). Pular = salto fora da água.
  HUD mostra profundidade e respiração.
- **Câmera 360°**: arrastar gira ao redor (sem confundir com o joystick),
  pinch/roda/slider em Ajustes p/ distância (0,42×–2,6×/3,0×), altura/ângulo
  pelo arrasto vertical, preferência persiste, colisão com terreno/copa,
  botão **Centro** (ou G, ou duplo clique) recentraliza atrás do personagem.
- **1ª pessoa**: botão **1ª pessoa** (ou V, ou em Ajustes), persiste; funciona
  andando, voando e nadando; ataque coerente com a mira. O corpo inteiro do
  próprio dinossauro some (modelo é um mesh único; não há focinho/asas
  separados) — o companheiro continua vendo o corpo normalmente.

## Mapa: 1,6 km → 1,84 km (HALF 800 → 920)
Expansão moderada de propósito (não 2 km+): conter custo de geração e não
inflar mar vazio. 8 lugares novos nomeados e visitáveis (23 marcos):
Planalto das Samambaias (samambaias gigantes, Lago do Planalto), Cânion
Vermelho (terraços, Lago do Cânion), Cratera do Véu (lago de cratera),
Cachoeira do Véu, Gruta do Véu (caverna nova), Praia dos Ossos (ossadas),
Recife Azul (anel raso + lagoa funda + canal ao mar) e Ilhotas Gêmeas
(ninhos). 3 lagos e 3 rios novos; rede de água conectada (99,2% das células
navegáveis na rede principal, seeds 20261/777/424242). Trilhas, clareiras,
missões/marcos/spawns atualizados; fauna 25 → 31 (4 pterodáctilos e
3 plesiossauros selvagens); cardumes 16 → 20. IA: ptero selvagem voa entre
8 habitats e pousa p/ comer/beber/descansar; plesio mergulha p/ caçar,
superfície p/ beber, fundo p/ fugir.

## Testes e QA
- Suíte: 24 arquivos `testes/test*.mjs`. Rodada completa: 23 verdes e
  `test-peixes` vermelho (peixe a 0,11 m na margem nova) — corrigido
  apertando a órbita dos cardumes e rerodado verde, junto de
  `test-voo-nado-camera` e `test-rede-agua`. Novo
  `testes/test-voo-nado-camera.mjs`: 14 verificações (mapa, rede, voo,
  colisão, fôlego, IA, nado, pesca mergulhando, ataque por altura, câmera
  360/zoom/1ª pessoa, protocolo 11, save antigo).
- QA headless jogando (`testes/qa-voo-nado.mjs qa-1100`, Chromium +
  SwiftShader): **QA OK**, zero erros de página. Voou até 21 m, raspou a
  serra a 86 m sem atravessar, girou câmera/zoom, 1ª pessoa voando, pousou,
  abriu o mapa com os marcos novos, mergulhou 3,5 m, pescou mergulhando
  (fishN 0 → 1), 1ª pessoa nadando e andando. O QA pegou um bug real
  (painel do HUD quebrado por `const` consumido) — corrigido.
- Capturas em `capturas/qa-1100/`: voo-alto, voo-montanha, camera-360-zoom,
  primeira-pessoa-voo, lugar-novo-canion, mapa-1840, submerso,
  pesca-mergulho, primeira-pessoa-nado, primeira-pessoa-andar (+ info-qa.json).

## Custo antes/depois
Mesmo ponto de vista, `testes/qa-perfis.mjs`, SwiftShader (FPS só comparativo,
não representa aparelho real):

| perfil | chamadas antes → depois | triângulos antes → depois | fps headless antes → depois |
|---|---|---|---|
| Baixo | 370 → 554 | 90.930 → 79.996 | 2,35 → 2,44 |
| Médio | 394 → 751 | 128.988 → 120.340 | 0,87 → 0,90 |
| Alto | 802 → 786 | 249.651 → 210.391 | 0,46 → 0,58 |

Triângulos caíram; chamadas de desenho subiram no Baixo/Médio (mais fauna,
cardumes e marcos no raio de culling). Geração do mundo: 2,8 s → 4,6 s
(Node). Sólidos 13.080 → 17.459; props 50 → 83; arbustos 240 → 300;
marcos 15 → 23; lagos 5 → 8; rios 6 → 9.

## Limites honestos
- 1ª pessoa esconde o corpo inteiro (sem focinho/asas/nadadeiras à vista).
- Respiração de mergulho não pune com dano; só força a subida.
- Mapa é 1,84 km, não 2 km+; geração ~1,6× mais lenta na abertura.
- Não testado em aparelho real (FPS/toque/som/multiplayer PeerJS real):
  julgamento no celular continua pendente, como nas rodadas anteriores.
- Snapshot continua abaixo do teto testado (14 KB); protocolo mudou (11).
