# Revisão de marcha (branch melhorias/animacao-locomocao)
- Patas dianteiras (Tricerátopo, Estegossauro, Apatossauro): passada era 45% da traseira no Walk; agora ~77% (Run: 85% -> 94-97%). `js/gait.js`.
- Walk e Run misturados agora ficam em fase.
- Velocidade da animação calculada pelo alvo, não pelo resíduo da interpolação. `trackSpeed` em `js/pose.js`.
Pendente: IK de terreno, corrida por espécie, combate, IA, terreno, visual, tutorial, desempenho; multiplayer real e celular não testados.
Atenção: ao publicar, trocar a versão do cache em sw.js.

## 1.8.1
- Passada dianteira/traseira dos quadrúpedes equalizada; pés acompanham o relevo (IK).
- Balanço de corrida por espécie; aceleração, frenagem e curva suaves do jogador local.
- Números de dano aparecem 0,3 s depois do golpe (só visual).
Pendente: transições de ataque/morte, movimento do convidado previsto no anfitrião, IA/companheiro, demais itens de combate, mundo, visual, tutorial, desempenho.
