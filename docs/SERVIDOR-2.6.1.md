# Servidor 2.6.1 — jogar de longe, redes diferentes

Causa provável do "não funciona": (1) PeerJS sem config = STUN + TURN compartilhado só UDP 3478; NAT simétrico/CGNAT de operadora e firewall que bloqueia 3478 = convidado nunca conecta. (2) Convidado sem reconexão antes de entrar: peer-unavailable/ICE falho = preso em Conectando. (3) Broker caindo não reabria sala/convite.

Correções em js/game.js: iceConfig() STUN Google x3 + Cloudflare, TURN PeerJS eu/us, Open Relay/Metered gratuito staticauth (80/443 UDP+TCP, TURNS 443) com credencial HMAC do segredo público documentado (openrelayproject.org/metered.ca, 20 GB/mês compartilhado), override localStorage bruma-turn p/ TURN próprio; iceCandidatePoolSize 10; pingInterval broker 3 s; scheduleJoin backoff 1-15 s; watchdog 12 s inclusive pré-jogo; heartbeat ping/pong 1 s (snapshot host já 1 s + 12,5 Hz em jogo); ICE failed/disconnected trata; reopenPeer preserva mundo/net/slot; mensagens claras.

Limites: host é um celular (fechou = sala cai, save 6 h reabre); TURN grátis compartilhado sem garantia; latência de relay maior que direto (ICE prefere direto).
