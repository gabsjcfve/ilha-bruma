# Ilha Bruma

Sobrevivência de dinossauros no navegador — solo (com companheiro bot) ou
multiplayer para duas pessoas por código de sala. PWA instalável, sem build.

**Jogar:** https://gabsjcfve.github.io/ilha-bruma/

Nove espécies (raptor, parassauro, tricerátopo, T-Rex, estegossauro,
apatossauro, espinossauro, pterodáctilo que voa de verdade e plesiossauro
que nada e mergulha), ilha de 1,84 km gerada por seed com lugares nomeados
nas bordas (Planalto das Samambaias, Cânion Vermelho, Cratera do Véu,
Praia dos Ossos, Recife Azul, Ilhotas Gêmeas), câmera 360° com zoom e
primeira pessoa, ecossistema com IA por estados,
fome/sede/crescimento/ferimentos, ciclo dia/noite, sete climas e áudio
100% sintetizado e posicional (ambiente por bioma, voz própria por espécie).

## Rodar local
Sirva a pasta com qualquer servidor estático (ex.: `python3 -m http.server`)
e abra no navegador. Precisa de internet para Three.js/PeerJS via CDN na
primeira vez; depois a PWA guarda em cache.

## Testes
```
node testes/test.mjs          # regras e protocolo (da raiz)
node testes/test-audio.mjs    # sistema de áudio
node testes/test-survival.mjs
node testes/test-ai.mjs
cd testes && node test-world.mjs
node testes/test-melhorias3.mjs  # tutorial, combate, legado, save, medidor
node testes/test-voo-nado-camera.mjs  # voo, nado, câmera, mapa, protocolo 11
node testes/qa-voo-nado.mjs      # QA headless jogando + capturas
```

## Publicar
- **GitHub Pages** (atual): branch `main`, pasta raiz.
- **Netlify**: arraste a pasta em app.netlify.com/drop.
- Os dois aparelhos precisam da mesma versão; se instalaram o app, fechem e
  abram de novo após atualizar.

Documentos: `LEIAME.md` (histórico), `FINAL_AUDIT.md`, `FINAL_TEST_REPORT.md`,
`ASSET_LICENSES.md`.
