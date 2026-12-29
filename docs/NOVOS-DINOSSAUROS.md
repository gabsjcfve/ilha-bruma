# Novos dinossauros — integração (não publicado, aguardando OK)

Modelos fornecidos pelo Gabriel em 29/12/2026
(`NOVOS-DINOSSAUROS-ILHA-BRUMA__1.zip`): Espinossauro, Pterodáctilo e
Plesiossauro, low-poly facetados, **sem esqueleto e sem animação** no zip,
com olhos modelados (íris + pupila).

## O que foi feito

- **Olhos removidos**: faces dos materiais `LightIris`/`Black` apagadas e os
  slots de material retirados do FBX. Em 29/12/2026, a pedido do Gabriel,
  saíram também as sobrancelhas `DarkSkin` (ilhas de 17 vértices/lado) e os
  vértices soltos das esferas, e o olho por código (`addEyes` em
  `js/models.js`) foi removido para **todas as 9 espécies**: nenhuma tem
  bola preta na cabeça, a superfície fica lisa como no modelo. As 6
  originais não tinham olho modelado (malha única; `Black` é garra), então
  os FBX originais não foram editados. Script reproduzível:
  `tools/ajustes-novos-dinos.py`; capturas em `capturas/ajustes-novos/`.
- **Rig criado no Blender** a partir dos grupos de vértices do `.blend`
  (pesos suavizados nas juntas), com a mesma nomenclatura de ossos do pacote
  atual (Body/Hips/Torso/Shoulders/Neck/Head/Head_end/Jaw/Tail1–5, pernas
  Back/Front Up/Low/Foot), mais asas (Wing*) no pterodáctilo e vela (Sail)
  no espinossauro. Nadadeiras do plesiossauro usam os ossos de perna, então
  o IK de marcha e a postura funcionam nele.
- **6 clipes por espécie** criados por código no Blender: Idle, Walk, Run,
  Attack (mordida com mandíbula), Death, Jump.
  - Espinossauro: marcha bípede pesada (roll de quadril contra ombros),
    braços em contrapeso, vela com atraso, mandíbula que estala no ataque.
  - Pterodáctilo: Walk = voo de cruzeiro com batida + glide de asas em
    diedro, Run = batida profunda, Idle pousado de asas dobradas, Jump =
    decolagem desdobrando, Attack = mergulho com asas varridas e flare.
  - Plesiossauro: remada com as quatro nadadeiras defasadas e torção
    (feathering), corpo ondulando, pescoço em S vivo, ataque com enrolar
    e disparar o pescoço, Jump = salto fora da água.
  - Sem balanço lateral de cauda por código (regra da 1.8.4); pé conectado
    pelo IK de marcha existente.
- **Jogável completo**: menu com prévia 3D e cartões (9 espécies), dieta
  carnívora, stats, filhote→adulto, tutorial/missões, legado agora com
  9 espécies ("Lenda da Ilha"), ovo para as espécies novas, companheiro
  bot, voz sintetizada própria por espécie, HUD/mapa.
- **Ambientes/fauna selvagem**: +1 espinossauro (rio/pântano), +2
  pterodáctilos (praia/penhasco e rio/praia), +2 plesiossauros (água funda
  de rio/lago). Total de animais 20 → 25.
- **Movimento por meio**: pterodáctilo voa sobre água funda e sólidos;
  plesiossauro nada em água funda (rápido na água, lento em terra) e a IA
  dele evita sair da água; terrestres continuam barrados pela água funda.
- **Protocolo 10** (era 9): espécies novas e ovos novos no multiplayer —
  os dois aparelhos precisam da mesma versão. Save antigo abre (espécies
  antigas mantêm os índices 0–5).

## Bugs encontrados e corrigidos no caminho

- Menu com 9 cartões cortava a barra de Vida em paisagem: cartões e
  descrição compactados.
- Walk do espinossauro curto demais para a velocidade da IA (pé deslizaria):
  clipe alongado para 2 s.
- Voz do pterodáctilo acima do teto de brilho anti-estridência: ajustada.
- Material dos olhos continuava no FBX mesmo sem faces: slots removidos.

## Licença

O zip não trazia arquivo de licença de terceiros; o README diz que os
modelos foram criados no Blender no estilo do pacote Quaternius (CC0).
Registrado em `ASSET_LICENSES.md` como fornecido pelo Gabriel. **Confirmar
a origem/autoria antes de publicar**, se não forem criação própria.

## Limites honestos

- Animações são procedurais a partir de modelo estático: qualidade abaixo
  dos clipes originais Quaternius, principalmente juntas suavizadas por peso.
- Pterodáctilo pousa de asas dobradas no Idle, mas a transição voo→pouso
  é o crossfade de clipes (sem animação dedicada de aterrissagem); o
  plesiossauro em terra se arrasta devagar em vez de ficar preso.
- Julgamento no aparelho (FPS/toque/multiplayer) pendente.

## Ajustes pedidos pelo Gabriel (29/12, antes de publicar)

- **Sem bola preta em nenhuma das 9 espécies**: a bola era o olho por
  código (`addEyes`), removido de `js/models.js`; nos 3 novos também
  saíram sobrancelhas modeladas e vértices soltos dos olhos antigos.
  Cabeça lisa, FBX originais intactos.
- **Animações refeitas** dos 3 novos com personalidade (espino pesado/vela,
  ptero batida+glide+pouso de asas dobradas, plesio remada com feathering
  e pescoço em S), sem sway de cauda por código, pé conectado (0,0000).
  Passada do espino corrigida em `js/pose.js` (STRIDE 0,27/0,57).
- **Plesiossauro só nadando + rede de água conectada**: fozes abertas,
  Rio das Garças e Córrego do Vulcão novos, queda em degraus; rede
  principal = 98,9–99,1% da água navegável nas 3 seeds (mar+5 lagos+
  6 rios). **Mapa da seed muda** (fingerprint 20261 d320b4dc→1ef88fc5).
  Rotas nadando provadas em `testes/test-rede-agua.mjs`.
- **Peixes**: 16 cardumes (~135 peixes, `js/fish.js`), plesio/espino
  pescam atacando (fome +12–15), selvagem faminto pesca, respawn
  50–80 s, determinístico por seed+tempo, protocolo 10 intacto,
  save antigo abre. Custo: 1 draw call, teto 48/96/todos por perfil.
- Checkup: suíte inteira verde (23 arquivos de teste).
