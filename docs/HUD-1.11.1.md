# HUD limpo — 1.11.1

Pedido do Gabriel jogando a 1.11.0 (print do plesiossauro filhote pescando,
Mistérios 1/9): "Organize o hud, pra não ficar coisas encima de coisa, não
poluir a tela e nem atrapalhar a jogabilidade. Ajuste o hud de maneira
inteligente!"

## Problemas medidos no print / reprodução (915×412)

- Toast "Cardume por perto!" sobre o painel; prompt verde "Peixe ao alcance"
  duplicando a mesma informação; caixa Missão/Evento/Mistérios sobre o aviso
  "Na superfície · segure Descer" (texto cortado).
- Painel de estado 196×243 px (o "flash" automático de detalhe reabria o
  painel inteiro a cada mudança de energia/fôlego/corpo/crescimento).
- 14 botões visíveis; HUD ocupando **47,1%** da tela nadando com peixe ao
  alcance e **63%** em paisagem pequena (740×360), com sobreposições
  medidas automaticamente (`capturas/hud-antes/medicao.json`).

## Novo desenho

- **Painel compacto**: espécie/estágio + vida/fome/sede/energia em barras
  finas com ícone e % pequeno, sempre visíveis. Detalhe (progresso,
  companheiro, lugar/hora/clima, sala, fôlego/crescimento/corpo) só ao
  tocar na setinha — sem flash automático. Ferimento/sangramento/fôlego
  baixo viram chip de alerta; problema de conexão continua visível.
- **Um aviso por vez** (`#notice`): prioridade peixe ao alcance > aviso
  temporário > cardume por perto. O toast duplicado "Cardume por perto!"
  foi removido; o prompt "Cardume a X m" cumpre esse papel.
- **Faixa inferior única** (`#bottom`): chip de altitude/profundidade sobre
  o objetivo, sem sobrepor. Objetivo compacto: missão em 1 linha + pista
  de mistério; evento não urgente só ao tocar para expandir (T-Rex e
  ninho em perigo sempre visíveis). Texto completo no toque/title/aria.
- **Botões**: primários grandes no canto do polegar (Atacar largo,
  Comer/Beber, Correr, Pular, Subir/Descer só p/ voador/nadador, alvos
  ≥44 px); secundários (Chamar, Faro, Descansar, 1ª pessoa, Centro,
  Convidar, Sair) no menu **Mais**, que fecha ao escolher; Mapa e
  Ajustes sozinhos no topo direito. Joystick menor e mais transparente.
- Áreas seguras (notch) mantidas; centro da tela livre; tutorial esconde
  aviso/faixa e continua destacando joystick/Comer/Atacar (primários).

## Medição antes → depois (mesmos cenários, `testes/capturas-hud1111.mjs`)

| cenário | antes | depois | sobreposições depois |
|---|---|---|---|
| nadando, peixe ao alcance 915×412 | 47,1% | **28,7%** | 0 |
| voando 915×412 | 34,6% | 27,2% | 0 |
| andando em terra 915×412 | 32,2% | 24,9% | 0 |
| noite 915×412 | 35,2% | 25,1% | 0 |
| retrato 390×844 | 50,0% | 35,4% | 0 |
| paisagem pequena 740×360 | 63,0% | 38,7% | 0 |
| retrato pequeno 360×640 | 55,8% | 38,1% | 0 |

Botões visíveis: 14 → 9 (voador/nadador) ou 7 (terra). Painel no cenário
do print: 196×243 → 178×163 (com chip de ferimento); sem ferimento
178×124. Capturas em `capturas/hud-antes/` e `capturas/hud-depois/`
(inclui menu Mais aberto e painel/objetivo expandidos).

## Verificação

- `testes/qa-hud1111.mjs`: menu Mais abre dentro da tela, escolher
  1ª pessoa fecha o menu, painel/objetivo expandem (evento aparece),
  pesca pelo botão Atacar real (fome 40 → 54), zero erros de página.
- Suíte de testes do repositório verde; `test-ui` ganhou invariantes do
  novo HUD (aviso único, menu Mais, evento só expandido).
- Protocolo continua 11; save, mapa e seed intactos; cache `bruma-1.11.1`.

## Limites honestos

- Não testado em aparelho real (toque/FPS/som/multiplayer) — julgamento
  do Gabriel no celular.
- Menu "Mais" aberto cobre parte da direita enquanto aberto (transiente,
  fecha ao escolher); painel/objetivo expandidos ocupam mais tela por
  escolha do jogador.
- Título do painel pode quebrar em 2 linhas com espécies de nome longo.
