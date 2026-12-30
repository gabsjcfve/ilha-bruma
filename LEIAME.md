## 2.7.0 — Online refeito do zero: relay por servidor (sem conexão direta entre celulares)
O online não funcionava de jeito nenhum nos aparelhos do Gabriel (Wi-Fi, dados, mesma rede ou outra) porque a conexão direta entre celulares (WebRTC/PeerJS) nunca fechava a negociação nas redes dele. Transporte refeito do zero: agora todo mundo conecta de saída num servidor de retransmissão público por WebSocket seguro (WSS, brokers MQTT gratuitos EMQX global + reserva, sem chave/cartão) — igual abrir um site, sem NAT. Anfitrião fica nos dois servidores, convidado troca sozinho se não entrar; anfitrião continua simulando o mundo, convidados mandam comandos, estado comprimido (~1,2 KB, 8×/s), reconexão automática voltando p/ o mesmo dinossauro, latência no diagnóstico, tópico da sala é hash do código e toda mensagem é validada. **Protocolo 16**: os três fecham e reabrem o app juntos. Solo/save/arsenal/cor/HUD/código grande intactos. Provado antes de publicar com broker real e sala de 3 abas (entrar pelo código, sincronizar, cair e voltar, zero erros). Limite honesto: servidor público pode oscilar (por isso são dois) e o anfitrião continua sendo um celular — se ele fechar, a sala cai. Detalhe em `docs/SERVIDOR-2.7.0.md`.

## 2.6.2 — Convidado não fica mais preso em "Conectando…"
Causa provada com PeerJS real (broker público, log de eventos): o vigia de 12 s da 2.6.1 matava a conexão do convidado no meio da negociação ICE e recomeçava do zero, em loop — em outra rede/4G a negociação (coleta de candidatos + TURN) passa de 12 s, então nunca terminava. Agora, enquanto conecta, o jogo espera até 45 s sem interromper; só desiste depois disso (ou se o ICE falhar) e alterna a rota: tentativa direta ↔ só retransmissão TURN (`iceTransportPolicy:'relay'`), com a mensagem da etapa/tentativa na tela. Lista ICE enxuta e sem `iceCandidatePoolSize` p/ coletar mais rápido em rede lenta. Já dentro do jogo, silêncio de 12 s continua detectando queda e retomando o mesmo slot. Protocolo continua 15, save/arsenal/cor/HUD/código da sala intactos.

## 2.6.1 — Servidor p/ jogar de longe (redes diferentes)
Revisão completa do multiplayer a pedido do Gabriel (não funcionava de longe/outra rede): ICE completo — STUN públicos (Google/Cloudflare) + TURN PeerJS (UDP 3478) + Open Relay/Metered gratuito (UDP/TCP 80 e 443 e TURNS 443, p/ furar NAT de operadora/4G e firewall; credencial derivada do segredo público documentado do projeto, TURN próprio opcional via localStorage `bruma-turn`). Convidado que não entrava na 1ª tentativa ficava preso em "Conectando…" — agora tenta de novo sozinho com espera crescente (sala não encontrada, ICE falhou, conexão caiu, broker caiu), inclusive antes de entrar no jogo; heartbeat ping/pong e vigia de 12 s detectam queda e retomam o mesmo slot/dinossauro com estado ressincronizado. Anfitrião reabre a sala sozinho se o broker cair, sem perder o mundo. Mensagens claras do que está acontecendo. Protocolo continua 15, save/arsenal/cor/HUD/código da sala intactos. Limite honesto: o anfitrião continua sendo um celular — se ele fechar o jogo, a sala cai; TURN gratuito é compartilhado e pode oscilar.

## 2.6.0 — Arsenal de dinossauros + nova tela inicial + ícone novo (candidato local, aguardando aprovação)
Pedido do Gabriel: trocar de dinossauro dentro da sala sem descartar a evolução de nenhum — um arsenal p/ explorar a ilha e os mistérios. Só na sala multiplayer (solo intacto, Legado/ovo como está): menu **Mais → Trocar dinossauro** abre a grade das 9 espécies com estágio/progresso de cada uma ("Adulto 62%", nunca jogada "Novo"), escolha + confirmação. Nasce no mesmo lugar (terrestre no meio do lago nasce na margem, nadador em terra nasce na água perto, voador pousado); companheiros veem na hora com aviso "X trocou para Y". Cada dinossauro guarda crescimento/estágio, vida, fome, sede, energia/fôlego, cor/geração, habilidade e recarga — voltar é como deixou; descobertas/mistérios/mapa/conquistas são do jogador e valem p/ todos. Anti-abuso: espera de 2 min entre trocas, sem trocar em combate recente (8 s) nem morrendo de fome/sede (15% ou menos), com o motivo na tela. O dinossauro deixado descansa no arsenal (não vira NPC). Save da sala guarda o arsenal dos 3 jogadores; cair/voltar mantém; save antigo abre com o arsenal nascendo do dinossauro atual. **Protocolo 15** (a troca viaja na rede): todos atualizam juntos ao publicar. Sem borboletas, HUD limpo, cor igual p/ todos, código da sala intacto. Junto no mesmo candidato: **nova tela inicial** adaptada do arquivo que o Gabriel enviou (céu/mar, título inclinado com contorno, caixas creme de borda grossa, grade de espécies colorida, vagas da turma, botões lava/amarelo/verde), bonita e sem corte/sobreposição em celular **vertical e horizontal** (alvos ≥44 px), sem importar fonte/script externo do arquivo; e **ícone novo do app instalado** gerado de captura do jogo (espinossauro, cores vivas; 192/512/maskable/apple-touch, manifest atualizado) no lugar da porta escura antiga — ícones são binários e no publish precisam de upload web no GitHub. Detalhe em `docs/ARSENAL.md`.

## 2.5.4 — Mesma cor em toda qualidade
Auditoria completa anfitrião × convidado (boot, luz, atmosfera, hora/clima, qualidade, spawn, câmera, HUD/mapa): a única divergência de cor restante era o Alto com saturação/contraste maiores que Baixo/Médio — agora a cor é idêntica nas três qualidades, p/ todos verem a mesma tela. Protocolo continua 14, save/mapa intactos. Sem borboletas.

## 2.5.3 — Convidado não vê mais preto
Correção do relato do Gabriel na 2.5.2 (convidados, não o anfitrião, viam terreno/floresta pretos sem cor, com dinossauro e água claros): os três materiais pretos eram exatamente os MeshLambertMaterial do cenário (terreno, vegetação, pedra) com normalMap tangente-less + envMap equirretangular — caminho frágil em GPU móvel de Médio/Alto (normal inválida = preto), enquanto o anfitrião no Baixo nem amostravam normalMap. NormalMap/envMap saíram dos materiais do cenário e do dinossauro em toda qualidade (relevo continua no shader de detalhe e nas cores por vértice; reflexo do céu continua no shader da água), entrou piso de luz ambiente e a atmosfera/luz agora roda todo quadro p/ anfitrião e convidado, fora de qualquer condição de malha. Todos veem o mesmo jogo bonito em qualquer aparelho/qualidade. Protocolo continua 14, save/mapa intactos. Sem borboletas.

## 2.5.2 — Todos veem o mesmo jogo + código da sala na tela
Correção do relato do Gabriel (3º jogador preto/sem cor): a cor agora é igual p/ todos em qualquer qualidade gráfica (o Baixo perdia saturação/contraste), aparelho novo começa no Médio bonito (resolução adaptativa protege o FPS), piso de luz à noite/crepúsculo levantado p/ a floresta não virar preto, convidado nasce junto do anfitrião (mesmo lugar/tela, nadador mantém a água) e recebe o estado completo na hora ao entrar. Ao criar a sala, o **código aparece grande na tela** com Copiar/Compartilhar/Jogar, e fica no menu Mais → Convidar · CÓDIGO. Protocolo continua 14, save/mapa intactos. Sem borboletas.

## 2.5.1 — Sala multiplayer para 3 pessoas
Pedido do Gabriel p/ jogar de mais de duas pessoas: a sala agora cabe **3 pessoas simultaneamente** (anfitrião + 2 convidados, em estrela — cada convidado fala só com o anfitrião, que simula o mundo e manda o mesmo estado p/ os dois). Como usar: uma pessoa toca em **Criar sala (até 3)** e compartilha o código/link (botão Convidar); as outras duas tocam em **Entrar na sala** com o mesmo código — pode entrar a terceira com a partida já rolando. HUD mostra os dois companheiros (nome, distância, vida), mapa e bússola marcam cada um com cor própria (azul e rosa; amarelo é você), e a saída de um não derruba os outros (o slot fica reservado p/ ele voltar ao próprio dinossauro). Se o anfitrião sair, a sala encerra p/ todos. Solo continua igual, com o companheiro bot; no multiplayer não há bot (senão ocuparia a vaga da terceira pessoa). Filhote junto de qualquer companheiro humano mantém os bônus da Etapa 6. **Protocolo 14** (terceiro jogador viaja na rede): todos os aparelhos atualizam juntos (feche e abra de novo). Save antigo de 2 jogadores abre e ganha o terceiro slot. Sem borboletas.

## 2.5.0 — Etapa 6 do Documento Mestre: crescimento e sobrevivência + pterodáctilo pescando
Publicada para Gabriel testar no aparelho (regra do Documento Mestre). Pedido dele junto: o que voa come peixe igual ao de água. Pterodáctilo pesca de verdade: mergulho rasante sobre rio/lago/mar, anel amarelo com distância e aviso "desça rasante", anel verde + Atacar (ou Comer/Beber, ou a habilidade) fisga com splash e fome subindo; também pousado na margem; alto demais o anel não promete. Selvagem faminto desce e pesca sozinho. Estágios claramente diferentes: escala filhote 0,34 → ancião 1,08, força 0,55→1,25, resistência 1,25→0,75, aparência por código (filhote claro, jovem vivo, adulto cheio, ancião acinzentado) e 3 cores naturais por indivíduo/linhagem — FBX intactos. Estatísticas (tempo, distância, peixes, habilidade, crescimentos, mortes) e histórico de vida na tela do Legado. Habilidade por espécie no botão ★ (tecla Q), desbloqueia no Jovem (25%), mais forte no Adulto, recarga menor no Ancião, sempre com custo de fôlego e recarga: T-Rex mordida devastadora, velociraptor agilidade, tricerátopo investida, estegossauro defesa com a cauda, apatossauro grande resistência, parassauro chamado de alerta, pterodáctilo voo e reconhecimento, plesiossauro mergulho e caça aquática, espinossauro caça em ambiente aquático. Multiplayer: filhote junto do companheiro apanha menos, gasta menos, cresce mais rápido e alcança o grupo correndo. Ferimentos/descanso sem obrigação: descansar cura de verdade e o sangramento estanca mesmo sem descansar. **Protocolo 13** (ação de habilidade nova viaja na rede): os dois aparelhos atualizam juntos. Save antigo abre mantendo crescimento e descobertas, com estatísticas/histórico/cor ganhando padrão. Sem borboletas. Detalhe em `docs/ETAPA-6-CRESCIMENTO.md`.

## 2.4.0 — Etapa 5 do Documento Mestre: ecossistema vivo
Rotina com motivo reforçada: descanso em local seguro (cobertura, chão plano/seco, longe de predador), herbívoro com fontes novas além do arbusto — pasto local e ramoneio em árvore p/ apatossauro/parassauro — e arbusto esgotado não prende mais o animal em loop. Filhotes selvagens nas manadas/bando (escala derivada do índice, sem campo novo na rede) e adulto se põe entre a ameaça e o filhote/ferido, chamando. Predador só caça com fome; presa foge ao ouvir e animal investiga sons (inclusive o Chamar do jogador). Território perceptível: aviso antes do ataque (encara, chama, aviso no HUD), com habituação se o intruso não fechar. Desvio de obstáculos pontuado por progresso/folga e anti-preso com rota de fuga persistente e resgate final p/ ponto passável. Sapinhos discretos na margem (pássaros/caranguejos/vagalumes já existiam; **sem borboletas**, removidas na 2.2.0). Observação headless de 10 min: 0 presos, 0 parados sem motivo (antes: 2 e 2). Protocolo continua 12, seed/geografia/save intactos. Detalhe e métricas em `docs/ETAPA-5-ECOSSISTEMA.md`.

## 2.3.0 — Etapa 4 do Documento Mestre: mundo visual
Árvores com silhueta própria (anciã oca com espigão morto e fungos, mangue com raízes em arco e pneumatóforos, palmeira-real, seca com galhos nus, caída com samambaias no tronco) e vegetação por bioma+altitude em bosques, clareiras, manchas de prado e faixas de margem — sem cara de sorteio e sem encher a ilha (plantas −3,4% na amostra). Grama amassa e desvia na passagem, pegada proporcional ao peso (pesado marca fundo/largo/duradouro), esteira de anéis ao nadar proporcional ao porte. Rios com renda de espuma na margem e flocos na correnteza, cachoeira com véu e poço fervendo, praia com segunda arrebentação; estratos/cascalho/neve nas montanhas, areia com ondinhas, lama em placas, caminho com miolo gasto e borda de terra solta, caverna com umidade e brilho mineral. Vulcão com onda de calor nas fendas, crosta, canais de cinza, brilho pulsante e fumaça em dois tons. Cada bioma com cor de luz, bruma, vento e som próprios (gaivotas na costa, borbulha no pântano, eco no cânion), amanhecer/entardecer graduais, névoa sobre os lagos ao amanhecer, chuva com poças que demoram a secar. Sem borboletas (removidas na 2.2.0). Protocolo continua 12, seed/geografia/save intactos. Detalhe, números e limites em `docs/ETAPA-4-MUNDO-VISUAL.md`.

## 2.2.0 — Etapa 3 do Documento Mestre: desempenho e gráficos
Diagnóstico opcional em Ajustes (desligado por padrão): FPS atual/médio, ping (WebRTC, sem mudar protocolo), chamadas de desenho, triângulos, animais ativos, qualidade em uso e modelos baixados. Gráficos **Personalizado** (distância de visão, sombras, vegetação, água, partículas, névoa, resolução, limite de 30/45/60 FPS) e **Automático** (detecta o aparelho e sobe/desce um degrau conforme o FPS, com folga p/ não oscilar); Baixo/Médio/Alto continuam iguais e tudo persiste nos ajustes sem quebrar save antigo. IA em três faixas de distância (decisão 0,25 s perto, 1 s no meio, 3 s longe; movimento todo passo, sem teleporte), animação em faixas (todo quadro perto, a cada 2 no meio, a cada 4 longe, dt acumulado), busca espacial das entidades vivas, pool de malhas por espécie com descarte por distância. Modelos (~10,2 MB no total) carregam sob demanda por espécie e ficam no cache — FBX intactos. **Borboletas removidas a pedido do Gabriel** (ficavam no caminho). Protocolo continua 12, seed/geografia/save intactos. Números antes/depois, testes e limites em `docs/ETAPA-3-DESEMPENHO.md`.

## 2.1.0 — Etapa 2 do Documento Mestre: estabilidade e jogabilidade 
Anciã do Planalto fora do canal do rio (bloqueava o nadador), pedra não nasce em parede, saia de LOD cobre fresta de penhasco, topo de copa real na colisão de voo/câmera. Peso de verdade: inércia por massa, teto de giro, freio na curva, histerese de corrida. Salto do plesiossauro sai da água; pterodáctilo em stall pousa. Combate justo: sem giro instantâneo de costas, tolerância vertical curta, dano secundário metade, fôlego nunca negativo. Câmera não entra no corpo gigante. Setas/Shift direito, segurar Atacar/Comer repete. Save antigo normaliza com padrões sem perder progresso. Carregamento com progresso real e erro com nova tentativa. **Protocolo 12** (sólidos/colisão mudaram): os dois aparelhos atualizam juntos; seed/geografia/save intactos. Detalhe em `docs/ETAPA-2-ESTABILIDADE.md`.

## 2.0.0 — Reforma geral
Animações: pterodáctilo pousado não bate mais asas (causa: clipes Walk/Run dele são voo; pousado usa base de asas dobradas + pernas procedurais), decolagem/planagem/flare de pouso; plesiossauro com 4 nadadeiras defasadas e pescoço que acompanha virada/mergulho; espinossauro pesado em terra e nadando com transição suave; personalidade por espécie nas outras seis. Ambientes/biomas: anciã oca, cogumelos, broto pré-histórico, sub-bosque denso, vento em rajadas, vulcão com basalto/cinza/lava/fumaça/brasas e som próprio, arrebentação na praia, correnteza no rio, estratos no cânion, estalactites na caverna, identidade de névoa/luz por bioma. Dia/noite: ciclo de 90 min reais (dia 60, noite 30), mesmo horário nos dois aparelhos. Clima com rajadas, respingo e relâmpago com repique. Mundo vivo: manada coesa, idle vivo, caça em bando, pássaros/borboletas/caranguejos. Jogabilidade: peso por espécie, sobrevivência recalibrada p/ dia de 60 min. Protocolo continua 11, seed/geografia/save intactos. Detalhe, números e limites em `docs/REFORMA-2-0.md`; capturas em `capturas/antes-2-0/` e `capturas/depois-2-0/`.

## 1.11.1 — HUD limpo, sem coisa em cima de coisa
Reorganização do HUD a partir do print do Gabriel (plesiossauro pescando): painel de estado compacto (espécie/estágio + vida/fome/sede/energia em barras finas; companheiro, lugar/hora/clima, fôlego/crescimento/corpo só ao tocar na setinha; ferimento vira chip de alerta), um aviso por vez com prioridade (peixe ao alcance > aviso temporário > cardume por perto — o toast duplicado de cardume saiu), altitude/profundidade e objetivo numa faixa única embaixo (missão em 1 linha + pista de mistério; evento não urgente só ao tocar para expandir, T-Rex/ninho sempre visíveis), botões secundários (Chamar, Faro, Descansar, 1ª pessoa, Centro, Convidar, Sair) no menu "Mais", primários grandes no canto (Atacar, Comer/Beber, Correr, Pular, Subir/Descer contextual), Mapa/Ajustes no topo. Medido nos mesmos cenários: tela ocupada pelo HUD 47% → 29% nadando com peixe ao alcance (915×412), 63% → 39% em paisagem pequena, zero sobreposições em 7 cenários. Protocolo continua 11, save/mapa intactos. Detalhe em `docs/HUD-1.11.1.md`; capturas em `capturas/hud-antes/` e `capturas/hud-depois/`.

## 1.11.0 — Peixe comestível de verdade + 9 mistérios
Pesca corrigida na causa: cardume de margem em todos os 8 lagos (o espinossauro não alcançava os cardumes do centro fundo — Lago Espelho a 28 m da margem), anel amarelo/verde + aviso "Peixe ao alcance! Toque em ATACAR" + botão pulsando, alcance generoso (horizontal/vertical), Comer/Beber também pesca, 26 cardumes. Mistérios: 9 lugares escondidos (ruínas, esqueleto gigante, gruta de cristais, naufrágio, ninho antigo, altar, arco submerso, árvore oca, círculo de ossos) com descoberta, recompensa única, diário com pistas, mapa só após descobrir, feixe de luz/pássaros de pista e lua cheia que acende os cristais e amplia descoberta/recompensa. Protocolo continua 11, seed/mapa não mudam, save antigo abre. Detalhe em `docs/PEIXE-E-MISTERIOS.md`; capturas em `capturas/qa-1110/`.

## 1.10.0 — Voo, nado, câmera 360°, 1ª pessoa e mapa de 1,84 km
Pterodáctilo voa de verdade (segure Subir p/ decolar/subir, Descer p/ baixar/pousar; Espaço/X no teclado; fôlego limita a subida; colisão com encosta/árvores desliza sem atravessar; teto 235 m). Plesiossauro mergulha com profundidade controlável (Subir/Descer), flutuação neutra, respiração leve sem dano (sem fôlego sobe sozinho), câmera submersa legível e pesca mergulhando. Câmera 360° arrastando, distância por pinch/roda/slider persistida, botão Centro recentraliza (G). Primeira pessoa pelo botão 1ª pessoa (V) ou em Ajustes — andando, voando e nadando; o corpo inteiro some da própria tela. Mapa de 1,6 p/ 1,84 km com 8 lugares novos (Planalto das Samambaias, Cânion Vermelho, Cratera/Cachoeira/Gruta do Véu, Praia dos Ossos, Recife Azul, Ilhotas Gêmeas), 3 lagos/rios novos ligados à rede, fauna 31 e 20 cardumes. **Protocolo 11** (altitude sincroniza): os dois aparelhos precisam atualizar. Seed 20261 mantida, mas a geografia muda; save antigo abre. Detalhe, testes, custo e limites em `docs/VOO-NADO-CAMERA-MAPA.md`; capturas em `capturas/qa-1100/`.

## V6.1 — IA estável
Estados: Idle, Wander, Grazing, Drinking, Resting, Alert, Investigating, Fleeing, Stalking, Chasing, Attacking, Feeding, Recovering, Dead. Percepção: visão (cone, noite, neblina, mata, obstáculos), audição e cheiro. Caça desiste após perseguir demais e recupera fôlego. Pasto só com arbusto disponível. Alvos por ID. A IA roda só no anfitrião.
Limitações: sem A*; herbívoros só comem arbustos; audição de chamadas sem som próprio dos animais; fake-peer não substitui o PeerJS real.
Testes: node test.mjs, test-world.mjs, test-survival.mjs, test-ai.mjs; python3 browser-test.py.

## V6 — Ecossistema (Etapa E)
IA por estados (ai.js) só no anfitrião: visão, audição, cheiro, caça, fuga, manada, carcaças. Desvio local de obstáculos (sem A*). Longe dos jogadores a IA roda simplificada. Testes: node test-ai.mjs

## V5 — Sobrevivência (Etapa D)
Fome, sede, vida, energia, fôlego, crescimento (~40 min até adulto), temperatura e ferimentos (perna, corpo, cabeça, sangramento). Comer/beber: uma porção por toque, a cada 1,5 s. Carcaça acaba, apodrece e encolhe. Estado oficial no anfitrião; salvo no navegador dele por até 6 h (limpar dados apaga). Testes: node test-survival.mjs

# Ilha Bruma 4.0

## Publicar
1. Extraia o zip.
2. Abra app.netlify.com/drop e arraste a pasta `ilha-bruma-v4` (crie um site novo para testar sem apagar a v3.1).
3. Os dois aparelhos precisam da mesma versão. Se já instalaram o app, fechem e abram de novo.

Sem build nem chaves. Serviços gratuitos, como antes: PeerJS Cloud (apresenta os celulares) e jsDelivr (Three.js 0.160 e PeerJS). Sem servidor TURN: algumas redes móveis podem bloquear a conexão. O anfitrião precisa ficar com o jogo aberto.

## Controles novos
- **Mapa** (tecla M): só mostra o que já foi explorado. Toque para fechar.
- **Gráficos**: alterna Baixo / Médio / Alto. Vale só para o seu aparelho.
- **Comer/Beber**: perto de água doce, bebe (o aviso aparece na tela). O mar não mata a sede; água de pântano mata menos.
- Bússola no topo; o triângulo azul aponta para o companheiro.

## Feito na v4 (Etapa C)
- Ilha de 1,2 km gerada por seed: serra (~130 m), pedreiras em degraus, colinas, planície, praias, penhascos ao nordeste, trilhas e clareiras.
- Rios, riachos, cachoeira, três lagos e pântano alagado, com água animada, transparência por profundidade e reflexo do céu.
- Duas cavernas exploráveis.
- 13 tipos de árvore/rocha e 11 de vegetação rasteira, distribuídos por bioma, com instâncias, dois níveis de detalhe e vento.
- Ciclo de dia e noite, sombras recortadas pelas folhas, feixes de luz, névoa por região, vaga-lumes, folhas caindo.
- Sete climas com transição gradual, decididos pelo anfitrião; chuva, poças, relâmpago, trovão e sons sintetizados.
- Colisão com troncos, rochas e paredes; limite de subida e de água funda; corpo inclina com o relevo.
- 15 animais (antes 7), por habitat; só carregam e animam quando estão perto.
- Mapa, bússola, coordenadas, biomas e 10 pontos de referência.

## Mudanças que você pode notar
- A sala salva da v3.1 não é retomada: o mapa é outro.
- O lago mudou de lugar: agora é o Lago Espelho, a sudeste do ninho.
- O bando aumentou, incluindo um segundo T-Rex. Ajuste em `FAUNA`, no arquivo `sim.js`.
- A câmera acompanha o tamanho do personagem (mais perto quando filhote).

## Testes
- `node test.mjs`: regras e protocolo (16).
- `node test-world.mjs`: seed, terreno, biomas, rios, colisões, cavernas, alcance dos marcos, clima e sincronização (21).
- `python3 browser-test.py <pasta do three 0.160>`: dois jogadores no Chromium com PeerJS substituído por `fake-peer.js`.
- Visual: `folha-mundo.jpg`, capturas em Chromium sem GPU, algumas com horário e clima forçados.

## Pendências
**Não testado:** Android, iPhone, GPU real, taxa de quadros, PeerJS real, service worker. Os sons não foram ouvidos. O efeito das poças e o relâmpago não foram conferidos visualmente.
**Limitações conhecidas:**
- O visual é low-poly estilizado, não o realismo de The Isle: Evrima.
- Sem reflexo espelhado do cenário na água (só céu e sol), sem névoa volumétrica nem oclusão de ambiente.
- Árvores distantes aparecem e somem dentro da névoa; no Baixo isso fica mais perceptível.
- Plantas rasteiras não têm colisão; galhos e copas também não.
- Os animais não desviam de obstáculos com inteligência: viram quando batem.
- Cavernas são curtas, sem ramificações; os maiores animais não devem caber bem nelas.
- Clima não altera fome, sede ou visão dos animais.
- D (sobrevivência) e E (ecossistema): núcleo feito, falta validar em aparelho. F a H pendentes.

Se ficar lento no celular: escolha **Baixo**. Se continuar, os números estão em `QUALITY`, no `scenery.js`.

## V7 etapa 1
Câmera, controles por toque, HUD e Ajustes (ui.js, ui.css). Publicar: arraste esta pasta no Netlify. Atualizem os dois aparelhos.

## 1.0 (candidata)
Publicar: em app.netlify.com/drop, arraste a pasta inteira.
Android: abra no Chrome, menu ⋮, Instalar app. iPhone: abra no Safari, Compartilhar, Adicionar à Tela de Início.
Jogar: um cria a sala e toca em Convidar; o outro abre o link e toca em Entrar. O anfitrião precisa ficar com o jogo aberto.
Rede: o PeerJS Cloud (gratuito, sem garantia) faz o encontro e usa os STUN/TURN padrão da biblioteca. Se não conectar, ponham os dois no mesmo Wi-Fi.
Sons são sintetizados pelo jogo; não há arquivos de áudio.

## 1.1
Pastas: js/ (jogo), css/, models/, icons/, testes/, docs/.
Vercel: entre em vercel.com/drop e arraste o zip ou a pasta. Para atualizar, solte a pasta dentro do MESMO projeto no painel (o Drop cria um projeto novo a cada vez).
Tela cheia: Android entra ao começar. iPhone não permite em página: use Adicionar à Tela de Início.
Solo: companheiro bot, seis espécies. Investida = atacar correndo. Faro mostra água e comida. Toque duplo centraliza a câmera.

## 1.2 — Finalização (branch final-release)
Áudio centralizado em js/audio.js (100% sintetizado, sem arquivos): ambiente por
bioma/horário/clima (floresta dia/noite, vento, pássaros, insetos, sapos, água,
cachoeira, caverna com reverberação, chuva, trovão), voz própria por espécie
(curta/longa/alerta/dor/ameaça/chamada/respiração/comer/descanso), passos por
superfície (água/lama/areia/vegetação/caverna/pedra/terra), combate (mordida,
impacto, queda, morte), áudio posicional HRTF com oclusão simplificada e volumes
independentes (geral/ambiente/dinossauros/efeitos/interface) nos Ajustes.
Anéis de chuva na água. Teste novo: node testes/test-audio.mjs.
Ver FINAL_AUDIT.md, FINAL_TEST_REPORT.md e ASSET_LICENSES.md.

## Melhorias Fase 1 — câmera e controles (branch melhorias)
Câmera refeita em js/camera.js (lógica pura testável): giro/zoom com inércia,
colisão com terreno/troncos/pedras (encolhe rápido, volta devagar), distância
por espécie e crescimento, ombro lateral + mira à frente, antecipação do
movimento, FOV abre correndo, zoom por pinça/roda persistido, joystick
suavizado. Teste: node testes/test-camera.mjs.

## Melhorias Fase 2 — visual (branch melhorias)
Paleta viva centralizada em js/palette.js (terreno por bioma, folhagem, céu por
horário, cor por espécie). Céu com amanhecer rosado, meio-dia azul, pôr do sol
laranja/roxo e noite legível; água turquesa com espuma e brilho; grama em
tufos, flores, arbustos com flores, copa com topo claro; arco de pedra,
cristais e círculo de pedras procedurais; dinossauros com tint/brilho próprios
e sombra de contato. Sem modelo/textura externa nova. Teste:
node testes/test-visual.mjs.

## Melhorias Fase 3 — animações (branch melhorias)
Crossfade por par de estados, passo casado com a velocidade real e o tamanho
(timeScale pela duração do clipe), inclinação do corpo nas curvas e no declive,
poeira ao correr/pousar e respingo na água rasa (pool em js/particles.js,
escalado por qualidade), reações de dano (recuo + flash), comer, beber e
descansar com ritmos próprios. Clipe Jump aproveitado: botão Pular ou Espaço
(custa fôlego), arco visual sincronizado pelo estado no multiplayer; animais
pulam de susto ao entrar em fuga. Teste: node testes/test-anim.mjs.

## Melhorias Fase 4 — interface (branch melhorias)
Ícones próprios em SVG inline (js/icons.js) no lugar dos emojis, em HUD, menu
e ajustes. HUD menor e organizado: barras com ícone e cor por atributo,
bússola arredondada, botões de polegar com rótulo, áreas seguras (notch),
retrato e paisagem. Menu inicial novo com a identidade da paleta da Fase 2 e
escolha de dinossauro em 3D: preview girando do modelo real da espécie
(js/preview.js, um modelo por vez, para e libera ao jogar; fallback se o
modelo falhar), nome, dieta, descrição e atributos. Ajustes e mapa com a
mesma identidade; volumes, gráficos, código de sala e saves preservados.
Teste: node testes/test-ui.mjs.

## Melhorias Fase 5 — som (branch melhorias)
Áudio continua 100% sintetizado, sem arquivos. Vozes por espécie com vibrato,
formantes móveis, variação a cada chamada e teto de brilho (sem estridência);
abafamento por distância além da oclusão. Passos em camadas por superfície
(terra/areia/lama/pedra/vegetação/água/caverna) com peso por tamanho.
Ambiente mais rico: três cantos de pássaro, coruja à noite, rajadas nas copas.
Impactos com peso: mordida em três camadas, pouso do pulo, dano recebido,
comer (mastigar/rasgar) e beber (gole) distintos. Música procedural suave
(pentatônica + colchão de acordes, volume próprio "Música" nos Ajustes) que
tensiona com pulso grave e corda tensa quando um predador caça/ataca perto e
relaxa ao sair do perigo. Teste: node testes/test-audio.mjs.

## Melhorias Fase 6 — diversão (branch melhorias)
Objetivos curtos, um de cada vez (js/quests.js, só no anfitrião): explorar
lugares nomeados (marcos, Arco de Pedra, Cristais do Lago), beber, comer ou
caçar conforme a dieta, crescer, encontrar o companheiro e sobreviver à
noite — gerados pela necessidade/estágio, com direção e distância no HUD.
Cumprir recompensa com crescimento, vida e fôlego, celebração com partículas
douradas e fanfarra, e conquistas registradas (preservadas ao renascer).
Eventos periódicos da ilha no estado oficial (iguais nos dois aparelhos):
migração da manada, chuva de frutas (arbustos regeneram rápido), predador
alfa (maior, mais forte e caçador), lua cheia (animais enxergam mais à
noite) e lago generoso (herbívoros rumam ao Lago Espelho e beber lá
revigora), anunciados com banner e linha no HUD com direção/distância/tempo.
Evolução nomeada Filhote → Jovem → Adulto → Ancião, com marco celebrado,
barra de progresso do estágio e "faltam X" no HUD; tamanho, velocidade e
força já crescem com o crescimento. Save antigo sem os campos novos continua
válido; o bot não recebe objetivos. Teste: node testes/test-fun.mjs.

## 1.3.0 — Melhorias (branch melhorias, aguardando merge)
Seis fases sobre a 1.2: (1) câmera com inércia, colisão e zoom por pinça;
(2) visual vivo low-poly, céu por horário, água, flores e marcos;
(3) animações suaves, passo sem deslizar, inclinação, partículas e pulo;
(4) interface com ícones próprios, HUD menor e menu com dinossauro 3D;
(5) som sintetizado melhor e música que tensiona no perigo;
(6) objetivos, recompensas, eventos da ilha e evolução nomeada.
Cache do PWA: bruma-1.3.0. Publicar = merge da branch melhorias na main
(GitHub Pages), com autorização do Gabriel. Ver FINAL_TEST_REPORT.md.

## Melhorias-2 Item 1 — dinossauros legíveis (branch melhorias-2)
Pintura forte por espécie sobre os materiais nomeados dos FBX Quaternius CC0
(js/palette.js: corpo/barriga/destaque/preto por papel, sem textura externa):
raptor laranja com faixas, para azul de crista coral, trike roxo de chifres
ocre, trex ferrugem, stego verde de placas laranja, apato azul-ardósia.
Luz de borda (rim) e marcas procedurais no dorso via onBeforeCompile nos
materiais clonados (um programa só, sem pós-processamento; flash de dano da
Fase 3 continua só no emissive). Olhos escuros brilhantes presos ao osso
Head. Sombra de contato com gradiente radial (clareia/alarga no pulo),
sombra real PCFSoft com caixa mais apertada e normalBias menor. Câmera mais
perto do filhote (desiredDistance base 1.05+L*1.02; zoom do usuário e
colisão da Fase 1 intactos). Teste: node testes/test-dino.mjs.

## Melhorias-2 Item 2 — vegetação modelada (branch melhorias-2)
Capim vira tufo de 12 lâminas curvas modeladas com variação de cor (sem
palitos/placas); flor ganha caule, centro e 6 pétalas em cores vivas (5 por
tufo, mais um botão); arbusto e arbusto comestível são volumes facetados em
5 camadas (base escura → topo claro) com florzinhas/frutas; samambaia cheia
em duas camadas de frondes + brotos; folha larga em roseta arqueada; taboa
com espiga; vitória-régia em discos com flor de pétalas. Atlas procedural
ganhou coluna de cor sólida/gradiente (js/flora.js), sem arquivo externo.
Nada tapa o dinossauro: teto de altura por tipo em js/palette.js (VEG) e
encolhimento suave no shader perto do jogador (atributo shrink, 1,4–6 m;
colado no filhote tudo fica abaixo do olho dele). Continua instanciado nos
mesmos pools/draw calls, contagem por Baixo/Médio/Alto como antes;
distribuição um pouco mais densa em clareira/planície/floresta/mata
(decorativa e determinística — saves, colisão e multiplayer intactos).
Teste: node testes/test-flora.mjs.

## Melhorias-2 Item 3 — mundo (branch melhorias-2)
Árvores e pedras com variantes de silhueta por tipo (js/palette.js
SOLID_VARIANTS, geometrias em js/flora.js): mata guarda-chuva/emergente/
bifurcada, floresta redonda/florida/troncos múltiplos, planície redonda/
cônica/frutífera, palmeira leque/coqueiro carregado, araucária em andares/
guarda-sol, pântano com barba/joelhos de raiz, seca nua/quebrada, cica com
cone, pedra bloco/laje/aglomerado com musgo, pináculo simples/gêmeo.
Cor por bioma (mata escura, planície dourada, serra fria, praia clara) e
escala largura×altura + inclinação leve por instância — posições, colisões
e distribuição existentes intactos (variante sai do tint da seed).
Tronco caído modelado (prato de raízes ou oco com fungos). Ossadas
(costelas, espinha, crânio com órbitas/dentes) e ninhos (galhos
entrelaçados, ovos pintados, penas) procedurais e determinísticos em
js/world.js (props): espalhados fora de trilhas/marcos/cavernas, com
colisão na mesma grade; ossada gigante na Planície dos Gigantes e ninho
junto à Clareira do Ninho como marcos. Água refeita no shader existente:
turquesa no raso → azul fundo, transparência por profundidade, espuma de
borda em duas faixas com renda animada, cintilação, cáustica barata no
raso, estrias na correnteza/cachoeira, pântano turvo (sem reflexo pesado).
Marcos reforçados num draw call só: Arco de Pedra maior (pilares colidem),
cristais maiores na Queda da Bruma, bocas das cavernas, Lago Espelho
(saindo da água) e Coração do Pântano, círculo da Árvore Anciã maior
(Anciã florida, com raízes musgosas), pináculos claros no Pico da Serra,
Penhascos do Norte e Praia Longa, guardiões de pedra na margem do lago.
Nenhum lugar renomeado; mapa/objetivos intactos. Teste:
node testes/test-mundo.mjs.

## Melhorias-2 Item 4 — animações (branch melhorias-2)
Refina a Fase 3 da 1.3.0. Passada medida nos FBX por espécie
(js/pose.js STRIDE: distância por ciclo do Walk/Run, da velocidade do pé
traseiro na fase de apoio) no lugar do fator genérico, que era 1,3–3,2×
maior que o real e fazia o pé deslizar; marcha (Walk/Run) escolhida pela
velocidade real com histerese, porque andar no jogo já é 2–5× a velocidade
autoral do Walk — filhote usa o clipe Run mesmo sem a bandeira correr, e
girar parado mexe as pernas. Crossfade por par de estados com curva suave
(parar correndo derrapa, sair do pulo/ataque é rápido, morrer é o mais
lento), interromper parte do peso atual e a mordida reinicia o slot menos
visível; mordida correndo mantém as pernas da locomoção por baixo do
Attack. Inclinação em curva e declive com suavização independente de fps,
tronco inclina ao arrancar/frear, gigante acompanha o relevo mais devagar.
Pulo com arco que sai/pousa devagar, agachamento no arranque e no pouso,
corpo inclina no ar, poeira/respingo na decolagem e no pouso (estado
jump/jc já sincronizado; colisão e save intactos). Impacto: hitstop de
50–100 ms só no mixer do bicho que morde/apanha (simulação, rede e input
não param), recuo e flash mesmo atacando/pulando, partículas de impacto,
folhas ao comer, respingo ao beber, poeira para trás ao correr e na
derrapagem — tudo no pool existente, escalado por Baixo/Médio/Alto.
Comer/beber/descansar/morrer coerentes (respiração parado e deitado,
poeira ao cair). Teste: node testes/test-anim.mjs.

## Melhorias-2 Item 5 — interface (branch melhorias-2)
Menu inteiro na tela em pé e deitado (390x844, 320x568, 844x390,
568x320 e desktop, sem rolagem): prévia 3D flexível encolhe em tela
baixa em vez de empurrar os botões, espécie|jogar lado a lado em
paisagem, retrato baixo com nome e ação principal na mesma linha;
descrição da espécie com reticências e texto completo no title.
Painel do canto resumido num quadro só: espécie/estágio, progresso e
companheiro, lugar/hora/clima; sala/status só no multiplayer (ou em
problema), coordenadas ficam no mapa; 4 barras principais com % e
3 secundárias menores (somem em paisagem bem baixa p/ não encostar
no joystick). Objetivo quebra em até 2 linhas e evento em 1, com
reticências e setinha só quando corta: tocar expande o texto
completo (title/aria-label também), tocar de novo recolhe. Alvos de
toque >=44px, áreas seguras do notch em menu/HUD/ajustes, bússola e
aviso centrados no espaço livre, objetivo fora dos controles nos
dois sentidos. Medição DOM (getBoundingClientRect) nos 5 tamanhos:
zero elemento fora da tela e zero sobreposição no HUD (menu: só as
setas sobre a prévia, de propósito). Teste: node testes/test-ui.mjs.

## Melhorias-2 Item 6 — som (branch melhorias-2)
Refina a Fase 5 da 1.3.0, continua 100% sintetizado, sem arquivos. Voz
própria por espécie com contorno de tom (alerta sobe, ameaça desce),
rosnado por modulação (fundo no T-Rex, lento no apatossauro), subgrave
com harmônicos fortes p/ presença no alto-falante do celular e teto de
brilho em todas (sem estridência); envelope que sustenta o pico (chamada
curta não some mais). Passo casado com a passada medida da animação
(item 4): 2 pisadas por ciclo no bípede, 4 no quadrúpede, pés alternando
o timbre, peso em escala log (filhote ≠ adulto ≠ gigante) e teto de
passos por quadro (só os mais perto soam). Ambiente vivo: mar na praia,
chuva somando nas copas, pássaros também na clareira, sapos no rio à
noite, eventos (pássaro/coruja/inseto/sapo/goteira) posicionais ao
redor, rajadas de vento/folhas respirando juntas, transições longas de
bioma, trovão com estalo só de perto e ronco abafado na caverna,
neblina abafando o som distante. Impactos com peso do atacante
(mordida/pouso/queda), comer diferente p/ carnívoro (rasgar) e
herbívoro (folha), segundo gole ao beber, coração acelerado com vida
baixa. Música: entrada do perigo com swell grave único, pulso com
harmônico audível, corda tensa suave e nota de resolução ao sair
(entrada ~1 s, saída ~4 s), volume próprio preservado. Mixagem:
compressor + limitador no master, teto de vozes com prioridade p/
dor/ameaça/alerta/chamada, volumes suaves sem estalo. Medição offline
(OfflineAudioContext, não escuta): vozes perto entre -7 e -12 dB de
pico, pior caso (6 chamadas + mordida + chuva + trovão) -3 dB, sem
clipar. Cache do PWA: bruma-1.3.1-item6. Teste:
node testes/test-audio.mjs (73 verificações).

## Melhorias-2 Item 7 — diversão (branch melhorias-2)
Chegada do T-Rex: evento de tensão com rugido distante posicional, pulso
grave de aviso, banner e linha vermelha no HUD com direção/distância ao
vivo. Usa um T-Rex existente longe dos jogadores (ou um morto renascendo
longe, em chão válido) e conduz a aproximação na simulação — investiga de
longe, espreita no meio, caça normal de perto; se todos os T-Rex já estão
perto, o evento não entra (sem spawn injusto). Ninho em perigo: usa os
ninhos do mundo (item 3) perto o bastante para alcançar; 2 raptores rumam
aos ovos (3), segunda onda leve depois, jogador guardando pausa o ataque,
predador que apanha foge, sucesso recompensa com conquista "Guardião do
ninho" e falha não pune. Eventos antigos evoluem: sem repetir o mesmo em
seguida, lua cheia revigora quem descansa, derrubar o alfa (ou o T-Rex do
evento) recompensa; migração/frutas/lago seguem com efeito real. Missões
em cadeia de 7 passos por capítulo (explorar → beber → comer/caçar →
crescer → companheiro → defender → sobreviver à noite), um de cada vez no
HUD resumido ("Missão 3/7"), necessidade urgente interrompe sem avançar a
cadeia, capítulo completo dá bônus e conquista. Crescer de estágio celebra
maior: banner, fanfarra própria, chamada da espécie, três rajadas de
partículas e vibração, registrado em conquista. Tudo no estado oficial do
anfitrião (iguais nos dois aparelhos); snapshot enxugado (a IA interna não
viaja: ~5,1 KB no teste do mundo), save antigo sem os campos novos válido,
bot fora das missões. Teste: node testes/test-fun.mjs (13 verificações).

## 1.4.0 — Melhorias-2 (branch melhorias-2, aguardando merge)
Sete itens sobre a 1.3.0, um commit por item: (1) dinossauros legíveis —
pintura forte por espécie, luz de borda, olhos, sombra de contato e câmera
mais perto do filhote; (2) vegetação modelada — capim em lâminas, flores
com pétalas, arbustos em camadas, samambaias e vitória-régia, sem tapar o
dinossauro; (3) mundo — variantes de árvores/pedras por bioma, ossadas e
ninhos procedurais, água refeita e marcos reforçados; (4) animações —
passada medida por espécie, marcha por velocidade, crossfade suave, pulo
com antecipação/pouso, hitstop e partículas de impacto; (5) interface —
menu inteiro em retrato/paisagem, painel resumido, objetivo/evento
expansível ao toque, alvos de 44px e áreas seguras; (6) som — voz por
espécie com rosnado, passo casado com a animação, ambiente posicional,
música que entra/sai do perigo, compressor e tetos de vozes; (7) diversão
— chegada do T-Rex com rugido e direção, ninho para defender, eventos sem
repetir com recompensas, cadeia de 7 missões por capítulo e celebração ao
crescer. Cache do PWA: bruma-1.4.0. Publicar = merge da branch melhorias-2
na main (GitHub Pages), com autorização do Gabriel — os dois aparelhos
precisam atualizar para a mesma versão. Ver FINAL_TEST_REPORT.md.

## Cinema item 1 — chão procedural (branch visual-cinema)
O terreno deixa de ser cor chapada: cada vértice carrega pesos
[lama, musgo, terra seca, pedra] (js/palette.js groundMix, puro/testável)
por bioma, altura, inclinação, proximidade da água e trilha; o shader do
terreno (js/scenery.js) mistura lama/marrom escuro, musgo, terra
seca/serapilheira (desloca o tom da base), pedra com estratos e grão fino
com uma máscara procedural em canvas (R grão, G manchas, B borrões de
lama, tile sem emenda), amostrada em espaço do mundo em duas escalas.
Margem de lago/rio vira lama, areia molhada escurece sem virar pântano,
encosta expõe pedra, topo perde lama/musgo, trilha é terra batida que
escurece mais na chuva; poças existentes mantidas. Sem arquivo externo,
sem triângulo/draw call novo (só atributo por vértice + 2 amostras).
Teste: node testes/test-cinema.mjs.

## Cinema item 2 — normais procedurais e pegadas (branch visual-cinema)
Mapas de normais gerados em canvas por altura+Sobel (js/flora.js
heightNormal), sem arquivo externo: pele do dinossauro com escamas/rugas
(js/models.js — os FBX não têm UV, então um UV cilíndrico em volta do
corpo é gerado uma vez por espécie, costura na barriga; placas/crista
mais suaves, olho/garra sem normal), casca de árvore e pedra pelo atlas
da vegetação no mesmo layout do atlas de cor (sulcos/fendas no tile da
casca, folha com relevo leve), chão e parede de caverna com normal de
terra/rocha repetida em espaço do mundo. Pegadas: pool instanciado
(1 draw call, 70/130/200 por qualidade) de decalque escuro com normal
própria onde jogador/bot/animais pisam em lama, areia molhada, margem e
trilha (js/palette.js printStrength; grama seca quase não marca, pedra
seca e água funda não marcam), carimbadas no passo/corrida/pouso
existentes, inclinadas pelo relevo e sumindo em 8–16 s. Normal escala
por qualidade: Baixo nem amostra (normalMap sai do material).
Teste: node testes/test-cinema.mjs.

## Cinema item 3 — rugosidade (branch visual-cinema)
Rugosidade por superfície em js/palette.js (SURFACE/roughnessFor, puro/
testável): lama molhada, poça, areia molhada e pele úmida brilham;
pedra seca, tronco, folha e chão seco foscos; garra/olho com brilho
leve, placa/crista no meio. No terreno, o shader calcula o molhado
(lama do item 1 + poça + chuva na terra batida) e soma especular do sol
+ reflexo de céu por fresnel (envMap leve procedural, sem textura de
ambiente); na vegetação/pedra/osso, especular mascarado pelo tile do
atlas e pela saturação (pedra cinza molhada brilha, casca molhada
acetina, folha molhada ganha sheen, tudo seco fosco); nos dinossauros,
shininess/especular do Phong saem da rugosidade do papel e sobem suave
quando o bicho está na água ou na chuva (js/models.js + js/game.js),
voltando a fosco ao secar. Água já tinha fresnel/brilho do sol e segue
como a superfície menos rugosa. Sem pós-processamento nem draw call novo.
Teste: node testes/test-cinema.mjs.

## Cinema item 4 — oclusão de ambiente barata (branch visual-cinema)
Sem SSAO, de propósito: não há pipeline de pós-processamento no jogo e um
passe de tela cheia com profundidade/normais custaria mais que o resto da
cena no celular (e no Alto continuaria pedindo EffectComposer novo). O
contato se resolve assado/instanciado: (1) decalques escuros instanciados
(1 draw call, ~2 triângulos cada, conformados ao relevo, borda irregular)
sob árvores, raízes/joelhos do pântano, pedras, tronco caído e ossada
(elipse comprido), ninho, arbustos e bocas/fundo inicial das cavernas —
raio/força por tipo em js/palette.js (aoFor/AO_KIND), quantidade/alcance
por qualidade (AO_QUALITY: 240/46 m no Baixo, que mantém o mínimo porque
lá não há shadow map; 520/80 m Médio; 900/115 m Alto), montados no refill
existente, custo zero por quadro; (2) AO de vértice assado na cor da
vegetação/pedra (js/flora.js + vertexAO: base encostada no chão e face
virada para baixo escurecem, topo limpo); (3) AO de vértice do terreno
(terrainAO: vale/fenda com vizinhos mais altos escurece, com piso) e da
caverna (fundo e pé da parede mais escuros que a boca); (4) contato do
dinossauro reforçado (núcleo mais escuro, contactAO) e assentado no chão
de verdade ao pular — antes o disco subia junto com o corpo. Aproximação
honesta: não é oclusão calculada da geometria vizinha (não escurece, por
exemplo, o canto entre duas pedras encostadas nem o lado de um tronco
virado para uma parede); é contato + vale + base, que é onde o olho lê
"assentado". Teste: node testes/test-cinema.mjs.

## Cinema item 5 — céu HDRI procedural de fim de tarde (branch visual-cinema)
Sem arquivo HDRI externo: o céu é gradiente de três faixas (zênite/faixa
média/horizonte + rebote do chão abaixo do horizonte, js/palette.js SKY/
skyAt) com sol (disco, halo e espalhamento dourado no azimute perto do
horizonte), nuvens procedurais com borda dourada voltada ao sol e barriga
mais escura, e cirros finos esticados perto do horizonte. O fim de tarde
(≈16h30–18h, goldenAt com pico ~17h10; amanhecer idem) é o momento de
ouro — horizonte e sol esquentam, névoa ganha tom quente — sem travar o
jogo nele: amanhecer/meio-dia/pôr do sol/noite (lua/estrelas) e climas
(nublado acinzenta e mata o dourado, chuva escurece) seguem o ciclo e o
estado oficial. O mesmo gradiente + mancha do sol no azimute certo são
pintados num canvas equirretangular 128×64 (envStops) que vira envMap
leve de chão/vegetação/pedra (intensidade por qualidade, ENV_INTENSITY
0,16/0,28/0,36) e alimenta as cores do hemisfério (céu/chão, rebote
quente ao entardecer); repinta só quando o balde horário/nuvem/chuva muda
(~1,7 s de jogo), custo por quadro zero. Água/poças já refletiam uni.sky
e acompanham o novo gradiente. Aproximação honesta: o envMap é um
gradiente com mancha de sol, não um HDRI capturado — não há reflexo de
árvores/montanhas no ambiente, e o dinossauro não recebe envMap (pele
segue com sol + hemisfério + rim, para não virar espelho do céu).
Teste: node testes/test-cinema.mjs.

## Cinema item 6 — sombras suaves (branch visual-cinema)
PCFSoft já existia (o shadow.radius do three não atua no PCFSoft — a
borda suave vem do kernel dele + texel pequeno, então o ajuste foi de
calibração, js/palette.js SHADOW): Médio mapa 1024 com alcance ±30 m
(texel 5,9 cm; antes ±34 m/6,6 cm), Alto 2048 com ±44 m (4,3 cm; antes
±48 m/4,7 cm), Baixo segue sem shadow map (contato do item 4 ancora).
Bias/normalBias curtos (-0,0002/0,06 Médio, -0,00015/0,045 Alto; antes
-0,0004/0,16, que descolava a sombra do pé do tronco) com a faixa de
profundidade da câmera de sombra apertada (sol a 95 m do alvo, near/far
15/185; antes 120 m e 1/260) para não voltar a acne. A sombra acompanha
o jogador presa à grade de texels no espaço da luz (antes grade de 2 m
no mundo: a sombra pulava ao andar; agora desliza sem tremer). A copa
passa a projetar também sobre tronco/sub-bosque (pools de perto e marcos
recebem sombra; longe/plantas baixas não, por custo) e sobre o
dinossauro (receiveShadow nos modelos, com auto-sombra). Custo: mesmo
mapa de antes, nenhum draw call novo; o passe de sombra desenha os
sólidos de perto dentro do alcance (frustum culling do three) e o
fragmento da vegetação de perto amostra o mapa — medido no QA em
triângulos/draw calls, sem fps de aparelho real (headless é software).
Aproximação honesta: sombra de copa continua sendo a silhueta recortada
das placas de folha (alphaTest no depth material), não sombra volumétrica
de folhagem; e fora do alcance (±30/±44 m) quem ancora é o AO do item 4.
Teste: node testes/test-cinema.mjs.

## Cinema item 7 — reflexo planar barato (branch visual-cinema)
Sem Reflector de propósito: o exemplo do three não está no CDN core e um
plano de reflexão próprio renderizaria a cena 2× — inviável a 30 fps no
celular, mesmo no Alto em resolução baixa. O que entra, honesto:
(1) reflexo REAL do céu procedural — o envMap do item 5 é amostrado na
direção refletida, distorcido pela ondulação, com fresnel forte no
rasante (de cima continua vendo o fundo/areia; pântano turvo abafa) e
caminho de brilho do sol em dois lóbulos; (2) reflexo FALSO de
silhuetas — borrões escuros instanciados (1 draw call, 0/140/260 por
qualidade) na superfície sob árvores, pedras, cristais e guardiões da
margem, esticados para dentro do lago e tremendo/listando com a
ondulação no shader; (3) borrão do próprio dinossauro na água, da cor
do corpo, esticado para a câmera (Médio/Alto). Poça da chuva no chão
ganha o mesmo céu mais forte + brilho do sol. Baixo mantém a água atual
melhorada (reflexo do céu mais fraco, sem borrões). Limitação: o borrão
da margem é estático (aponta para dentro do lago, não segue a câmera) e
não há reflexo geométrico de copa/dino — em água ondulada o olho lê o
borrão como reflexo, mas de perto ele não tem forma. Teste:
node testes/test-cinema.mjs.

## Cinema item 8 — dispersão de luz falsa / SSS (branch visual-cinema)
Translucidez barata no contraluz, sem passe extra: no shader da
vegetação, folha/fronda/capim (não casca, pedra nem osso) acendem por
dentro quando a câmera olha para o sol através da copa — emissivo por
ângulo vista×sol (pow 3, concentrado no eixo do sol) tingido pela cor
da própria folha e pelo sol do horário; no fim de tarde a copa vira
verde-dourado translúcido, de costas para o sol nada muda. No
dinossauro, o mesmo cálculo entra no material vestido (junto do rim):
crista do parassauro e placas do estegossauro (destaque fino, topo do
corpo) transluzem forte, garganta/barriga um pouco, corpo só um
respiro na borda e olho/garra nada — sem virar lâmpada. Força por
espécie/papel em js/palette.js (sssFor), escala por qualidade
(Baixo mantém metade, é só aritmética no fragmento). Aproximação
honesta: não há espalhamento real nem espessura medida — é ângulo +
borda fina (fresnel invertido); folha grossa e fina acendem igual se o
ângulo for o mesmo. Teste: node testes/test-cinema.mjs.

## Cinema item 9 — partículas (branch visual-cinema)
O pool único existente (Points, 240/480/900 por qualidade) ganha peso e
ambiente: cada pisada (cadência da passada medida, item 4 das
melhorias-2) levanta poeira/terra conforme espécie × crescimento ×
velocidade (js/palette.js stepBurst — filhote andando quase nada,
gigante correndo nuvem com teto, sem tapar o dinossauro), sai para
trás e só perto da câmera; em lama, margem e chão encharcado a pisada
espirra lama escura (também no pouso, derrapagem, queda e mordida), na
água rasa respinga como antes. Ambiente vivo no mesmo pool: pólen/
esporos dourados flutuando e balançando na luz (clareira/floresta/
mata/margem/planície, só de dia, anel de 4–15 m ao redor, alfa baixo)
e folhas verdes caindo e balançando perto de árvores (mais com vento,
nascem na copa). Taxas por qualidade em PARTICLES/ambientRates; alfa
por partícula (pólen discreto, lama presente) e entrada/saída suave.
Limitação: partícula continua sendo ponto redondo macio — folha caindo
não tem forma de folha nem gira, só balança; e o pólen não concentra
nos feixes de luz, flutua no ar ao redor. Teste:
node testes/test-cinema.mjs.

## Cinema item 10 — luz volumétrica falsa (branch visual-cinema)
Os feixes antigos (9 planos com textura radial, quase invisíveis) viram
luz volumétrica falsa de verdade no desenho: planos aditivos com
shader próprio (bordas e base desvanecidas, bandas suaves respirando
com o vento), eixo alinhado à direção do sol e normal virada para a
câmera, ancorados em árvores reais perto do jogador (pé do feixe ao
lado do tronco, do lado oposto ao sol; recarrega ao andar 7 m).
Força em js/palette.js (BEAMS/beamStrength): forte na hora de ouro e
no amanhecer dentro da mata/floresta, fraco ao meio-dia e em
clareira/planície, some com nublado, chuva, noite e caverna; cor do
sol do horário (dourado no fim de tarde). Só Médio (7 feixes) e Alto
(11), Baixo desligado; alfa com teto baixo (0,03/plano, calibrado em captura: planos se
somam no contraluz) e profundidade ligada para
nunca tapar caminho nem dinossauro. Sem pós-processamento: no máximo
11 planos de 2 triângulos. Aproximação honesta: não há espalhamento
calculado nem poeira dentro do feixe — é um plano macio por árvore;
de lado ele some (normal virada) e não projeta mancha de luz no chão
além da sombra real já existente. Teste: node testes/test-cinema.mjs.

## Cinema item 11 — desfoque de movimento sutil e barato (branch visual-cinema)
Sem pós-processamento, de propósito: afterimage/blur de tela cheia
pediria render target + passe extra (não há pipeline de pós no jogo)
e em terceira pessoa enjoa fácil. O que entra, tudo proporcional a um
fator de velocidade suavizado (js/palette.js MOTION/motionFactor:
velocidade real ÷ máximo correndo da espécie, teto por qualidade,
andar quase não conta, parado é zero): (1) partículas alongadas na
direção da própria velocidade no shader do pool existente — poeira,
lama e respingo viram riscos atrás das pernas/cauda, com riscos
extras de poeira ao correr; (2) FOV abre proporcional (58→63, mesmo
teto de antes, sem liga/desliga); (3) vinheta radial de velocidade
nas bordas via CSS (--speed no #fx, centro sempre limpo); (4) só no
Alto e só correndo, blur de borda de verdade via backdrop-filter
mascarado em radial (o #fx foi para antes dos painéis no DOM para
não borrar HUD/botões). Baixo/Médio: sem blur nenhum, só alongamento
+ FOV + vinheta com teto menor. Honestidade: NÃO é motion blur real
— cenário, árvores e o corpo do dinossauro não borram; é sensação de
peso/velocidade nas partículas e nas bordas da tela. Teste:
node testes/test-cinema.mjs.

## Cinema item 12 — correção de cor cinematográfica (branch visual-cinema)
Grade calibrado sem passe de pós-processamento (js/palette.js
GRADE/gradeAt, puro/testável; aplicado em js/game.js + js/atmosphere.js
só quando o balde muda): exposição do ACES existente por horário —
meio-dia contido (≈1,07, pele/areia não estouram), hora de ouro e
amanhecer mais abertos e quentes (≈1,13, sol +14% de intensidade
dourada), noite levantada (≈1,28) para continuar legível, chuva/
nublado com um respiro de exposição. Saturação e contraste leves via
filtro CSS no canvas só no Médio (1,07/1,02) e Alto (1,11/1,04),
com empurrão extra no dourado e recuo na chuva/noite; Baixo sem
filtro (custo zero, paleta viva original). Verdes profundos: o
hemisfério recua um pouco ao meio-dia para a sombra não lavar.
Vinheta radial calibrada somada à de velocidade do item 11: fecha um
pouco no dourado, abre à noite para não esmagar as bordas, mais
fechada na caverna. Não lava a paleta das fases anteriores: é
calibragem sobre ela, não LUT novo. Limitação: saturação via filtro
CSS é global (não separa pele de folhagem) e o custo real do filtro
em celular fraco só se mede em aparelho — no Baixo ele nem existe.
Teste: node testes/test-cinema.mjs.

## 1.5.0 — Cinema (branch visual-cinema, aguardando merge)
Doze itens visuais sobre a 1.4.0, um commit por item, tudo procedural
e sem arquivo externo, escalado por Baixo/Médio/Alto com meta de
30 fps: (1) chão procedural com lama/musgo/terra/pedra por bioma;
(2) normais procedurais (pele, casca, pedra, chão) e pegadas na
lama/areia molhada; (3) rugosidade por superfície — molhado brilha,
seco fosco; (4) oclusão de ambiente barata (contato instanciado + AO
de vértice, sem SSAO); (5) céu "HDRI" procedural de fim de tarde com
envMap leve; (6) sombras suaves PCFSoft calibradas; (7) reflexo
planar barato (céu real no envMap + borrão de silhueta, sem
Reflector); (8) dispersão de luz falsa/SSS no contraluz (folha,
crista, placas); (9) partículas com peso, lama, pólen e folhas;
(10) luz volumétrica falsa (feixes aditivos alinhados ao sol, só
Médio/Alto); (11) desfoque de movimento barato (partícula alongada,
FOV proporcional, vinheta de velocidade, blur de borda só no Alto —
não é motion blur real); (12) correção de cor cinematográfica
(exposição ACES por horário, saturação/vinheta calibradas, noite
legível). Cache do PWA: bruma-1.5.0 (nenhum módulo novo: tudo em
palette/atmosphere/particles/game/scenery/flora/models existentes).
Publicar = merge da branch visual-cinema na main (GitHub Pages), com
autorização do Gabriel — os dois aparelhos precisam atualizar para a
mesma versão. Ver FINAL_TEST_REPORT.md.

## 1.6.0 — Legibilidade (branch legibilidade-1.6.0)
Revisão visual em sete tarefas aprovadas uma a uma sobre a 1.5.0, só
apresentação (jogabilidade/rede/IA/mundo intocados): (1) noite,
entardecer e tempestade legíveis — brilho do chão 18,7→58,8 no
entardecer, 31,0→49,0 na noite azulada, 40,7→65,6 na tempestade,
meio-dia intacto; (2) jogador se destaca — terra/trilha
dessaturadas, luz de borda mais larga, câmera mais alta, contorno
reconhecível em tons de cinza nas seis espécies; (3) plantas
pretas corrigidas — a normal das faces traseiras era invertida pelo
normalMap; (4) pólen/vaga-lumes redondos (sprite radial por código)
e flor com caule/pétalas/centro no lugar do icosaedro solto;
(5) HUD compacto expansível, vida/fome/sede sempre visíveis, sem
texto cortado; (6) menu com identidade de bruma (silhuetas SVG,
névoa em camadas, título com contraste 8,8:1) e neblina da manhã
reforçada sem esconder o caminho; (7) mapa com zoom na área
explorada e contorno apagado da costa, sem revelar o não
descoberto. Cache do PWA: bruma-1.6.0. Publicar = merge da branch
legibilidade-1.6.0 na main (GitHub Pages), com autorização do
Gabriel — os dois aparelhos precisam atualizar para a mesma versão.

## 1.7.0 — Tutorial, combate, legado, save solo, desempenho e poses
- **Tutorial** (js/tutorial.js): andar, beber, comer, atacar. Cada passo só
  avança com a ação feita. Botão Pular; rever em Ajustes. Carnívoro ganha uma
  carcaça perto, uma vez.
- **Combate** (js/combat.js): barra de vida no alvo, número de dano (dado e
  recebido), anel de recarga no botão Atacar, botão apagado sem fôlego.
- **Legado** (js/legacy.js, js/legacyui.js): com Ancião (75%) e as 7 missões
  completas, pôr um ovo num ninho recomeça como filhote de qualquer espécie.
  Por geração: +5% de dano e +10% de crescimento (teto de 5 gerações). Sete
  feitos com 3 níveis. Meta final: criar as 6 espécies ("Lenda da Ilha").
- **Save** (js/save.js): solo tem chave própria e não expira; "Continuar solo"
  no menu; "Sair" mantém o progresso; novo jogo pede confirmação. A sala
  multiplayer continua valendo 6 h. Limpar os dados do navegador apaga tudo.
- **Correção**: o anfitrião sozinho na sala ficava sem painel e sem bússola
  (um comentário no meio da linha em game.js engolia o resto dela).
- **Poses** (js/posture.js): comer, beber e deitar pelo esqueleto, com os pés
  no lugar. Antes o modelo inteiro inclinava ou afundava.
- Protocolo 8 e cache bruma-1.7.0: **atualizem os dois aparelhos**.

### Como medir desempenho num aparelho intermediário
1. Publique, instale o app, carregue a bateria e tire do carregador.
2. Entre no jogo, Ajustes → "Medir desempenho (10 min)", e jogue normalmente.
3. No fim, "Copiar ou enviar". Repita em Baixo e em Médio, com o aparelho frio.
4. Anote se esquentou. Temperatura da bateria no Android, com o celular no
   computador (depuração USB): `adb shell dumpsys battery` antes e depois
   (`temperature` vem em décimos de grau).
Referência sugerida: média acima de 30 FPS e queda menor que 15% do primeiro ao
último minuto. A queda da escala de resolução também conta: o jogo a reduz
sozinho para segurar o FPS.

Testes novos: `node testes/test-melhorias3.mjs`.

## 1.8.2 — Auditoria visual e correção das animações (sobre a 1.8.1)
- **Joelhos do IK (js/gait.js)**: o polo saía do joelho atual; com a perna
  esticada o vetor sumia e o joelho dobrava pro lado errado, com tremor
  (tricerátopo, estegossauro e apatossauro invertiam patas andando). Polo
  anatômico estável: cotovelo pra trás, joelho pra frente.
- **Passada por pata**: o ganho único mantinha a assimetria esquerda/direita
  dos FBX. Run do tricerátopo ~2,3 m nas quatro patas (antes uma fazia 2,94 m).
- **Bípede sem IK desnecessário**: sem correção a fazer, o movimento do FBX
  fica intacto.
- **Pé direito dos bípedes no Run** flutuava e nunca encostava (raptor
  0,29 m, parassauro 0,24 m, T-Rex 0,75 m). Apoio suave desce a pata em
  fase de apoio até encostar (0,24 / 0,20 / 0,61 m).
- **Idle e Ataque**: a elevação anti-penetração levantava o corpo inteiro e
  os pés flutuavam. Idle aplica 55%, Ataque 65%; locomoção, morte e pulo
  integrais.
- **Pulo duplo**: o clipe já sobe o corpo 1,0–3,4 m e o arco do jogo somava
  outro tanto. Arco a 45%.
- **Cauda, cabeça e tronco**: movimento secundário por código no ritmo da
  passada, amplitude por espécie, balanço de tronco também no Walk.
- **Diagnóstico** (diagnostico-modelos.html): velocidade, quadro a quadro,
  fase do clipe, esqueleto, articulações, IK liga/desliga, chão
  plano/subida/descida/irregular, filhote/adulto, câmeras. A versão antiga
  nem aplicava o IK.
- FBX originais intactos; multiplayer, saves e câmera preservados.
  Relatório completo em docs/AUDITORIA-ANIMACOES.md.
- Protocolo 9 (o mesmo da 1.8.1) e cache bruma-1.8.2: fechem e reabram o
  app nos **dois aparelhos** para a mesma versão.

## 1.8.3 — World Overhaul: terreno, rios, água, praia e assentamento
- **Rios e margens (js/world.js)**: a margem era uma mistura fraca que mal
  levantava o terreno abaixo do nível — medido antes: margem 0,5–3 m abaixo
  do nível do rio em trechos longos, 16 células de borda suspensa, 20 pontos
  de borda de lago abaixo do nível. Margem agora tem perfil próprio (leito
  nível−0,3 → nível+0,9 em ~6 m, face externa em rampa, dique some na
  foz/pântano, vau da trilha raso), meandro do canal ±9 m → ±4 m alinhando
  leito/margem/linha central, borda de lago com perfil (exceto entrada/saída
  de rio). Depois: margem abaixo do nível 19→0, borda suspensa 16→1, borda
  de lago 20→1, rio seco 0.
- **Praia**: o bioma era ~40% da terra, com praia no meio da mata
  ("Praia Longa" caía em mata a 8,7 m). Faixa de areia estreitada e bioma
  h<1,9: praia 6.311→4.028 células, praia interior 2.169→544, floresta
  costeira de volta.
- **Assentamento**: arbusto pequeno afogado 9→1, tronco caído 14→3 (restam
  árvores de pântano na água rasa, intencionais); profundidade máxima por
  tipo; planta de margem fora de encosta >1; árvore em encosta impossível 0;
  props/arbustos dentro d'água 0.
- **Água menos plástica (js/scenery.js)**: faixa de margem úmida (lama/areia
  molhada entre o nível e +1 m) — terra seca, margem, raso e fundo legíveis.
  Reflexo teto 0,72→0,58, brilho 0,35→0,20. Causa raiz da água leitosa: as
  cores do corpo estavam em sRGB num shader que converte linear→sRGB; agora
  em linear, o pântano lê verde escuro com junco e vitória-régia.
- **Desempenho**: bloco além do fim da névoa não desenha. Custo igual ou
  levemente menor nos três perfis (Médio ~379–401 calls), sem geometria nova.
- **Diagnóstico do mundo** (testes/diagnostico-mundo.mjs): mede terreno,
  água, margens, assentamento, inclinação, spawns, biomas e seed. Testes
  novos: `node testes/test-overhaul.mjs` (seeds 20261/777). Relatório
  completo em docs/AUDITORIA-MUNDO.md.
- **ATENÇÃO — o mapa da mesma seed MUDA em relação à 1.8.2** (a geração foi
  corrigida): a mesma seed continua gerando sempre o mesmo mapa, mas é um
  mapa diferente do da versão anterior. Protocolo 9 e saves intactos; cache
  bruma-1.8.3: fechem e reabram o app nos **dois aparelhos** para a mesma
  versão antes de jogar juntos.

## 1.8.4 — Rabo sem balanço de código e pé sem esticar
- **Cauda**: removido o balanço lateral por código adicionado na 1.8.2
  (pedido do Gabriel após jogar no aparelho: lia feio). A cauda fica só com
  o movimento original do clipe FBX, em todas as espécies. O contrapeso
  leve de cabeça em pitch e o balanço de tronco seguem.
- **Pé esticando (causa raiz)**: o osso do pé é filho da raiz e anda
  sozinho nos clipes; o tornozelo (LowLeg_end) não acompanhava, e a malha
  esticava entre canela e pé — separação pé–tornozelo medida de até 0,95 m
  (raptor) a 4,43 m (apatossauro) no adulto, em Walk e Run, todas as
  espécies. O IK de marcha agora mira no pé e o pé assenta exatamente no
  tornozelo alcançado: separação 0,000 m nas 6 espécies, filhote e adulto,
  Walk e Run; comprimento do osso do pé estável. Alvo fora do alcance da
  perna encurta a passada em vez de alongar o pé (amplitude efetiva ~90%
  da autoral nos bípedes — troca declarada: pé conectado, deslize residual
  pequeno). FBX intactos; mundo, multiplayer, saves e câmera preservados.
- Protocolo 9 (o mesmo) e cache bruma-1.8.4: fechem e reabram o app nos
  **dois aparelhos** para a mesma versão.

## 1.8.5 — Água sem placa fora do rio
- **Placas de água sobre a margem (bug visto no aparelho)**: a lâmina era
  desenhada em quads de 4 m com a profundidade interpolada entre os
  vértices; onde o barranco entre eles subia acima do nível, a interpolação
  passava por cima e desenhava retângulo de água sobre terra e grama, com
  a borda em degraus quadrados. Medido na seed 20261: ≈1.300 m² de água
  desenhada sobre terreno acima do nível (≈190 m² com alfa cheio e terreno
  >0,25 m acima do plano).
- **Correção só de renderização** (`waterQuads` em `js/world.js`, uso em
  `js/scenery.js`): a faixa de margem usa subquads de 2 m — a mesma grade
  e os mesmos triângulos do terreno, então a borda cai exatamente onde o
  terreno cruza o nível; o miolo fundo (>0,4 m) e de nível uniforme segue
  em quad de 4 m. Depois: **0 m²** fora nas seeds 20261, 777 e 424242
  (verificação nova em `testes/test-agua.mjs`). Mapa, seed, protocolo e
  saves intactos; animações da 1.8.4 preservadas. O brilho do sol na
  água também deixou de acender a célula inteira (lia como placa
  retangular clara boiando) e virou ponto redondo.
- **Custo**: quads de água +17% no mapa inteiro (83.344 → 97.856), draw
  calls iguais (1 por bloco); nos pontos de captura do Médio, triângulos
  da cena +≈7–9 mil (≈+7%). Baixo/Médio/Alto sem mudança de perfil.
- Protocolo 9 (o mesmo) e cache bruma-1.8.5: fechem e reabram o app nos
  **dois aparelhos** para a mesma versão.

## 1.9.0 — Três dinossauros novos, rede de água e peixes
- **9 espécies jogáveis**: entram Espinossauro (rios/pântano), Pterodáctilo
  (voa; praia/penhasco) e Plesiossauro (só nada; água funda), carnívoros,
  filhote→adulto, com rig e os 6 clipes criados no Blender a partir dos
  modelos fornecidos pelo Gabriel (sem esqueleto/animação no zip; origem
  registrada em ASSET_LICENSES.md). Menu com prévia 3D das 9, tutorial,
  missões, legado agora com 9 espécies, ovo, companheiro bot e voz
  própria de cada um. Animais no mundo: 20 → 25.
- **Sem olhos-bola em nenhuma espécie**: removido o olho por código
  (esferinhas pretas na cabeça das 9 espécies, pedido do Gabriel) e, nos
  três novos, os olhos/sobrancelhas modelados. Cabeça lisa, como no
  modelo. FBX originais das 6 espécies intactos.
- **Animações próprias**: espinossauro pesado (vela com atraso, mandíbula
  que estala), pterodáctilo pousado de asas dobradas + voo com batida e
  glide + mergulho, plesiossauro remando com as quatro nadadeiras,
  pescoço em S e salto fora da água. Sem balanço de rabo por código e
  pé conectado, como aprovado na 1.8.4.
- **Rede de água conectada**: fozes abertas, Rio das Garças e Córrego do
  Vulcão novos ligando os lagos — mar, 5 lagos e 6 rios numa rede só
  (98,9–99,1% da água navegável); dá para nadar de um lago a outro e
  explorar a ilha inteira pela água. Plesiossauro só nada (não arrasta
  em terra; se encalhar, volta para a água).
- **Peixes**: 16 cardumes (~135 peixes) em rios e lagos; plesiossauro e
  espinossauro pescam atacando perto do cardume (fome +12 a +15, splash
  e som); o selvagem faminto caça sozinho; cardume se repõe em 50–80 s.
- **ATENÇÃO — o mapa da mesma seed MUDA** em relação à 1.8.5 (rios novos
  da rede de água): a mesma seed continua gerando sempre o mesmo mapa,
  mas é um mapa diferente. **Protocolo 10**: os dois aparelhos precisam
  da mesma versão; save antigo abre normalmente. Cache bruma-1.9.0:
  fechem e reabram o app nos **dois aparelhos** antes de jogar juntos.
  Relatório completo em docs/NOVOS-DINOSSAUROS.md.
