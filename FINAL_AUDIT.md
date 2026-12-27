# Ilha Bruma — Auditoria técnica final (baseline 1.1)

Auditoria de leitura integral do código em `ILHA-BRUMA-1.1/` (27/12/2026), sem alteração de código do jogo. Binários (FBX/PNG/JPG) foram inventariados por tamanho; os nomes de clipes dos FBX foram extraídos dos `AnimStack` embutidos.

> **Nota de baseline:** esta auditoria descreve os arquivos como lidos no início do trabalho (versão 1.1, `sw.js` = `bruma-1.1.0`, áudio em `sfx.js` + `atmosphere.js` + `roar()` em `game.js`). Durante a auditoria, arquivos começaram a mudar em paralelo (`js/audio.js` surgiu, `sfx.js` virou re-export, `sw.js` passou a `bruma-1.2.0`, `ui.js` ganhou volumes separados). Essas mudanças **não** foram re-auditadas aqui; onde o texto diz "áudio espalhado em 3 lugares / volume único", refere-se à baseline 1.1 — que é exatamente a lacuna que a finalização precisa fechar.

## 1. Veredito em uma página

O Ilha Bruma 1.1 **não é um protótipo oco**: é um jogo completo e jogável de sobrevivência com dinossauros, sem build, com mundo procedural determinístico de 1,2 km, 11 biomas, 2 cavernas, ciclo dia/noite, 7 climas sincronizados, sobrevivência (fome/sede/vida/energia/fôlego/crescimento/temperatura/ferimentos), ecossistema com IA por estados rodando só no anfitrião, multiplayer para 2 jogadores com anfitrião autoritativo via PeerJS, modo solo com bot companheiro, mapa com névoa de exploração, bússola, faro, PWA instalável com service worker e 4 suítes de teste Node que passam (com uma inconsistência de diretório de execução, §11).

O que falta para "finalizar" **não é refazer sistemas** — é: (1) consolidar e enriquecer o áudio (hoje sintetizado, genérico e espalhado em 3 arquivos, sem voz por espécie, sem bioma sonoro de verdade, volume único); (2) dar vida adicional ao mundo (fauna pequena, eventos, sons/reações); (3) aprofundar clima e IA onde eles ainda não se tocam (chuva não afeta IA, vento não afeta cheiro etc.); (4) polir câmera/UI (sem nameplates, sem tutorial/objetivo, HUD textual); e (5) validar em aparelho real (o próprio `LEIAME.md` admite: Android/iPhone/GPU real/FPS/PeerJS real/service worker **não testados**, sons **não ouvidos**).

Riscos concretos encontrados estão na §10. Nenhum é bloqueante para jogar; os mais importantes são operacionais (dependência de CDN + PeerJS Cloud sem TURN garantido, atualização de PWA manual, snapshot integral a 12,5 Hz) e de manutenção (`LEIAME.md` contraditório, testes com cwd inconsistente, sem `package.json`/CI).

## 2. Estrutura atual

Total: ~8,55 MB, dos quais ~6,54 MB são os 6 FBX e ~1,83 MB são capturas em `docs/`. Código JS: 17 módulos em `js/`, ~1.217 linhas (muito densas — vários arquivos são minificados à mão, uma função por linha longa).

```
ILHA-BRUMA-1.1/
├── index.html              menu + HUD + importmap (Three 0.160) + PeerJS 1.5.4 (CDN jsDelivr)
├── LEIAME.md               histórico V4→1.1 (desordenado, ver §10.14)
├── diagnostico-modelos.html  inspetor de FBX/clipes/ossos (ferramenta, não é do jogo)
├── manifest.webmanifest    PWA (standalone, ícones 192/512)
├── sw.js                   service worker (cache bruma-1.1.0)
├── netlify.toml / vercel.json  publish na raiz + no-cache no sw.js (+ cache 7d em /models/ no Netlify)
├── css/ui.css              tema do HUD/menu/ajustes (sobre o <style> embutido no index.html)
├── js/                     17 módulos ES (detalhe na §3)
├── models/                 6 FBX Quaternius CC0 (~1,05–1,14 MB cada) + License.txt
├── icons/                  icon-192.png (5,7 KB), icon-512.png (19,2 KB)
├── testes/                 test.mjs, test-world.mjs, test-survival.mjs, test-ai.mjs,
│                           browser-test.py (Playwright), fake-peer.js (BroadcastChannel)
└── docs/                   4 capturas (folha-modelos.png, folha-mundo.jpg,
                            captura-paisagem.png, captura-solo.png)
```

Sem build, sem `package.json`, sem lockfile: Three.js e PeerJS vêm de CDN com versão pinada na URL (`three@0.160.0`, `peerjs@1.5.4`), sem SRI e sem fallback local. Abrir por `file://` não funciona (módulos ES + FBX); precisa de servidor (Netlify/Vercel/GitHub Pages/`http.server`).

### Decisão de organização: preservar `js/`, `css/`, `models/`, `icons/`, `testes/`, `docs/`

**Recomendação: não mover nem renomear nada.** Justificativa concreta — os caminhos estão costurados em pelo menos 8 lugares:

1. `index.html` referencia `css/ui.css`, `js/game.js`, `manifest.webmanifest`, `icons/icon-192.png`.
2. Todos os imports entre módulos são relativos (`./world.js`, `./net.js`…); mover um arquivo quebra a cadeia inteira.
3. `js/models.js` carrega `` `models/${SPECIES[k]}.fbx` `` — nome do arquivo = nome em `SPECIES` (`js/pose.js`). Renomear FBX ou pasta quebra o carregamento dos 6 modelos.
4. `sw.js` tem a lista `CORE` hardcoded (`css/ui.css`, `icons/icon-192.png`, `js/<nome>.js` para 17 módulos). Mover = precache quebra = `cache.addAll` rejeita = service worker não instala.
5. `manifest.webmanifest` aponta `icons/icon-192.png` e `icons/icon-512.png` (instalabilidade PWA depende disso).
6. `testes/*.mjs` importam `../js/*.js` e leem `models/*.fbx`; `testes/browser-test.py` serve a raiz e injeta `testes/fake-peer.js`.
7. `diagnostico-modelos.html` importa `./js/models.js`, `./js/pose.js`, `./js/rules.js`.
8. `netlify.toml`/`vercel.json` publicam a raiz (`.`); o deploy atual (arrastar pasta / GitHub Pages) assume essa árvore.

Módulos novos da finalização devem nascer **dentro de `js/`** (e ser adicionados à lista `CORE` do `sw.js`, com bump da versão do cache), testes novos em `testes/`, e documentação em `docs/` ou na raiz. Qualquer reorganização cosmética custaria uma varredura em todos os itens acima com risco de quebrar PWA/deploy por ganho zero para o jogador.

## 3. Sistemas existentes, por arquivo

Arquitetura em duas camadas bem separadas: **núcleo sem DOM** (testável no Node: `world`, `rules`, `survival`, `weather`, `ai`, `sim`, `net`, `pose`, `bots`) e **apresentação** (Three.js/DOM: `game`, `scenery`, `flora`, `atmosphere`, `models`, `map`, `life`, `ui`, `sfx`). Essa separação é o maior ativo do projeto — é o que permite os testes atuais e deve ser preservada.

| Arquivo | Linhas | Sistema |
|---|---:|---|
| `js/game.js` | 157 | Orquestrador: cena/renderer, menu, rede (PeerJS), controles (joystick/toque/teclado), câmera, HUD, laço principal, solo/bot, faro, salvar/retomar sala, qualidade adaptativa de resolução, registro do SW, `roar()` (áudio, §6) |
| `js/world.js` | 194 | Mundo determinístico por seed: relevo (serra ~130 m, pedreiras em degraus, planície, pântano, praias, penhascos NE), 4 rios, 3 lagos, cachoeira, 2 cavernas, trilhas, clareiras, 11 biomas, 10 marcos, 6.437 sólidos com colisão, 240 arbustos comestíveis, plantas decorativas por bloco, `move/passable/drink/spot/fingerprint` |
| `js/scenery.js` | 175 | Render do mundo: terreno em chunks 80 m com 3 LODs + saias anti-fresta, água com shader próprio (profundidade, turbidez, espuma, correnteza/cachoeira, oceano), vegetação instanciada perto/longe, arbustos de comida, cavernas (túnel procedural), vento no vértice, sombra recortada por folha, `QUALITY` baixo/médio/alto |
| `js/flora.js` | 87 | Geometrias procedurais: 13 tipos sólidos (árvores/rochas) × 2 LODs, 11 plantas rasteiras + arbusto com frutos; atlas de textura 512² desenhado em canvas (casca/folha/fronde/capim). Nenhum arquivo externo |
| `js/atmosphere.js` | 110 | Céu com shader (sol, lua, estrelas, nuvens procedurais), luz hemisférica + sol/lua com sombra que segue o jogador, névoa por bioma/hora/caverna, chuva em riscos, folhas caindo, vaga-lumes, bruma baixa, spray da cachoeira, feixes de luz — **e som ambiente** (vento, chuva, trovão, bichos), §6 |
| `js/ai.js` | 97 | Ecossistema (só anfitrião): 14 estados, percepção (visão em cone/noite/neblina/mata/obstáculos, audição, cheiro), caça/fuga/manada/território/patrulha, carcaças, desvio local de obstáculos, simplificação longe dos jogadores |
| `js/models.js` | 64 | Carrega FBX sob demanda com cache, normaliza escala/orientação (osso Head/Tail5), tabela de "lift" anti-afundamento por clipe, controlador de animação com mistura por pesos, marcador rosa enquanto carrega, retry a cada 5 s |
| `js/pose.js` | 9 | Contrato estado→animação: `SPECIES`, `CLIPS` (Idle/Walk/Run/Attack/Death), `clipFor` por sufixo, `pose()` determinística (mesmo estado = mesma animação nos dois aparelhos) |
| `js/rules.js` | 14 | Espécies jogáveis (`SP`: comprimento, velocidade, HP, carnívoro), fábrica de jogador `P()`, ações `atk/use/rest/call`, comer carcaça/arbusto, beber, investida correndo, fogo amigo |
| `js/survival.js` | 33 | Fome, sede, vida, energia, fôlego, crescimento (~40 min até adulto), temperatura corporal, ferimentos (perna/corpo/cabeça), sangramento, alertas do HUD |
| `js/sim.js` | 20 | Estado oficial `W` (versão 7), `FAUNA` (15 animais por habitat), passo de simulação do anfitrião, dia de 600 s, regeneração de arbustos |
| `js/weather.js` | 18 | 7 climas com cadeia de transição gradual (chuva chega e vai aos poucos), umidade do solo, contador de relâmpagos — decidido só pelo anfitrião, viaja dentro de `W` |
| `js/net.js` | 27 | Protocolo anfitrião/convidado puro (sem DOM/PeerJS): token, crédito anti-teletransporte, fila de ações com ack, snapshots com época/sequência, TTL de save de 6 h |
| `js/bots.js` | 10 | Companheiro do solo: mesma espécie, segue, defende se um predador mirar o jogador, teletransporta se ficar >120 m, renasce em 15 s |
| `js/map.js` | 33 | Mapa 2D com névoa de exploração persistida, marcos descobertos, setas dos jogadores, bússola com triângulo do companheiro, coordenadas |
| `js/life.js` | 14 | Flores instanciadas ao redor do jogador + pólen de dia / vaga-lumes à noite (segundo sistema de vaga-lumes, além do de `atmosphere.js`) |
| `js/ui.js` | 10 | `cfg` persistida (volume único, distância/sensibilidade de câmera, tamanho dos controles, zona morta), painel de Ajustes, ícones emoji nos botões |
| `js/sfx.js` | 21 | Efeitos sintetizados posicionais: passos, ataque, dano, comer/beber, respiração de cansaço, água próxima (§6) |
| `css/ui.css` | 18 | Tema visual sobre o CSS embutido do `index.html` (menu, HUD, botões em grade, ajustes, vinheta de dano `#fx`) |
| `index.html` | 20 | Menu (nome, espécie, gráficos, fauna do solo, criar/entrar/retomar/instalar), HUD (status, barras, bússola, mapa, joystick, 10 botões), importmap + PeerJS via CDN |
| `sw.js` | 6 | PWA offline (§7) |
| `diagnostico-modelos.html` | 38 | Ferramenta: orbitar cada espécie, tocar clipes, esqueleto, medidas reais, lista de ossos/clipes |

## 4. Modelos e animações

6 FBX do Quaternius, **CC0 1.0** (`models/License.txt` — manter o arquivo junto dos modelos):

| Arquivo | Tamanho | Espécie no jogo (`SP`) | Comprimento adulto | HP | Clipes no FBX |
|---|---:|---|---:|---:|---|
| `Velociraptor.fbx` | 1.047.948 B | Velociraptor (carnívoro) | 4,5 m | 40 | Idle, Walk, Run, Attack, Death, **Jump** |
| `Parasaurolophus.fbx` | 1.054.828 B | Parassauro (herbívoro) | 7 m | 40 | idem (6) |
| `Triceratops.fbx` | 1.087.452 B | Tricerátopo (herbívoro) | 7,5 m | 100 | idem (6) |
| `Trex.fbx` | 1.074.060 B | T-Rex (carnívoro, predador) | 11 m | 150 | idem (6) |
| `Stegosaurus.fbx` | 1.133.964 B | Estegossauro (herbívoro) | 8 m | 90 | idem (6) |
| `Apatosaurus.fbx` | 1.142.508 B | Apatossauro (herbívoro) | 20 m | 200 | idem (6), mas o Death se chama `Stegosaurus_Death` |

Detalhes que importam:

- **Só 5 dos 6 clipes são usados** (`CLIPS` em `pose.js`); **Jump existe nos 6 arquivos e não é usado** — não há mecânica de pulo. É um recurso pronto esperando decisão (pulo de verdade ou ignorar).
- O `Apatosaurus_Death` vir nomeado `Stegosaurus_Death` **não quebra nada**: `clipFor` casa por sufixo (`_Death`). O teste `test.mjs` confirma os 5 clipes usados nos 6 modelos.
- Comer/beber/descansar/ferido **não têm clipe**: são efeitos por código sobre o pivot (`bow` inclina 0,18 rad, `lie` abaixa, `hurt` treme). Funciona, mas é o teto visual atual dessas ações.
- Attack é um clipe só, alternado entre duas ações (`Attack`/`Attack2`, clone do mesmo clipe) para não travar em ataques seguidos; duração é normalizada para 0,75–1,2 s. Walk/Run têm `timeScale` pela velocidade real.
- `models.js` resolve bem os problemas clássicos de FBX: escala pelo comprimento alvo, frente detectada por Head−Tail5, centro no chão, tabela de lift medida em 13 instantes por clipe (pé não afunda), mistura por pesos próprios (interromper transição não salta), marcador rosa wireframe enquanto carrega, problemas reportados no HUD (`modelProblems()`).
- Carregamento é **sob demanda por proximidade** (animal só cria malha dentro de `view × 0,6` e fora do cone traseiro); depois de criado, o objeto fica na cena com `visible=false` quando longe — memória cresce até os 15–22 animais e não volta. Troca de espécie remove da cena sem `dispose()` de geometria/material/mixer (vazamento limitado, §10.9).
- Escala de crescimento: filhote nasce a 45% do comprimento e cresce até 100% (`scale` em `game.js`); câmera acompanha. Parassauro da IA tem fator 0,8 hardcoded no laço; carcaça encolhe conforme a carne acaba.

## 5. Materiais e texturas

- **Dinossauros:** sem texturas externas (nenhum PNG/JPG referenciado nos FBX) — cor vem do material do próprio FBX. `fixColors()` desfaz uma conversão sRGB→linear do `FBXLoader` (`convertLinearToSRGB` uma vez por material). Não há variação de cor por indivíduo, molhado, lama, ferimento visível ou olho brilhante: todo raptor é idêntico.
- **Vegetação:** um único `MeshLambertMaterial` com atlas procedural 512² (canvas), `vertexColors`, `alphaTest 0,45`, dupla face, vento no vertex shader via atributo `sway`, descarte por dither do que encosta na câmera (<4,5 m) e `customDepthMaterial` para a sombra ser recortada pelas folhas. É uma solução barata e coerente — não duplicar com outro sistema de folhagem.
- **Terreno:** `MeshLambertMaterial` com cor por vértice por bioma + textura de detalhe procedural 256² amostrada em duas escalas no shader, escurecimento por umidade e poças reflexivas quando `wet` sobe (chuva). Trilhas pintadas na cor do vértice.
- **Água:** `ShaderMaterial` próprio (profundidade, turbidez do pântano, Fresnel, brilho do sol, espuma na margem, branco de correnteza na cachoeira, névoa manual). Sem reflexo do cenário (só céu/sol) — limitação assumida no LEIAME.
- **Céu:** `ShaderMaterial` próprio (gradiente, disco do sol, lua, estrelas, nuvens por ruído, clarão de relâmpago). Sem névoa volumétrica nem AO.
- Renderer: ACES tone mapping, exposição 1,15, sombras PCF. Lambert em tudo = barato no celular, teto visual low-poly estilizado (assumido; não é The Isle: Evrima).

## 6. Áudio atual (baseline 1.1): sintetizado e espalhado em 3 lugares

Não há **nenhum arquivo de áudio** — tudo é Web Audio sintetizado (osciladores + ruído filtrado), o que é ótimo para licença/peso, mas o sistema está fragmentado:

1. **`js/sfx.js`** — efeitos posicionais por entidade: passos (frequência pelo tamanho, splash em água rasa), golpe de ataque (burst 900 Hz genérico), dano, comer/beber, respiração quando o fôlego <30, loop de água próxima por amostragem de profundidade. Pan estéreo pela direção relativa à câmera; atenuação até 60 m.
2. **`js/atmosphere.js`** (metade final do arquivo) — ambiente: loops de vento (lowpass 380 Hz) e chuva (highpass 1.800 Hz) com ganho pelo clima, trovão (ruído com varredura 600→70 Hz, atraso aleatório), e `ambience()`: gotas na caverna, sapos no pântano, grilos à noite, passarinhos em mata/floresta/rio, gaivota-ish na praia — tons senoidais simples, **sem posição**, disparados a cada 1,5–5,5 s.
3. **`js/game.js` → `roar(k, q)`** — a chamada vocal: serra (sawtooth) com frequência inicial/final por espécie (`[420,180,95,70,120,55]→[200,260,60,40,80,35]` Hz), 1,2 s, volume pela distância ao outro jogador. É o **único** som de dinossauro que existe — e só para os 2 jogadores, ao apertar Chamar.

Problemas estruturais dessa baseline:

- **Volume único** (`cfg.vol` em `ui.js`). Pior: ele só funciona porque `initAudio()` faz monkey-patch de `au.destination` para um gain master (`Object.defineProperty`) — `atmosphere.js` e `roar()` conectam em `au.destination` sem saber que é o master. Se a ordem de inicialização mudar (`game.js` chama `initAudio` antes de `atmo.sound`), o ambiente escapa do controle de volume. Frágil e invisível para quem lê.
- **Sem buses** (ambiente/dinossauros/efeitos/interface), sem compressor/limitador (trovão a 0,6 + rugido a 0,2 + chuva podem estourar juntos), sem ducking.
- **Animais da IA são mudos.** A IA tem `loud`/`cry` (alarme do parassauro, chamada do jogador) que afetam a percepção — mas nenhum som sai. O LEIAME admite: "audição de chamadas sem som próprio dos animais". Predador se aproximando não faz som além dos passos genéricos; herbívoro fugindo, atacando, morrendo ou comendo não vocaliza.
- **Sem voz por espécie** além da frequência do `roar`: sem grunhido de esforço, dor, morte, filhote, ronco de descanso, mastigação por dieta. Ataque/dano/comer são o mesmo burst para raptor e apatossauro.
- **Bioma sonoro é raso:** 5 pinceladas de tom (caverna/pântano/noite/mata/praia), sem camadas por hora do dia de verdade, sem insetos de dia, sem água corrente posicional (rio/cachoeira só têm o loop genérico de proximidade do `sfx.js`), sem mar na praia, sem vento na copa vs. planície.
- **Sem música, sem som de interface** (botões, mapa, descoberta de marco, morte/renascimento, conexão), sem feedback sonoro de fome/sede/ferimento além da respiração.
- Dois buffers de ruído independentes (1 s em `sfx.js`, 2 s em `atmosphere.js`) e dois relógios de agendamento — duplicação típica de sistema que cresceu em 3 lugares.

O que está **certo** e deve ser reaproveitado na consolidação: a lista de entidades com posição/tamanho que `game.js` já passa para `sfx()` todo quadro (base pronta para voz posicional por espécie), o contador sincronizado `p.call` (chamada do outro jogador chega sem mensagem nova), o contador `bolt` do clima (trovão sincronizado), e os parâmetros de clima/bioma/hora que `atmosphere.update` já calcula.

## 7. PWA / service worker

- `manifest.webmanifest`: nome "Ilha Bruma", `display: standalone`, `start_url`/`id` = `./`, tema `#0d1b1a`, ícones 192/512. Sem ícone `maskable`, sem screenshots, `orientation: any`.
- `sw.js` (cache `bruma-1.1.0`, **versão manual**):
  - Install: precache atômico (`addAll`) de `index.html`, CSS, manifesto, ícone 192 e os 17 `js/*.js`, com `cache: 'reload'`, depois `skipWaiting`.
  - Activate: apaga caches de outras versões, `clients.claim`.
  - Fetch: **network-first** com `no-cache` para a própria origem (atualização chega na abertura seguinte), fallback para cache offline; **cache-first** para `/models/` (FBX só baixa uma vez por versão do SW); respostas do `cdn.jsdelivr.net` também são cacheadas em runtime — ou seja, depois da primeira visita completa, Three/PeerJS/modelos podem vir do cache e o jogo abre offline (o multiplayer, claro, não).
- Riscos: (a) se um item do `CORE` der 404, o `addAll` rejeita e **nada** é precacheado; (b) modelo atualizado com o mesmo nome fica velho até alguém bumpar a string de versão; (c) não há aviso de "nova versão disponível" nem reload automático — o LEIAME manda fechar e abrir de novo, e os dois jogadores precisam estar na mesma versão (o handshake confere `VERSION=7` do protocolo, não a versão do SW); (d) `diagnostico-modelos.html` e `docs/` não entram no cache (correto).
- Headers: Netlify e Vercel mandam `Cache-Control: no-cache` no `sw.js`; Netlify ainda dá 7 dias para `/models/*`. GitHub Pages não tem esses headers (o `no-cache` do fetch do SW compensa em parte).

## 8. Multiplayer PeerJS (anfitrião autoritativo)

Modelo: **2 jogadores**, um é o anfitrião e roda a simulação inteira (IA, sobrevivência, clima, arbustos); o convidado manda movimento + ações e recebe o estado oficial `W` inteiro. Solo reusa o mesmo caminho com bot no lugar do convidado.

- **Transporte:** PeerJS 1.5.4 via CDN; sinalização no PeerJS Cloud gratuito; ID do anfitrião = `ilhabruma-<código de 6 caracteres>` (alfabeto de 32 símbolos, ~1 bilhão de combinações); convite por link `?sala=CODIGO` com `navigator.share`/clipboard. Sem servidor TURN próprio configurado no código — o LEIAME se contradiz ("Sem servidor TURN" na seção V4 × "STUN/TURN padrão da biblioteca" na 1.0); na prática, algumas redes móveis podem impedir a conexão direta, e o remédio documentado é "mesmo Wi-Fi".
- **Protocolo (`net.js`, puro e testado):**
  - `oi` (convidado→anfitrião: espécie, nome, token em metadata) → `ok` (jogador, seed, versão do protocolo, época). Versão diferente = recusa com mensagem clara.
  - `i` (movimento do convidado, ~12,5 Hz): validado por **crédito de distância** (acumula `maxSpeed × dt × 1,15`, teto `maxSpeed × 0,6 + 2`), limites do mapa (±600), `world.passable` (não entra em árvore/água funda) e número de sequência (duplicada/atrasada é ignorada). Movimento inválido incrementa `tp` (teleporte de reconciliação) e o convidado aceita a posição oficial.
  - `a` (ações `atk/use/rest/call`): fila com IDs monotônicos, máximo 20, executadas uma única vez no anfitrião e removidas da fila do convidado só quando o snapshot confirma (`ack`). Desconexão não perde nem duplica ação (testado, inclusive "reconexão não repete a refeição").
  - `s` (snapshot): `W` inteiro + época + sequência + ack + flag de pausa, a cada 80 ms e também a cada 1 s pelo `setInterval`. Tamanho medido no teste: **8.151 bytes** de JSON com a IA já populada (≈100 KB/s antes do overhead do PeerJS). Sem delta, sem compressão.
  - `tchau`/`fim`/`cheio`: saída, encerramento e sala cheia (terceiro com token diferente é recusado; o primeiro token que entra **trava a vaga** — quem tiver o código antes do companheiro ocupa o lugar, não há senha).
- **Autoridade:** o convidado prevê o próprio movimento localmente (responsivo) e só é corrigido em teleporte (`tp` muda). Não há buffer de interpolação para o outro jogador/animais: `W` é substituído inteiro a cada snapshot e o `animate()` suaviza posição com lerp `dt×12` — suficiente a 12,5 Hz em rede boa, sujeito a tranco em rede ruim. O convidado confia cegamente no `W` do anfitrião (sem validação de formato).
- **Pausa e persistência:** anfitrião com a aba oculta pausa o mundo (`paused` no snapshot; convidado não se move nem enfileira efeito). O anfitrião salva `W` + código + token + nomes no `localStorage` a cada 1 s e no `pagehide`; dá para retomar a sala por até 6 h (`SAVE_TTL`), inclusive solo. Limpar dados do navegador apaga. Exploração do mapa é salva por código de sala, sem expiração (acumula chaves `bruma-mapa-*` para sempre).
- **Reconexão:** convidado sem snapshot por >6 s tenta `join()` de novo; `peer.disconnected` chama `reconnect()`. Anfitrião precisa manter o jogo aberto — não há migração de host.

## 9. Integração entre sistemas e desempenho

### Como as peças se encaixam (e onde não se tocam)

- `W` é a única fonte de verdade e é serializável: tempo, clima, jogadores, animais, arbustos. Geometria **nunca** viaja — os dois lados geram a mesma ilha da seed (fingerprint `db7aa4d` na seed fixa 20261; o teste prova igualdade e que outra seed muda o mundo). O gerador usa só `+ − × ÷`, `sqrt`, `floor`, `imul` para dar o mesmo resultado em Android e iPhone (há teste que varre o fonte proibindo `sin/cos/pow/hypot/random` em `world.js`).
- Uniforms compartilhados (`uni`: tempo, vento, umidade, chuva, clarão, névoa, sol) ligam `atmosphere` → `scenery` (água/terreno/vegetação reagem ao mesmo clima). Clima afeta imagem, som ambiente, temperatura corporal (chuva = molhado) e visão da IA (neblina/noite/mata) — mas **chuva não afeta audição/cheiro da IA, vento não afeta cheiro, e clima não afeta fome/sede** (LEIAME admite parte disso).
- IA percebe o jogador pelos mesmos sinais que o jogador emite (`loud` ao chamar, `run`, `rest`, espécie/tamanho/crescimento) e escreve no mesmo `W` que o snapshot distribui; `pose()` traduz estado em animação identicamente nos dois lados sem sincronizar animação.
- Sobrevivência alimenta combate (crescimento e ferimento de cabeça mudam dano; perna muda velocidade) e a IA alimenta sobrevivência (carcaça é comida; arbusto é recurso compartilhado com estado oficial e regeneração).
- Pontos cegos de integração: som não lê estado da IA (§6); `life.js` e `atmosphere.js` têm dois sistemas de vaga-lumes/pólen sobrepostos; o bot solo ignora sobrevivência (fome/sede/energia travadas em 100) e não chama/come/bebe; o faro é uma consulta instantânea, sem rastro contínuo.

### Desempenho

- **Qualidade manual em 3 níveis** (`QUALITY` em `scenery.js`), só muda desenho, nunca simulação/colisão:

  | | Baixo | Médio | Alto |
  |---|---|---|---|
  | Pixel ratio máx. | 1 | 1,35 | 1,75 |
  | Vista (névoa) | 170 m | 270 m | 380 m |
  | Vegetação perto/longe (LOD) | 45 / 165 m | 70 / 250 m | 105 / 350 m |
  | Plantas rasteiras | 30 m (passo 3,3) | 52 m (2,6) | 75 m (2,1) |
  | Sombra | desligada | 1024 | 2048 |
  | Chuva / partículas | 300 / 40 | 800 / 90 | 1600 / 160 |
  | Terreno detalhado/médio | 90 / 170 m | 130 / 260 m | 190 / 360 m |

  Padrão: Médio, ou Baixo se `navigator.deviceMemory ≤ 3`. Escolha persistida e trocável no menu e nos Ajustes.
- **Adaptativo de verdade, só a resolução:** a cada 3 s, se FPS <28 o pixel ratio cai 0,2 (piso 0,6), se >52 sobe 0,1 até o teto do nível. **Não** há rebaixamento automático de nível (vista/sombra/plantas) — celular fraco no Alto continua no Alto, só borrado. Antialias é decidido na criação do renderer pela qualidade salva; trocar para Baixo durante o jogo não desliga o AA até recarregar.
- **Instancing sério:** 13 tipos sólidos × 2 LODs + 11 plantas + arbustos de comida, tudo `InstancedMesh` com teto por tipo (perto 260–420, longe 700–1.500, plantas 1.100–2.200). `put()` **descarta silenciosamente** o que passa do teto — em mata fechada no Alto pode faltar árvore sem nenhum aviso. Refill completo das instâncias ao andar >5 m ou girar >0,25 rad, com upload integral dos buffers (`needsUpdate`); corte do que está atrás da câmera com folga.
- **Terreno:** 15×15 chunks de 80 m, geometria gerada sob demanda com orçamento por quadro (2 blocos novos/quadro; 400 no primeiro), LOD por distância, malha detalhada descartada longe (as de LOD médio/grosso nunca são descartadas). Todo quadro ordena os 225 chunks por distância (alocação + sort por frame — barato, mas é lixo de GC constante).
- **Animais:** malha/animação só perto (`view×0,6`, sem desenhar atrás >30 m); sombra de dinossauro só a <55 m da câmera. IA decide a cada 0,25 s perto e 2 s longe (>260 m de todos os jogadores, andando a meia velocidade) — mas continua vivendo no mapa inteiro.
- **Custos de partida:** `createWorld()` levou **1,13–1,37 s no Node** nesta máquina (desktop); num celular, espere mais, e é síncrono (a tela "Gerando a ilha…" aparece via `setTimeout` de 30 ms, mas a geração trava a thread). Seed é sempre a mesma (20261) para anfitrião/solo — a ilha é idêntica em toda partida; não há escolha de seed.
- **Laço:** `dt` limitado a 0,05 s — em aparelho lento o jogo anda em câmera lenta em vez de dar saltos. HUD/barras são reescritos via `innerHTML` a cada 0,2 s. Save da sala serializa `W` inteiro a cada 1 s no anfitrião.

## 10. Bugs e riscos concretos (lendo o código)

1. **Testes com diretório de execução inconsistente** (§11): `test.mjs` exige cwd na raiz (lê `models/*.fbx`), `test-world.mjs` exige cwd em `testes/` (lê `../js/world.js`). Rodar os quatro do mesmo lugar, como o LEIAME sugere, falha um deles. Correção é de uma linha (resolver caminho a partir de `import.meta.url`), mas hoje é armadilha para quem for finalizar.
2. **Áudio: monkey-patch de `au.destination`** (`sfx.js`) — o volume geral depende de ordem de inicialização e de um truque invisível (§6). Qualquer refatoração ingênua quebra o volume do ambiente/rugido sem erro no console.
3. **Snapshot integral a 12,5 Hz + duplicado a 1 Hz** (`game.js`): ~8 KB × 12,5 ≈ 100 KB/s de JSON pelo canal de dados, mesmo com o mundo parado. Em rede móvel fraca é o primeiro candidato a tranco; delta/compressão não existem.
4. **Sem interpolação remota:** convidado vê o mundo em degraus de 80 ms suavizados só pelo lerp de posição do `animate()`. Rotação/estado (ataque, morte) chegam em degrau.
5. **Vaga do convidado sem senha:** quem souber/adivinhar o código e entrar primeiro trava o token; o companheiro legítimo recebe "Sala cheia". Código de 6 caracteres é razoável, mas link vazado = sala ocupada até expirar o save.
6. **Dependência total de terceiros gratuitos:** jsDelivr (Three/PeerJS), PeerJS Cloud (sinalização), sem TURN próprio. Se qualquer um cair/mudar, o jogo não abre ou não conecta — e o SW só salva quem já visitou. Sem SRI, um CDN comprometido injeta código na página.
7. **Atualização de PWA manual e silenciosa:** versão do cache é string editada à mão; esquecer o bump = jogadores presos na versão velha com modelos velhos (cache-first em `/models/`), e o handshake só confere a versão do protocolo (`VERSION=7`), não a do cliente. Dois clientes de builds diferentes com o mesmo protocolo jogam juntos sem aviso.
8. **Retry infinito de modelo** (`models.js`): FBX que falha (404, offline na primeira vez) tenta de novo a cada 5 s para sempre, com marcador rosa na tela e aviso no HUD. Não há desistência nem fallback visual decente.
9. **Vazamentos limitados mas reais:** troca de espécie remove a malha sem `dispose`; geometrias de terreno LOD médio/grosso nunca são liberadas; `seen` do `sfx.js` nunca limpa (limitado a ~17–24 entidades); chaves `bruma-mapa-*` acumulam por sala. Nada disso mata uma sessão típica; sessão longa em celular fraco sente.
10. **Teto de instâncias silencioso** (`scenery.js: put()`): acima do cap, árvore/planta simplesmente não aparece. Sem contador nem log — difícil diagnosticar "mata rala" no Alto.
11. **IA sem pathfinding:** desvio local com troca de lado quando preso (`walk()` em `ai.js`); em rio/caverna/penhasco o animal pode rondar sem chegar (o LEIAME admite "viram quando batem"). Busca de água ordena margens a cada decisão de sede; arbusto mais próximo é varredura linear dos 240 — barato hoje (15 animais), caro se a fauna crescer muito.
12. **Combate assimétrico:** ataque de jogador não gera ferimento localizado no alvo (`rules.js` só soma sangramento e dano; quem fere perna/cabeça é a IA via `wound()`). Fogo amigo existe e não é avisado em lugar nenhum. Renascer é sempre na Clareira do Ninho, apertando Comer/Beber morto — sem tela de morte.
13. **Bot solo é muleta, não companheiro:** necessidades travadas, não come/bebe/chama, só defende se o predador estiver mirando o jogador a <25 m, teletransporta quando fica para trás. No solo "Muitos", são 22 animais (15+7 repetidos da mesma tabela), não uma fauna nova.
14. **`LEIAME.md` contraditório e fora de ordem:** abre com V6.1/V6/V5, depois "# Ilha Bruma 4.0", depois V7/1.0/1.1; manda arrastar pasta `ilha-bruma-v4` no Netlify e também zip no Vercel; diz "sem TURN" e "TURN padrão"; comandos de teste sem cwd (§11). Quem for publicar pela primeira vez vai tropeçar.
15. **Sem rede de segurança de projeto:** sem `package.json`, lint, CI ou teste de áudio/UI; `browser-test.py` exige Playwright + Chromium + (opcional) Three local e não roda em CI nenhum. A versão do Three está pinada em dois lugares (`index.html`, `diagnostico-modelos.html`) + rota do teste de navegador.
16. **Acessibilidade/UX:** só pt-BR, botões com texto de 10 px + emoji, sem opção para canhoto, sem inverter câmera, sem FOV, sem gamepad, setas do teclado não movem (só WASD), toque duplo para centralizar câmera depende de `ondblclick` (frágil em toque). HUD é bloco de texto + barras, sem ícones de estado sobre os animais.

## 11. Testes existentes — resultado real desta auditoria

Executados em 27/12/2026, Node v24.22.1, a partir da raiz do jogo (`ILHA-BRUMA-1.1/`), como pedido:

| Comando (cwd = raiz) | Resultado |
|---|---|
| `node testes/test.mjs` | ✅ **16/16 ok** — entrada/limite de 2, duplicada ignorada, entradas inválidas/teletransporte, saltos limitados, fila na desconexão, pausa, ack único, limite da fila, expiração de 6 h, 6 modelos × 5 clipes, pose determinística, manifesto/ícones, comer carcaça, reconexão sem repetir refeição, sincronização, alcance |
| `node testes/test-world.mjs` | ❌ **falha após o ok 1** — `ENOENT: open '../js/world.js'` (o arquivo lê o fonte por caminho relativo ao cwd) |
| `node testes/test-survival.mjs` | ✅ `sobrevivência ok` (sem contagem; asserts de fome/sede/crescimento/ferimento/morte/comer/beber/compatibilidade de save antigo) |
| `node testes/test-ai.mjs` | ✅ `ecossistema ok` (estados, caça completa, pasto, alvo por ID, desistência de perseguição) |

Conferência complementar (para separar bug de teste de bug de jogo): rodando `node test-world.mjs` **de dentro de `testes/`**, passa **21/21** — mesma seed = mesmo mundo (fingerprint `db7aa4d`, geração em 1.131 ms no Node), gerador determinístico, relevo, 11 biomas, rios com água, beber/pântano, arbusto oficial, colisões, cavernas, todos os marcos alcançáveis a pé (raptor e tricerátopo), 15 animais em chão válido, 7 climas graduais, seed/clima/recursos sincronizados, snapshot de 8.151 bytes sem geometria, posição >300 m aceita, salto para dentro de árvore recusado. E `node test.mjs` de dentro de `testes/` falha o inverso (`ENOENT models/Velociraptor.fbx`) — confirmando a inconsistência de cwd do §10.1: **hoje não existe um único diretório de onde os quatro testes passem**.

Não executado: `testes/browser-test.py` (Playwright + Chromium com SwiftShader, dois jogadores via `fake-peer.js`, diagnóstico dos 6 modelos × 5 clipes, caça sincronizada, mapa, refeição, morte, reconexão, retomar sala). Ele existe e é abrangente, mas exige ambiente próprio; o `fake-peer.js` usa `BroadcastChannel` entre abas e **não** valida PeerJS real, NAT/TURN nem rede móvel. Também não há teste de áudio, de service worker nem de desempenho em aparelho — coerente com o "Não testado" do LEIAME.

## 12. O que já está pronto e NÃO deve ser duplicado

1. **Mundo determinístico por seed** (`world.js`): relevo, biomas, rios/lagos/caverna, colisão, `drink/passable/move/spot`, fingerprint. Qualquer conteúdo novo (fauna, sons por bioma, eventos) deve **consultar** `biome/depth/caveAt/slope`, não criar um segundo mapa de regiões.
2. **Protocolo e autoridade** (`net.js` + uso em `game.js`): token, crédito anti-teletransporte, fila com ack, época/sequência, pausa, save de 6 h. Áudio/evento novo que precise sincronizar deve viajar como campo de `W` ou contador (como `p.call` e `bolt` já fazem), não como canal paralelo.
3. **IA por estados** (`ai.js`): percepção, caça/fuga/manada/território, carcaças, simplificação por distância. Voz de animal deve **ler** `a.s`/`a.loud`/`a.cry`/`a.act`, não criar uma segunda máquina de estados sonora.
4. **Sobrevivência** (`survival.js` + `rules.js`): necessidades, crescimento, ferimentos, comer/beber com cooldown. Feedback novo (som, tela) lê esses valores; não recalcular fome/sede em outro lugar.
5. **Clima** (`weather.js` + `atmosphere.js`): 7 estados, transição gradual, umidade, relâmpago sincronizado, uniforms compartilhados. Clima novo ou efeito novo entra nessa cadeia, não num sistema paralelo de "tempo".
6. **Render instanciado e LOD** (`scenery.js`/`flora.js`): pools, refill com corte traseiro, terreno em chunks, água/céu em shader, `QUALITY`. Vegetação/objeto novo entra como tipo instanciado nesses pools.
7. **Pipeline de modelos** (`models.js`/`pose.js`): cache, escala/orientação, lift anti-afundamento, mistura de clipes, `pose()` determinística. Animação nova entra como clipe/fx nesse contrato (inclusive o Jump já presente nos FBX).
8. **Mapa/bússola/faro** (`map.js` + `faro()`): exploração persistida, marcos, direção do companheiro, busca de água/comida. UI nova de navegação deve estender isso, não criar um segundo mapa.
9. **PWA e deploy** (`sw.js`, manifesto, `netlify.toml`/`vercel.json`): só lembrar de adicionar arquivo novo ao `CORE` e bumpar a versão do cache.
10. **Testes Node do núcleo**: estender as 4 suítes (e corrigir o cwd, §10.1) em vez de criar um framework novo.

## 13. Lacunas vs. missão de finalização

### 13.1 Áudio completo por espécie e bioma
- **Hoje:** 1 rugido por espécie (só jogadores), passos/ataque/dano/comer genéricos, 5 pinceladas de ambiente sem posição, IA muda (§6).
- **Falta:** voz posicional para os 15–22 animais da IA (chamada, alarme, dor, morte, esforço, descanso) lendo estado da IA; timbre/ritmo por espécie e tamanho (filhote ≠ adulto); camadas de bioma × hora × clima (insetos, aves, sapos, mar, rio/cachoeira posicionais, copa ao vento, goteira de caverna); sons de interface e de evento (descoberta, morte, conexão); proteção contra excesso de vozes simultâneas e contra clipping.
- **Base pronta:** lista de entidades por quadro, `p.call`, `bolt`, bioma/hora/clima calculados, pan/atenuação do `sfx.js`.

### 13.2 Volumes separados
- **Hoje:** um slider geral via monkey-patch (§6/§10.2).
- **Falta:** buses reais (geral, ambiente, dinossauros, efeitos, interface) com gain próprio, persistência em `cfg`, e remoção do patch de `au.destination`. É pré-requisito para o áudio novo não virar bagunça de ganhos hardcoded.

### 13.3 Mundo vivo
- **Hoje:** 15 animais adultos (22 no solo "Muitos"), flores/pólen/vaga-lumes, folhas caindo, bruma, spray da cachoeira. População constante: carcaça acaba → animal renasce no habitat.
- **Falta:** fauna pequena (aves, insetos visíveis, peixes, anfíbios), juvenis na IA, ninhos/ovos/reprodução, migração ou eventos (bandos atravessando, carcaça atraindo necrófagos de longe), variação de cor/tamanho por indivíduo, pegadas/rastros, interação com água (beber com respingo, atravessar rio raso com som). Dois sistemas de vaga-lumes para unificar (`life.js` × `atmosphere.js`).

### 13.4 Clima
- **Hoje:** 7 climas visuais/sonoros com transição, poças, trovão, umidade; afeta temperatura corporal e visão (neblina).
- **Falta:** chuva/vento afetando audição e cheiro da IA; vento empurrando cheiro (predador a favor/contra o vento); rios enchendo / sede mais fácil na chuva; calor/frio por bioma e altitude (serra ≠ praia); estações ou frente fria; relâmpago com risco/feedback além do clarão. Nada disso exige sistema novo — é ligar `weather.js` em `ai.js`/`survival.js`.

### 13.5 IA
- **Hoje:** 14 estados, percepção tripla, caça com desistência e recuperação, manada, território, patrulha do T-Rex, pasto só em arbusto, carcaça compartilhada, alvos por ID, simplificação longe.
- **Falta:** pathfinding de verdade (hoje desvio local, §10.11); dieta mais rica (herbívoro em tipos de planta, carnívoro oportunista); memória de lugar perigoso/água além da última posição da presa; comportamento social (defesa de filhote, disputa de carcaça com exibição antes da briga); reação a clima/hora mais forte (dormir de verdade à noite, procurar sombra/água no calor); sons que a própria IA ouça (fechar o ciclo com §13.1).

### 13.6 Câmera e UI
- **Hoje:** câmera orbital com colisão simples, zoom por pinça/roda, distância por tamanho/crescimento, limite em caverna, toque duplo centraliza; HUD de texto + 7 barras + alertas; mapa completo com exploração; bússola; ajustes (volume, câmera, controles, gráficos).
- **Falta:** nameplate/vida sobre o companheiro e animais próximos; indicador de dano direcional; tutorial/objetivo mínimo (o jogo não explica sobrevivência, crescimento nem renascimento); tela de morte/renascimento; pausa de verdade no solo; opções de acessibilidade (canhoto, inverter, tamanho de fonte); minimapa ou marcador de companheiro fora da tela além do triângulo da bússola; feedback de ação (comeu/bebeu quanto, errou o ataque por quê).

### 13.7 Validação (a lacuna que atravessa todas)
Android e iPhone reais, GPU real, FPS por nível de qualidade, PeerJS em redes móveis diferentes, instalação/atualização do PWA, e **ouvir** o áudio em fone e alto-falante. Sem isso, qualquer "finalizado" é chute — o próprio LEIAME lista esses itens como não testados desde a V4.

## 14. Conclusão

A baseline 1.1 é um jogo estruturalmente completo, com arquitetura limpa (núcleo testável × apresentação), multiplayer autoritativo funcional e desempenho pensado para celular (instancing, LOD, qualidade em 3 níveis, resolução adaptativa). A finalização deve ser **aditiva**: consolidar o áudio num sistema único com buses e voz por espécie/bioma, ligar clima↔IA↔som onde hoje não se tocam, dar vida e feedback ao mundo, polir câmera/UI — sem mover pastas (§2), sem duplicar os sistemas da §12 e sem reabrir decisões que os testes já protegem. Os reparos baratos e imediatos são: corrigir o cwd dos testes, atualizar o LEIAME, e bumpar a versão do cache do SW a cada entrega.

---

## Resolução na finalização 1.2 (branch final-release)

- **Áudio espalhado em 3 lugares → resolvido:** novo `js/audio.js` centraliza tudo
  (buses geral/ambiente/dinossauros/efeitos/interface com compressor no master,
  posicional HRTF + oclusão por linha de visão, reverberação de caverna gerada).
  `atmosphere.js` ficou só imagem; `roar()` saiu do `game.js`; `sfx.js` virou
  re-export de compatibilidade. IA agora tem voz: alerta/ameaça/fuga por mudança
  de estado, dor, morte, comer/beber, descanso e comunicação distante.
- **Volume único → resolvido:** 5 controles independentes nos Ajustes, persistidos
  por aparelho (não sincronizam no multiplayer, como pedido).
- **Organização → decisão mantida:** preservar `js/ css/ models/ icons/ testes/ docs/`.
- **cwd dos testes → resolvido:** `test-world.mjs` agora roda da raiz como os outros.
- **Mundo vivo:** anéis de chuva na superfície da água (shader); o resto já existia
  (vento na vegetação, folhas, vaga-lumes, bruma, spray, feixes de luz).
- **Não mexido de propósito:** snapshot integral do multiplayer, vaga sem senha,
  PeerJS Cloud sem TURN, retry de modelo — funcionam; mudar agora arriscaria o
  que está jogável. Ficam registrados acima como riscos conhecidos.
