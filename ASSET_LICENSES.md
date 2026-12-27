# Licenças dos recursos — Ilha Bruma

## Modelos 3D (models/*.fbx)
- Velociraptor, Parasaurolophus, Triceratops, Trex, Stegosaurus, Apatosaurus:
  **LowPoly Models by @Quaternius — CC0 1.0 Universal (domínio público)**.
  Arquivo de licença original em `models/License.txt`. Redistribuição permitida.

## Áudio
- **100% sintetizado em tempo de execução** (`js/audio.js`, WebAudio): ambiente,
  vocalizações por espécie, passos, combate, interface e reverberação de caverna
  são gerados por código (osciladores, ruído moldado por filtros, formantes).
- Nenhum arquivo de áudio, nenhuma amostra externa, nada extraído de jogos comerciais.
- Sem custo, sem download extra, funciona offline na PWA.

## Texturas e geometria do mundo
- Procedurais, geradas pelo próprio código (`js/flora.js`, `js/scenery.js`,
  `js/world.js`, `js/atmosphere.js`): atlas de vegetação em canvas, terreno por
  seed, céu/água em shader. Nenhum arquivo externo.

## Ícones e capturas
- `icons/` e `docs/`: criados para o projeto.

## Bibliotecas (CDN jsDelivr)
- Three.js 0.160 — MIT.
- PeerJS 1.5.4 — MIT. PeerJS Cloud (gratuito) só apresenta os dois aparelhos;
  a partida é ponto a ponto entre os jogadores.

## Código do jogo
- Código próprio do projeto Ilha Bruma. Sem chaves, sem serviços pagos.
