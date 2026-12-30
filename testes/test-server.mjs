// 2.6.1 servidor: ICE/TURN p/ redes diferentes + reconexao automatica
import fs from 'node:fs';import assert from 'node:assert';
const g=fs.readFileSync(new URL('../js/game.js',import.meta.url),'utf8');
for(const x of ['stun:stun.l.google.com','stun:stun.cloudflare.com','turn:eu-0.turn.peerjs.com','turn:us-0.turn.peerjs.com',
 'turn:staticauth.openrelay.metered.ca:80','turn:staticauth.openrelay.metered.ca:443','turns:staticauth.openrelay.metered.ca:443',
 'iceCandidatePoolSize:10','bruma-turn','scheduleJoin','reopenPeer','peer-unavailable','oniceconnectionstatechange',
 "{t:'ping'}","{t:'pong'}",'pingInterval:3000'])assert(g.includes(x),'falta '+x);
assert(!g.includes('new Peer(h?\'ilhabruma-\'+code:undefined);'),'Peer sem config ICE voltou');
console.log('test-server OK: ICE/STUN/TURN + reconexao + heartbeat');
