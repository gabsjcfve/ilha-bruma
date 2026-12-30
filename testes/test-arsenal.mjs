// 2.6.0: arsenal de dinossauros na sala multiplayer (protocolo 15).
// Da raiz: node testes/test-arsenal.mjs
import a from 'node:assert/strict';
import {createWorld,SWIM_MIN} from '../js/world.js';
import {newW,sim,env,VERSION} from '../js/sim.js';
import {P,action} from '../js/rules.js';
import {arsenalList,swapBlock,swapDino,SWAP_CD} from '../js/arsenal.js';
import {Host,Guest} from '../js/net.js';
import {normalize} from '../js/save.js';
let n=0;const ok=s=>console.log('ok',++n,s),copy=x=>JSON.parse(JSON.stringify(x));
a.equal(VERSION,15,'protocolo 15 (arsenal)');
const world=createWorld(20261),W=newW(world,6); // espinossauro
const p=W.p[0];p.x=0;p.z=-20;p.g=62;p.h=88;p.f=70;p.w=66;p.e=55;p.tint=2;p.abCd=9;
p.mys={found:['ruinas']};p.visited=['lago'];p.ach=['primeiro'];
let lista=arsenalList(p);
a.equal(lista.length,9);a.equal(lista[6].rotulo,'Adulto 62%');a.equal(lista[6].atual,true);
a.equal(lista[8].rotulo,'Novo');a.equal(lista[7].rotulo,'Novo');
ok('grade: 9 especies, atual com estagio, nunca jogada = Novo');

// troca p/ plesiossauro em terra: nasce na agua perto, progresso guardado
let r=swapDino(p,8,world);
a.equal(r.ok,true);a.equal(p.k,8);a.ok(world.depth(p.x,p.z)>=SWIM_MIN,'nadador nasce na agua');
a.equal(p.g,0,'plesiossauro novo nasce filhote');a.equal(p.swapCd,SWAP_CD);
a.deepEqual(p.mys.found,['ruinas'],'descobertas sao do jogador');
a.equal(p.ars[6].g,62);a.equal(p.ars[6].h,88);a.equal(p.ars[8],null);
ok('troca guarda o anterior e nasce no meio certo (agua)');

// cooldown bloqueia; sim decrementa
a.match(swapBlock(p,6),/recarregando/);a.equal(swapDino(p,6,world).ok,false);
p.swapCd=0;p.g=30;p.h=77;p.f=61; // evolui o plesiossauro
r=swapDino(p,6,world);a.equal(r.ok,true);
a.equal(p.g,62,'voltou como deixou: crescimento');a.equal(p.h,88,'vida');
a.equal(p.f,70,'fome');a.equal(p.w,66,'sede');a.equal(p.e,55,'folego');
a.equal(p.tint,2,'cor');a.equal(p.abCd,9,'recarga da habilidade');
a.ok(world.depth(p.x,p.z)<1.2,'terrestre volta p/ margem/terra');
lista=arsenalList(p);a.equal(lista[8].rotulo,'Jovem 30%');
ok('ida e volta preservam progresso de cada dinossauro');

// anti-abuso: combate recente e fome/sede morrendo bloqueiam com motivo
p.swapCd=0;p.combatT=5;a.match(swapBlock(p,0),/combate/);
p.combatT=0;p.f=10;a.match(swapBlock(p,0),/Fome em 10%/);
p.f=80;p.w=15;a.match(swapBlock(p,0),/Sede em 15%/);
p.w=80;a.equal(swapBlock(p,6),'Você já é Espinossauro.');
a.equal(swapBlock(p,0),null);
ok('cooldown/combate/fome/sede bloqueiam com motivo claro');

// terrestre no meio do lago nasce na margem; voador ok em qualquer lugar
p.x=78;p.z=68;p.swapCd=0; // centro do Lago Espelho
r=swapDino(p,0,world);a.equal(r.ok,true);
a.ok(world.depth(p.x,p.z)<.3,'terrestre no lago nasce na margem, profundidade '+world.depth(p.x,p.z).toFixed(2));
p.swapCd=0;r=swapDino(p,7,world);a.equal(r.ok,true);a.equal(p.air,0,'voador nasce pousado');
ok('margem p/ terrestre, voador pousado no mesmo lugar');

// rede: convidado troca pelo anfitriao; snapshot leva arsenal + aviso
const W2=newW(world,0);let t=100000;const now=()=>t;
const host=Host({getW:()=>W2,join:m=>P(m.k),
 action:(pl,x)=>{if(/^swap[0-8]$/.test(x))swapDino(pl,+x[4],world);else action(W2,pl,x,env(world))},
 maxSpeed:()=>10,now});
host.accept('aparelho-a');host.accept('aparelho-b');
const g1=Guest({now}),g2=Guest({now});
host.receive({t:'oi',k:6,name:'Bia'},m=>g1.receive(copy(m)),1);
host.receive({t:'oi',k:1,name:'Caio'},m=>g2.receive(copy(m)),2);
W2.p[1].g=55;g1.act('swap8');host.receive(copy(g1.pending()),null,1);
a.equal(W2.p[1].k,8,'convidado trocou pelo anfitriao');
a.equal(W2.p[1].ars[6].g,55);a.equal(W2.p[1].swapSeq,1);a.equal(W2.p[1].swapTo,8);
a.equal(W2.p[2].k,1,'arsenal do outro jogador independente');
const snap=copy(host.snapshot(2));
a.equal(snap.w.p[1].k,8,'companheiro ve a troca no snapshot');
a.equal(snap.w.p[1].swapTo,8,'aviso X trocou para Y viaja');
ok('3 jogadores: arsenais independentes, troca sincroniza');

// save antigo (sem ars) abre: arsenal nasce do dinossauro atual
const antigo=normalize(copy({W:{...W2,p:W2.p.map(q=>{if(!q)return q;const{ars,swapCd,combatT,swapSeq,...rest}=q;return rest})},
 names:['Gabriel','Bia','Caio']}));
a.ok(antigo.W.p[1].ars.length==9);a.equal(antigo.W.p[1].k,8);
a.equal(arsenalList(antigo.W.p[1])[8].atual,true);
ok('save antigo abre com arsenal do dinossauro atual');

// sim decrementa cooldown da troca
W2.p[1].swapCd=10;sim(W2,world,1,[true,true,true],()=>.5);
a.ok(W2.p[1].swapCd<10&&W2.p[1].swapCd>8.9,'cooldown anda no sim: '+W2.p[1].swapCd);
ok('cooldown de troca decrementa na simulacao');
console.log('ARSENAL OK',n,'verificacoes');
