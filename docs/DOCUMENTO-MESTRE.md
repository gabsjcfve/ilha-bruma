# Ilha Bruma — Documento Mestre de Desenvolvimento

Para o Muse · a pedido de Gabriel · 29 de dezembro de 2026

Este documento diz o que construir, em que ordem e como não quebrar o que já funciona. A base é a versão 1.11.1 mais a etapa 1 da reforma 2.0. Execute **uma etapa por vez** e pare ao fim de cada uma.

## Regras obrigatórias

### Fluxo de trabalho

- A branch `main` é a versão publicada no GitHub Pages. Nunca faça commit direto nela. Use uma branch por etapa e só junte à `main` depois que Gabriel testar no aparelho e aprovar.
- Antes de codar, informe os arquivos que vai alterar, o motivo, o sistema existente que vai estender e os riscos. Espere o OK.
- Não reescreva módulos inteiros nem crie um segundo sistema para algo que já existe. Faça commits pequenos.
- Não remova funcionalidades, nem para ganhar FPS.

### Regras técnicas do projeto

- HTML e JavaScript puros, sem build e sem chaves. Three.js 0.160 e PeerJS via jsDelivr.
- `js/world.js` é determinístico: use apenas `+ - * /`, `Math.sqrt`, `Math.floor` e `Math.imul`. Nada de `sin`, `cos`, `pow`, `hypot` ou `random` ali, para os dois aparelhos gerarem o mesmo mapa.
- Regras e simulação ficam sem DOM, testáveis no Node. Só o anfitrião simula.
- Se mudar o que trafega na rede, suba a versão do protocolo (`VERSION` em `js/sim.js`, hoje 11) e teste os dois lados.
- Saves não podem quebrar (chaves `bruma-solo` e `bruma-sala4`). Campo novo precisa de valor padrão. Se mudar o terreno, abra um save antigo e confira se ninguém ficou dentro de pedra ou água.
- A cada publicação, suba a versão do cache em `sw.js` e inclua os arquivos novos na lista `CORE`.
- Qualidade gráfica muda só o desenho, nunca o estado do jogo nem as colisões.
- Não altere os arquivos FBX. Corrija animações por código (`gait.js`, `posture.js`, `walk.js`).
- Mantenha o visual low-poly estilizado.

### Testes

- Rode os testes de `testes/` antes e depois. O `test-world.mjs` roda de dentro dessa pasta, e o `test-reforma.mjs` precisa de `npm i --no-save three@0.160.0`.
- Não declare nada como corrigido sem testar.

## Visão

O jogo se apoia em cinco pilares: um mundo que dá vontade de explorar, dinossauros com personalidade, sobrevivência que importa, um ecossistema vivo e um multiplayer que mantém os jogadores juntos. O desafio não deve virar punição.

## O que já existe

Estenda estes sistemas em vez de recriá-los.

| Área | Já tem | Onde começar |
| --- | --- | --- |
| Espécies | 9 dinossauros, voo do pterodáctilo e mergulho do plesiossauro | `models.js`, `pose.js`, `motion.js` |
| Mundo | Ilha de 1,84 km gerada por seed, com rios, lagos, cachoeiras, pântano, cavernas e o Vulcão Adormecido | `world.js`, `scenery.js` |
| Ambiente | Dia de 60 min e noite de 30, 7 climas, vento, folhas caindo, vaga-lumes, bruma, feixes de luz, poeira, respingos e pegadas | `atmosphere.js`, `weather.js`, `particles.js` |
| Sobrevivência | Vida, fome, sede, energia, fôlego, temperatura, ferimentos e 4 estágios (Filhote, Jovem, Adulto, Ancião) | `survival.js` |
| Ecossistema | IA por estados, visão, audição, cheiro, caça em grupo, manadas, territórios, carcaças e peixes | `ai.js`, `sim.js`, `fish.js` |
| Objetivos | 7 missões, eventos (chegada do T-Rex, defesa do ninho), 9 mistérios e Legado (ovo, feitos, linhagem) | `quests.js`, `mysteries.js`, `legacy.js` |
| Ações | Investida (atacar correndo), Faro, Chamar, descanso e pulo | `game.js`, `sim.js` |
| Interface | Mapa de exploração, bússola, tutorial, ajustes de volume, câmera e controles, gráficos Baixo, Médio e Alto | `ui.js`, `map.js`, `tutorial.js` |
| Multiplayer | 2 jogadores, e modo solo com companheiro | `net.js`, `bots.js` |
| Técnico | Saves, vegetação instanciada, LOD no terreno, medidor de FPS com resolução adaptativa e PWA | `save.js`, `scenery.js`, `perf.js`, `sw.js` |

## Essencial

### Etapa 0: base segura

- Subir o conteúdo de `ilha-bruma-2.0-etapa1.zip` para uma branch. Ele traz a caminhada do pterodáctilo (`js/walk.js`) e o ciclo de 90 minutos.
- Testar os dois no celular. A caminhada passou só em teste numérico e ainda não foi vista renderizada.
- Registrar a linha de base: testes, capturas e FPS em cada perfil gráfico.

**Pronto quando:** Gabriel aprovar no aparelho e a linha de base estiver salva em `docs/`.

### Etapa 1: animações

- Plesiossauro: quatro nadadeiras coordenadas, com corpo, cauda e pescoço. Nado lento e rápido, viradas, mergulho, emersão e ataque, sem nada que pareça caminhada.
- Pterodáctilo: corrida, preparação, decolagem e pouso próprios. Asas recolhidas no chão.
- Espinossauro: caminhada pesada, corrida, nado e passagem entre terra e água.
- Demais espécies: corrigir pés deslizando, tremores, corpos flutuando e transições bruscas.

**Pronto quando:** cada espécie tiver captura ou vídeo aprovado andando, correndo, parando e atacando.

### Etapa 2: estabilidade e jogabilidade

- Corrigir colisões, buracos no terreno, água atravessando terra, rios interrompidos e objetos flutuando.
- Ajustar aceleração, frenagem, salto, câmera, combate e hitboxes, com sensação de peso conforme o tamanho, no toque e no teclado.
- Manter posição, animação, ataques, clima e horário iguais nos dois aparelhos.
- Retomar o save sem perder espécie, posição, crescimento, missões, descobertas e ajustes.
- Mostrar mensagem e nova tentativa em erro de carregamento, sem tela preta. A tela inicial exibe o progresso real.

**Pronto quando:** dois celulares reais jogarem 20 minutos sem travar nem dessincronizar.

### Etapa 3: desempenho e gráficos

Vem antes da reforma visual, para haver uma medida de comparação.

- Criar diagnóstico opcional: FPS atual e médio, ping, draw calls, triângulos, animais ativos e qualidade em uso.
- Processar IA e animação em três faixas de distância, sem teleporte nem animal atravessando obstáculo.
- Aplicar busca espacial para os animais (conferir o que `world.nearby` já cobre), pooling e descarte por distância.
- Reduzir o peso dos modelos (cerca de 10 MB), com comparação visual antes e depois.
- Oferecer gráficos personalizados: distância de visão, sombras, vegetação, água, partículas, névoa, resolução, limite de 30, 45 ou 60 FPS e detecção automática.

**Pronto quando:** houver números de antes e depois. Meta proposta: 30 FPS estáveis no Baixo, no celular do Gabriel.

### Etapa 4: mundo visual

- Árvores antigas, caídas, com raízes, de pântano e tropicais. Vegetação conforme bioma e altitude, sem cara de distribuição aleatória.
- Grama e plantas reagindo à passagem. Pegadas melhores, vegetação amassada e ondulações proporcionais ao peso.
- Rios com curvas, margens e correnteza. Cachoeiras e praias com espuma.
- Montanhas, penhascos, cânions e cavernas mais detalhados. Terra, areia, lama, pedras e caminhos naturais.
- Vulcão como região marcante: cratera, rochas, fendas, lava, fumaça e calor.
- Cor, luz, névoa e som próprios para floresta, pântano, vulcão, montanhas, praias, cânions, lagos e cavernas.
- Amanhecer e entardecer graduais, névoa sobre lagos, chuva com poças, relâmpagos e vento.

**Pronto quando:** houver capturas de antes e depois por bioma nos três perfis, dentro da meta de FPS.

### Etapa 5: ecossistema vivo

- Rotina com motivo: comer, beber, descansar em local seguro e explorar.
- Manadas protegem filhotes, predadores caçam com fome, presas fogem ao ouvir perigo e animais investigam sons.
- Territórios perceptíveis, com sinais e aviso antes do ataque.
- Melhor desvio de obstáculos e mais fontes de alimento para herbívoros.
- Pássaros, borboletas, insetos e pequenos animais (conferir antes o que já existe).

**Pronto quando:** `test-ai.mjs` cobrir as regras novas e 10 minutos de observação não mostrarem animal preso ou parado sem motivo.

## Importante

### Etapa 6: crescimento e sobrevivência

- Deixar os 4 estágios claramente diferentes em tamanho, aparência, força e resistência.
- Acrescentar estatísticas, histórico de vida, habilidades desbloqueáveis e cores dentro do natural.
- Equilibrar o multiplayer para o filhote continuar jogável ao lado de um adulto.
- Revisar ferimentos e descanso sem criar obrigações demais.

Cada habilidade tem recarga e limite.

| Espécie | Habilidade |
| --- | --- |
| T-Rex | Mordida devastadora |
| Velociraptor | Agilidade e caça em grupo |
| Tricerátopo | Investida |
| Estegossauro | Defesa com a cauda |
| Apatossauro | Grande resistência |
| Parassauro | Chamado de alerta |
| Pterodáctilo | Voo e reconhecimento |
| Plesiossauro | Mergulho e caça aquática |
| Espinossauro | Caça em ambiente aquático |

**Pronto quando:** filhote e adulto forem distintos na tela e um save antigo mantiver o crescimento.

### Etapa 7: Diário do Explorador, mistérios e eventos

- Diário que registra sozinho o primeiro T-Rex, fósseis, vulcão, cavernas, primeiro mergulho, tempestades e espécies raras, com mapa, imagem, texto e estatísticas. Partir dos mistérios, do mapa e do Legado.
- Fósseis, ossadas gigantes, cavernas secretas, ruínas, ninhos abandonados, trilhas e pinturas.
- Eventos raros: migração, erupção, tempestade forte, predador raro e concentração em lagos.

**Pronto quando:** o diário continuar intacto depois de fechar e reabrir o jogo.

### Etapa 8: menus, controles e acessibilidade

- Menu com Jogar, Multiplayer, Dinossauros, Exploração, Conquistas, Configurações e Créditos, com fundo animado e música. Inventário só se houver itens para guardar.
- Revisar HUD, mapa e seleção de dinossauros.
- Inversão de eixos, opacidade e posição dos botões, sensibilidade de movimento, vibração e corrida automática ou manual.
- Legendas, tamanho do texto, indicador visual de sons, menos movimento de câmera e contraste.

**Pronto quando:** tudo funcionar por toque em tela pequena, sem elementos sobrepostos.

### Etapa 9: som e polimento

- Vozes, passos, ataques, respiração e ambientes menos repetitivos, incluindo rios, praias, cavernas e vulcão.
- Testes finais em Android e iPhone, com PeerJS real e instalação como PWA.

**Pronto quando:** uma partida completa rodar sem erro nos dois sistemas.

## Futuro

Só começar depois de saves e multiplayer estáveis.

- Família: parceiros, ninhos, ovos, proteção e cuidado dos filhotes, a partir do ovo do Legado.
- Multiplayer ampliado: mais de 2 jogadores, grupos, convites, chat, sinais, aliados no mapa, missões cooperativas e histórico.
- Denúncia e bloqueio, obrigatórios antes de abrir salas a desconhecidos.
- Bioma de neve, com rastros próprios.

## O que não fazer

- Adicionar espécies antes de corrigir as animações.
- Usar texturas hiper-realistas.
- Encher a ilha de objetos sem função ou aumentar o mapa só pelo tamanho.
- Aplicar sombra em tempo real em tudo.
- Criar muitos sistemas de sobrevivência obrigatórios.
- Rodar IA completa em todos os animais ao mesmo tempo.
- Implementar reprodução ou economia antes de estabilizar saves e multiplayer.

## Mensagem para abrir cada etapa

> Leia o documento mestre do Ilha Bruma. Execute somente a Etapa N. Antes de alterar o código, liste os arquivos, o que vai mudar e os riscos, e espere meu OK. Trabalhe em uma branch nova, sem tocar na main. Ao terminar, entregue o relatório.

## Relatório de cada etapa

1. O que mudou e em quais arquivos.
2. Testes rodados e resultados.
3. O que não foi testado.
4. Capturas de antes e depois.
5. Riscos, pendências e como desfazer.
