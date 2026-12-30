# Servidor 2.6.2 — convidado preso em "Conectando…"

## Diagnóstico com PeerJS real
Broker público real (0.peerjs.com) via relay TCP local, jogo real em abas
headless, log de open/connection/ICE/erros. Sinalização OK: host registra
`ilhabruma-CODIGO`, guest abre, `connect()` chega no host (IN conn).
O guest então repetia `connect()` a cada ~12,5 s: o vigia da 2.6.1
(`Date.now()-max(got,joinAt)>12000 -> join()`) fechava a conexão no meio
da negociação ICE e recomeçava a coleta de candidatos do zero, em loop.
Em rede lenta/outra rede/4G, coleta + alocação TURN passa de 12 s — a
negociação nunca terminava e a tela ficava em "Conectando…".

Limite do ambiente de teste: UDP é bloqueado no sandbox, então o ICE não
fecha aqui (candidatos host gerados, STUN/TURN com erro 701 de rede do
sandbox) e TURN não pôde ser alocado daqui. Broker/sinalização/loop são
reais; o fechamento ICE em rede real é o teste nos aparelhos.

## Correção
- Conectando: espera até 45 s sem interromper; progresso ICE renova o relógio.
- Falha/timeout alterna rota direta <-> só retransmissão TURN
  (`iceTransportPolicy:'relay'`, Peer novo), mensagem de etapa/tentativa.
- ICE enxuto (2 STUN), sem `iceCandidatePoolSize`.
- Dentro do jogo: silêncio de 12 s = queda, retoma o slot (como antes).
- Protocolo 15, save/arsenal/cor/HUD/código intactos. Cache `bruma-2.6.2`.
