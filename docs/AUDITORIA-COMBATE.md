# Etapas 1 e 2: auditoria e combate
## Corrigido
- Golpe em vários animais: a barra seguia o último da lista, não o alvo atual.
- Novo alvo ignorava obstáculos e direção da câmera.
- Barra sumia com o alvo fora da câmera e podia cobrir o painel em tela estreita.
- Troca de alvo animava a vida a partir do animal anterior.
- Vida podia ficar negativa.
## Já existia (preservado)
Barra atrasada, números de dano, recuo, hitstop, efeitos de acerto.
## Pendente
- Jogador contra jogador não mostra barra nem números (ht usa índice -1).
- Reações por espécie, morte, sons de dor: etapa 3 e 6.
- Etapa 1 cobriu a fundo o combate; mundo, áudio, rede e desempenho não foram auditados.
- Validação visual no navegador e em aparelho.
