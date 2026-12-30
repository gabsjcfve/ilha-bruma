// 2.5.1: sala p/ 3 pessoas — anfitriao + 2 convidados simulados (sem PeerJS).
// Da raiz do projeto: node testes/test-3jogadores.mjs
import a from 'node:assert/strict';
import {Host,Guest,MAX_PLAYERS} from '../js/net.js';
import {createWorld} from '../js/world.js';
import {newW,sim,env,maxSpeed,VERSION} from '../js/sim.js';
import {P,action} from '../js/rules.js';
import {normalize} from '../js/save.js';
let n=0;const ok=s=>console.log('ok',++n,s),copy=x=>JSON.parse(JSON.stringify(x));
a.equal(MAX_PLAYERS,3);a.equal(VERSION,16,'protocolo 16 (arsenal)');

const world=createWorld(20261),W=newW(world,0);
a.equal(W.p.length,3,'mundo nasce com 3 slots');
let t=100000;const now=()=>t;
const host=Host({getW:()=>W,join:m=>P(m.k),action:(p,x)=>action(W,p,x,env(world)),maxSpeed,now});
const g1=Guest({now}),g2=Guest({now});
// lotacao: 2 convidados entram, o 4o aparelho recebe cheio; token volta ao slot
a.equal(host.accept('aparelho-a'),1);a.equal(host.accept('aparelho-b'),2);
a.equal(host.accept('aparelho-c'),false,'4a pessoa nao cabe');
a.equal(host.accept('aparelho-a'),1,'reconexao volta p/ o proprio slot');
ok('lotacao de 3 e slot reservado por aparelho');

let ok1,ok2;
host.receive({t:'oi',k:1,name:'Bia'},m=>ok1=g1.receive(copy(m)),1);
host.receive({t:'oi',k:3,name:'Caio'},m=>ok2=g2.receive(copy(m)),2);
a.equal(ok1.me,1);a.equal(ok2.me,2);a.equal(ok1.v,16);a.equal(g1.me,1);a.equal(g2.me,2);
a.equal(W.p[1].k,1);a.equal(W.p[2].k,3);
ok('dois convidados entram, cada um no seu slot/especie');

// movimento independente: um anda, o outro nao e afetado; teleporte recusado
W.p[1].x=0;W.p[1].z=0;W.p[2].x=50;W.p[2].z=50;
t+=500;host.receive({...g1.move(W.p[1]),x:2,z:0},null,1);
t+=500;host.receive({...g2.move(W.p[2]),x:52,z:50},null,2);
a.equal(W.p[1].x,2);a.equal(W.p[2].x,52);
t+=100;host.receive({...g1.move(W.p[1]),x:500,z:0},null,1);
a.equal(W.p[1].x,2,'teleporte do convidado 1 recusado');a.equal(W.p[2].x,52);
ok('movimento dos dois sincroniza sem se misturar');

// acoes dos dois executam no anfitriao; ack e por convidado
W.p[1].g=60;W.p[2].g=60;W.p[1].e=100;W.p[2].e=100;
g1.act('abil');host.receive(copy(g1.pending()),null,1);
a.equal(W.p[1].abSeq,1,'habilidade do convidado 1 executou');
const snap1=copy(host.snapshot()),snap2=snap1; // 2.7.0 snapshot unico, ack por slot
a.equal(snap1.w.p.length,3);a(snap1.w.p[1]&&snap1.w.p[2],'snapshot leva os 3 jogadores');
a.equal(snap1.ack[1]>0,true);a.equal(snap1.ack[2],0,'ack do convidado 2 nao confirma acao do 1');
g1.receive(snap1);a.equal(g1.q.length,0,'fila do 1 limpa com o ack dele');
g2.act('call');const pend2=copy(g2.pending());
g2.receive(copy(host.snapshot()));a.equal(g2.q.length,1,'fila do 2 nao limpa com ack alheio');
host.receive(pend2,null,2);g2.receive(copy(host.snapshot()));
a.equal(g2.q.length,0);
a.equal(snap1.w.time,snap2.w.time,'mesmo horario p/ os dois');
ok('acoes/habilidade dos dois + ack por convidado');

// sim: online por slot; saida de um nao derruba o outro; buddy = qualquer humano
W.p[0].x=0;W.p[0].z=0;W.p[1].x=200;W.p[1].z=200;W.p[2].x=8;W.p[2].z=0;
W.p[0].g=10; // filhote junto do convidado 2
sim(W,world,.1,[true,true,true],()=>.5);
a.equal(W.p[0].buddy,1,'filhote ganha bonus junto do 3o jogador');
a.equal(W.p[2].off,false);
host.bye(1);
a.equal(host.online(1),false);a.equal(host.online(2),true);a.equal(host.online(),true);
sim(W,world,.1,[true,host.online(1),host.online(2)],()=>.5);
a.equal(W.p[1].off,true,'quem saiu fica fora da simulacao');
a.equal(W.p[2].off,false,'o outro continua jogando');
ok('saida de um nao derruba os outros; bonus de filhote com qualquer humano');

// save antigo (2 jogadores) abre e ganha o 3o slot + nomes/tokens
const antigo=normalize(copy({W:{...W,p:W.p.slice(0,2)},names:['Gabriel','Sarah'],
 tokens:[null,'aparelho-a',null],dones:[0,7,0]}));
a.equal(antigo.W.p.length,3);a.equal(antigo.W.p[2],null);
a.equal(antigo.names.length,3);a.equal(antigo.names[1],'Sarah');
const host2=Host({getW:()=>antigo.W,join:m=>P(m.k),action:()=>{},maxSpeed,
 tokens:antigo.tokens,dones:antigo.dones,now});
a.equal(host2.accept('aparelho-a'),1,'save antigo: Sarah volta ao slot dela');
a.equal(host2.accept('aparelho-novo'),2,'terceira pessoa entra na sala antiga');
a.equal(host2.snapshot().ack[1],7,'ack salvo preservado');
ok('save antigo de 2 jogadores abre p/ 3');
console.log('3JOGADORES OK',n,'verificacoes');
