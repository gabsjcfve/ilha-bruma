# Servidor 2.7.0 — online refeito do zero (relay WSS, sem P2P)

Pedido do Gabriel (30/12/2026): o online não funcionava de jeito nenhum —
nem Wi-Fi, nem dados, nem mesma rede, nem outra rede. Refazer tudo do zero,
seguro, bom, estável e rápido p/ 3 pessoas.

## Causa do P2P morto

O transporte antigo era WebRTC direto entre celulares (PeerJS + ICE/STUN/
TURN). Nos aparelhos/redes do Gabriel a negociação nunca fechava: NAT de
operadora, firewall e as rotas de retransmissão gratuitas não deram conta.
Duas correções (2.6.1/2.6.2) não resolveram no aparelho real. P2P foi
abandonado como transporte.

## Arquitetura nova

- **Relay por WebSocket seguro (WSS)**: todo mundo abre uma conexão de
  saída p/ um broker MQTT público — igual abrir um site HTTPS. Não há
  NAT, ICE nem porta de entrada: funciona em Wi-Fi, 4G, mesma rede ou
  outra cidade.
- **Brokers gratuitos, sem chave/cartão**: EMQX global
  (`wss://broker.emqx.io:8084/mqtt`) e EMQX CN
  (`wss://broker-cn.emqx.io:8084/mqtt`), testados com conexão real em
  30/12/2026 (HiveMQ, Mosquitto e Eclipse não responderam do ambiente de
  teste). O anfitrião fica nos **dois** ao mesmo tempo; o convidado usa um
  e **troca sozinho** se não entrar em 20 s (reenviando o "oi" a cada 5 s).
- **Anfitrião autoritativo** (igual antes): convidados mandam comandos
  (tópico `up`), anfitrião simula e manda o estado (tópico `down`, um
  snapshot único p/ os dois, ack por slot). Mensagem endereçada
  (ok/pong/cheio) vai em tópico próprio do convidado.
- **Cliente MQTT 3.1.1 mínimo próprio** (`js/relay.js`, sem biblioteca
  nova): CONNECT, SUBSCRIBE, PUBLISH QoS0/QoS1, PUBACK, PINGREQ,
  reconexão automática com espera crescente e reassinatura.
- **Tráfego enxuto**: snapshot 8,5 KB JSON → números arredondados →
  deflate ≈ **1,2 KB**, 8×/s só no broker que cada convidado usa;
  mensagem pequena vai sem compressão; snapshot velho na fila é
  descartado; controle fura a fila. Sem compressão no aparelho, cai p/
  4×/s. Movimento do convidado 8×/s, ações QoS1.
- **Segurança/validação**: tópico da sala é o **hash SHA-256 do código**
  (o código nunca vai no tópico; não dá p/ enumerar salas), código de 6
  caracteres aleatório forte, envelope validado antes de aplicar (versão
  do protocolo, tipo conhecido, tamanho ≤ 64 KB, formato), espécie do
  "oi" conferida, slot só existe depois do "oi", movimento/ações já eram
  validados pelo anfitrião (crédito de velocidade, lista de ações).
- **Reconexão**: caiu, volta sozinho p/ o mesmo slot/dinossauro (token do
  aparelho) com estado ressincronizado; heartbeat ping/pong 1×/s, latência
  no diagnóstico; mensagens de etapa na tela.
- **Protocolo 16** (transporte novo): todos fecham/reabrem juntos.
  Solo/save/arsenal/cor/HUD/código grande na tela intactos. PeerJS saiu
  do `index.html`.

## Prova (antes de publicar)

- Brokers testados com conexão real (Node): EMQX global e CN entregaram
  50/50 mensagens de 1,2 KB a 10 Hz; latência de ida medida 87–176 ms
  através do proxy do ambiente de teste.
- QA 3 abas do jogo real (`testes/qa-server.mjs`) contra o broker real
  (ponte local só porque o proxy do sandbox bloqueia WSS:8084 p/ o
  Chromium; no celular é direto): anfitrião criou a sala nos 2 brokers,
  2 convidados entraram pelo código, nomes/espécies/clima/movimento
  sincronizados nos 3, convidado derrubado voltou sozinho p/ o slot 2,
  uma saiu e os outros seguiram — **zero erros**. Ping no QA ficou alto
  (2,1–4,6 s) por CPU compartilhada das 3 abas em renderização por
  software + ponte + proxy; não é a latência esperada no celular.
- Suíte de testes verde + `test-server.mjs` novo (codec MQTT, envelope,
  compressão, tópico-hash, ausência de P2P).

## Limites honestos

- Broker público gratuito não tem SLA e pode oscilar; por isso há dois,
  com troca automática. Quem souber o tópico (hash do código) pode ler o
  tráfego da sala — não compartilhe o código com estranhos.
- O anfitrião continua sendo um celular: se ele fechar o jogo, a sala cai
  (save de 6 h reabre). Latência é a do relay (ida e volta pelo broker),
  maior que conexão direta quando ela funcionava — em troca, conecta.
- Não testado em 3 celulares reais/redes reais; esse é o teste do Gabriel
  agora: os três fecham e reabrem o app, um cria a sala, os outros entram
  pelo código, de qualquer rede.
