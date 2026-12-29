# Auditoria visual e correção das animações — sobre a 1.8.1

Método: `diagnostico-modelos.html` melhorado (espécie/clipe, velocidade,
quadro a quadro, fase, esqueleto, articulações, IK liga/desliga, chão
plano/subida/descida/irregular, filhote/adulto, câmeras) + capturas de
perfil das 6 espécies × 6 clipes em fases do ciclo + medição de ossos
(48 amostras/clipe, IK ligado e desligado) + situações no jogo real
(raptor: parado, andando, correndo, curva, pulo, ataque correndo, parou).
Renderização por software: compara antes/depois, não mede FPS.

## Causa principal encontrada (js/gait.js)

O polo do IK de 2 ossos era tirado do joelho atual. Quando a perna
estica, esse vetor some e o joelho dobra para o lado errado, com tremor.
Medido (sinal do joelho em relação à linha quadril–pé; frente deve ser
negativo/cotovelo para trás, trás positivo/joelho para frente):

- Tricerátopo Walk: dianteiras −0,34..+0,06 e −0,32..+0,32 (viravam);
  traseira direita −0,38..+0,06 (virava). Depois: todas no sinal certo.
- Estegossauro e apatossauro: mesmo padrão, corrigido.
- Tremor da pata dianteira esquerda (aceleração discreta) caiu, ex.
  apatossauro Walk 0,228 → 0,149; tricerátopo 0,099 → 0,056.

Correção: polo anatômico estável (cotovelo para trás, joelho para
frente) nos quadrúpedes, misturado ao polo atual quando ele concorda.
Nos bípedes o polo anatômico virava a perna digitigrada — neles o polo
do clipe é preservado e perna reta sem polo não recebe IK forçado.

## Outros problemas e correções

- **Ganho único para as duas patas dianteiras** mantinha a assimetria
  esquerda/direita dos FBX (ex. tricerátopo Walk dianteiras 1,18 m ×
  1,55 m; traseiras 1,42 × 1,61). Ganho agora é por pata, mirando a
  mesma passada: Run do tricerátopo ficou ~2,3 m nas quatro patas
  (antes traseira direita 2,94 m).
- **IK desnecessário nos bípedes**: ganho 1 e sem relevo, o IK rodava
  todo quadro sem mudar nada. Agora pata sem correção é pulada e o
  movimento do FBX fica intacto.
- **Pé direito dos bípedes flutua no Run** (clipe assimétrico: raptor
  mínimo 0,29 m, parassauro 0,24 m, T-Rex 0,75 m — nunca encosta).
  Apoio suave: pata em fase de apoio perto do chão desce até encostar
  (teto 0,04×comprimento). Mínimos depois: 0,24 / 0,20 / 0,61 m.
  Nos quadrúpedes o apoio foi testado e removido: eles já apoiam e
  plantar só arrastava o dedo e aumentava o tremor.
- **Pés flutuando no Idle e no Ataque**: a elevação anti-penetração
  levantava o corpo inteiro (ataque dos bípedes até ~0,5 m). Idle
  aplica 55% e Ataque 65% da elevação; locomoção, morte e pulo seguem
  integrais para não enterrar no chão.
- **Pulo duplo**: o clipe Jump já sobe o corpo 1,0–3,4 m e o arco do
  jogo somava outro tanto. Arco reduzido a 45%.
- **Cauda e cabeça duras**: os clipes quase não mexem a cauda de lado
  (0,0–0,2 m) e a cabeça vai rígida com o tronco. Movimento secundário
  por código no ritmo da passada, amplitude por espécie (ágil balança
  mais, gigante quase nada), mais balanço de tronco também no Walk
  (45% do Run). FBX intactos.

## Por espécie

- **Velociraptor**: Walk/Run legíveis; joelho esquerdo com sinal
  preservado; pé direito do Run flutuava 0,29 m → 0,24 m. Ataque com
  pés levantando do chão (elevação reduzida). Morte rola de lado
  (clipe original). Pulo alto demais (arco reduzido).
- **Parassauro**: passada longa e joelhos altos no Walk; pé direito do
  Run 0,24 → 0,20 m. Idle com pés subindo até 0,14 m (elevação
  reduzida). Ataque idem.
- **Tricerátopo**: joelhos viravam nos dois pares (corrigido, sinais
  todos certos); assimetria de passada reduzida; Run vira galope com
  corpo inclinando (clipe original). Ataque gira o corpo inteiro
  (clipe de cauda original, não mexido).
- **T-Rex**: o pior apoio — pé direito do Run nunca abaixo de 0,75 m,
  balanço vertical do corpo de ~1 m. Apoio suave baixou para 0,61 m;
  o resto é do clipe. Walk com levantamento de pé de 1,48 m
  (exagerado, original). Ataque avança uma pata 2,95 m (investida do
  clipe).
- **Estegossauro**: joelhos viravam (corrigido); ataque gira o corpo
  90° com a cauda (original); morte tomba de lado com placas para
  baixo (original).
- **Apatossauro**: joelhos viravam e tremor dianteiro era o maior
  (0,228 → 0,149); Run é galope com pescoço baixo — sauropode não
  galopa assim, mas é o clipe do pacote; sem trocar o FBX, fica
  registrado. Ataque gira o corpo (original).

## Ossos e hierarquia

Os 6 modelos têm os mesmos nomes de ossos de perna
(Front/Back UpLeg/LowLeg/Foot + _end), 37 ossos nos bípedes e 39 nos
quadrúpedes; todos os 6 clipes existem nos 6 FBX. IK só é aplicado
onde há correção a fazer.

## Situações

- Parada/lenta/normal/corrida: capturas e medições por fase.
- Aceleração/desaceleração/curva: no jogo (raptor), inclinação e
  marcha por velocidade já existiam; sem defeito novo observado.
- Subida/descida/irregular: medido no diagnóstico (relevo do gait);
  descida tinha penetração de até −0,05 m no tricerátopo/apatossauro
  com o relógio pausado da ferramenta (dt=0 não suavizava o relevo) —
  ferramenta corrigida para aplicar o relevo ao pausar.
- Água rasa: não capturado isolado; o apoio usa a altura do terreno,
  que é o fundo da água rasa no jogo.
- Ataque em movimento: overlay de pernas já existia; captura no jogo
  saiu em Run (clique não disparou ataque no QA por software).
- Filhote: medido (escala 0,45) sem defeito novo além dos do adulto.
- Tricerátopo no jogo real: o QA por software estourou o tempo de
  carga da segunda espécie; coberto pelo diagnóstico, não pelo jogo.

## Pendente / não verificado

- FPS, toque, cor e som no aparelho real; multiplayer em dois
  aparelhos. Julgamento do Gabriel no POCO.
- Galope do apatossauro, giro de corpo no ataque dos quadrúpedes e
  tombamento da morte são dos clipes originais — corrigir de verdade
  pediria clipes novos, fora do escopo sem trocar os FBX.
- Pé direito do T-Rex no Run ainda flutua (0,61 m): o apoio suave tem
  teto para não quebrar a perna; o resto é assimetria do clipe.
