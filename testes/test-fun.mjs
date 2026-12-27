// Fase 6 (diversão): objetivos, recompensas, eventos, evolução e save antigo.
import assert from 'node:assert/strict';
import {createWorld} from '../js/world.js';
import {P,action} from '../js/rules.js';
import {newW,sim,env} from '../js/sim.js';
import {nextObjective,stepQuests,stepEvent,startEvent,eventInfo,fillQuests,EVENTS,PLACES,CHAIN} from '../js/quests.js';
import {STAGES,stage,stageProgress} from '../js/survival.js';
import {decide} from '../js/ai.js';
import {Host} from '../js/net.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const world=createWorld();let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
// geração conforme necessidade e dieta
{const W=newW(world,0,rnd),p=W.p[0];p.w=30;
assert.equal(nextObjective(W,p,rnd).kind,'drink');p.w=90;p.f=30;
assert.equal(nextObjective(W,p,rnd).kind,'hunt'); // raptor carnívoro
const W2=newW(world,1,rnd),h=W2.p[0];h.w=90;h.f=30;
assert.equal(nextObjective(W2,h,rnd).kind,'eat'); // parassauro herbívoro
h.f=90;h.qn=0;const ex=nextObjective(W2,h,rnd);
assert.equal(ex.kind,'explore');assert.ok(PLACES.some(l=>ex.text==l.n));
assert.ok(Math.hypot(ex.x-h.x,ex.z-h.z)>70,'explorar manda para longe');ok('objetivo por sede/fome/dieta e exploração distante')}
// cumprir explorar: recompensa, conquista, próximo objetivo, lugar visitado
{const W=newW(world,0,rnd),p=W.p[0];p.f=p.w=90;p.g=10;const h0=p.h=60,e0=p.e=50;
p.q={kind:'explore',text:'Lago Espelho',x:78,z:68};
p.x=80;p.z=70;stepQuests(W,world,.1,rnd);
assert.equal(p.qn,1);assert.equal(p.qc,1);assert.ok(p.g>10&&p.h>h0&&p.e>e0,'recompensa concreta');
assert.ok(p.ach.includes('Primeiro objetivo'));assert.ok(p.visited.includes('Lago Espelho'));
assert.ok(p.q&&p.q.kind,'já vem o próximo objetivo');ok('cumprir objetivo recompensa e encadeia o próximo')}
// beber/comer/crescer/companheiro/noite concluem pelas regras reais
{const W=newW(world,1,rnd),p=W.p[0];p.q={kind:'drink',text:'Beba',base:40};p.w=65;
stepQuests(W,world,.1,rnd);assert.equal(p.qn,1);
p.q={kind:'grow',text:'Cresça',need:p.g+2};p.g+=2.5;stepQuests(W,world,.1,rnd);assert.equal(p.qn,2);
W.p[1]=Object.assign(P(1),{x:p.x+5,z:p.z});p.q={kind:'companion',text:'Encontre'};
stepQuests(W,world,.1,rnd);assert.equal(p.qn,3);
W.time=.9;p.q={kind:'night',text:'Sobreviva',saw:0};stepQuests(W,world,.1,rnd);
assert.equal(p.qn,3,'noite ainda não acabou');W.time=.3;stepQuests(W,world,.1,rnd);
assert.equal(p.qn,4);ok('beber, crescer, companheiro e sobreviver à noite')}
// evolução nomeada com celebração e progresso de estágio
{assert.deepEqual(STAGES,['Filhote','Jovem','Adulto','Ancião']);
assert.equal(stage(0),0);assert.equal(stage(25),1);assert.equal(stage(50),2);assert.equal(stage(75),3);
assert.ok(Math.abs(stageProgress(37.5)-.5)<.01);assert.equal(stageProgress(100),1);
const W=newW(world,3,rnd),p=W.p[0];p.g=49;p.qseen=1;p.f=p.w=90;p.q={kind:'grow',text:'Cresça',need:60};
p.g=51;stepQuests(W,world,.1,rnd);
assert.equal(p.qseen,2);assert.ok(p.qmsg.includes('Adulto'));assert.ok(p.ach.includes('Virou Adulto'));
assert.equal(p.en,100);ok('evolução Filhote→Jovem→Adulto→Ancião celebrada')}
// eventos: começam, têm efeito real, terminam e limpam
{const W=newW(world,0,rnd);W.ev.next=0;W.time=.3;stepEvent(W,.1,rnd);
const ev=eventInfo(W);assert.ok(ev&&EVENTS[ev.k]&&ev.t>0,'evento anunciado com duração');
if(ev.k=='migracao'||ev.k=='lago'){const h=W.a.find(a=>a.h>0&&a.k==5);h.hu=h.th=0;decide(W,world,h,[h],rnd);
assert.equal(h.s,'Wander');assert.ok(Math.hypot(h.to.x-ev.x,h.to.z-ev.z)<60,'herbívoro ruma ao evento')}
if(ev.k=='alfa')assert.ok(W.a.some(a=>a.alfa),'alfa marcado');
W.ev.t=.01;stepEvent(W,.1,rnd);assert.equal(eventInfo(W),null);
assert.ok(!W.a.some(a=>a.alfa),'efeitos limpos no fim');assert.ok(W.ev.next>0);
ok('evento começa, age na simulação e termina limpo')}
// efeitos específicos: frutas regeneram arbusto, lago revigora ao beber
{const W=newW(world,1,rnd);W.b[0]=10;W.ev={k:'frutas',t:60,next:0,id:1,x:4,z:-20};
stepEvent(W,2,rnd);assert.ok(W.b[0]>=15,'arbusto regenera rápido no evento');
const p=W.p[0];p.x=78;p.z=68;p.w=50;p.h=60;p.kind='drink';p.act=1;
W.ev={k:'lago',t:60,next:0,id:2,x:78,z:68};stepEvent(W,.1,rnd);
assert.ok(p.w>=70&&p.h>60,'beber no Lago generoso revigora');ok('efeitos de frutas e lago')}
// save antigo sem campos novos + sim completa sem quebrar; bot sem objetivo
{const W=newW(world,0,rnd);delete W.ev;
for(const p of W.p)if(p){delete p.q;delete p.qn;delete p.qc;delete p.qs;delete p.qch;delete p.evo;delete p.ach;delete p.visited;delete p.qseen}
W.p[1]=Object.assign(P(0),{bot:1,x:10,z:-20});
for(let i=0;i<50;i++)sim(W,world,.1,true,rnd);
assert.ok(W.p[0].q,'objetivo nasce em save antigo');assert.ok(W.ev,'evento nasce em save antigo');
assert.equal(W.p[1].q,null,'bot não recebe objetivo');
const cheio=JSON.stringify(W);assert.ok(cheio.length<30000,'estado continua leve: '+cheio.length);
ok('save antigo válido, bot fora dos objetivos, estado leve')}
// renascer preserva conquistas e contagem
{const W=newW(world,0,rnd),p=W.p[0];p.h=0;p.qn=5;p.ach=['Explorador'];p.visited=['Lago Espelho'];
action(W,p,'use',env(world));
assert.ok(p.h>0&&p.qn==5&&p.ach.includes('Explorador')&&p.visited.length==1);
ok('renascer preserva conquistas')}
// ---- item 7: cadeia de missões em sequência, um passo de cada vez ----
{assert.deepEqual(CHAIN,['explore','drink','eat','grow','companion','defend','night']);
const W=newW(world,1,rnd),p=W.p[0];p.f=p.w=90;p.g=10;
p.w=30;const urg=nextObjective(W,p,rnd);assert.equal(urg.kind,'drink');assert.ok(!urg.chain);
p.w=90;p.q=nextObjective(W,p,rnd);
assert.equal(p.q.chain,1);assert.equal(p.qs,0);
for(let step=0;step<7;step++){const q=p.q;assert.equal(p.qs,step,'passo '+(step+1));
if(q.kind=='explore'){p.x=q.x;p.z=q.z}
else if(q.kind=='drink')p.w=95;
else if(q.kind=='eat'||q.kind=='hunt')p.f=95;
else if(q.kind=='grow')p.g=q.need+1;
else if(q.kind=='companion'){W.p[1]=Object.assign(P(1),{x:p.x+4,z:p.z})}
else if(q.kind=='defend'){W.ev={k:'ninho',t:90,id:9,x:p.x+5,z:p.z,eggs:3,wave:1,seen:1}}
else if(q.kind=='night'){W.time=.9;stepQuests(W,world,.05,rnd);W.time=.32}
p.f=Math.max(p.f,90);p.w=Math.max(p.w,90);
stepQuests(W,world,.05,rnd);W.ev={k:'',t:0,next:999,id:9,x:0,z:0}}
assert.equal(p.qs,0,'cadeia reinicia');assert.equal(p.qch,1,'capitulo completo');
assert.ok(p.ach.includes('Capítulo 1 da ilha'));assert.ok(p.qmsg.includes('Capítulo 1'));
assert.equal(p.qs,0,'proximo capitulo ja tem passo 1');
ok('cadeia de 7 missoes: sequencia, urgente sem avancar, capitulo e conquista')}
// ---- item 7: chegada do T-Rex (longe, conduzido, sem spawn injusto) ----
{const W=newW(world,1,rnd),p=W.p[0];p.x=4;p.z=-20;
const rex=W.a.find(a=>a.k==3);rex.x=p.x+170;rex.z=p.z;rex.h=150;
for(const a of W.a)if(a.k==3&&a!==rex){a.x=p.x-300;a.z=p.z-300}
const ev=startEvent(W,rnd,world,'trex');
assert.equal(ev.k,'trex');assert.ok(rex.trexEv,'T-Rex existente conduzido');
assert.ok(Math.hypot(ev.x-p.x,ev.z-p.z)>85,'aviso nasce longe do jogador');
assert.ok(rex.call>0,'rugido pelo contador sincronizado');
const d0=Math.hypot(rex.x-p.x,rex.z-p.z);
for(let i=0;i<200;i++)sim(W,world,.1,true,rnd);
const d1=Math.hypot(rex.x-p.x,rex.z-p.z);
assert.ok(d1<d0-25,'aproximacao real: '+Math.round(d0)+'m -> '+Math.round(d1)+'m');
assert.equal(eventInfo(W).k,'trex','evento segue anunciado');
const W2=newW(world,1,rnd);for(const a of W2.a)if(a.k==3){a.x=W2.p[0].x+20;a.z=W2.p[0].z}
assert.notEqual(startEvent(W2,rnd,world,'trex').k,'trex');
const W3=newW(world,1,rnd);for(const a of W3.a)if(a.k==3)a.h=0;
const ev3=startEvent(W3,rnd,world,'trex');assert.equal(ev3.k,'trex');
assert.ok(Math.hypot(ev3.x-W3.p[0].x,ev3.z-W3.p[0].z)>110,'renasce longe');
ok('T-Rex: aviso longe, rugido, aproximacao real, sem spawn injusto')}
// ---- item 7: ninho para defender ----
{const W=newW(world,2,rnd),p=W.p[0];p.x=4;p.z=-20;p.f=p.w=90;
const ev=startEvent(W,rnd,world,'ninho');
assert.equal(ev.k,'ninho');assert.equal(ev.eggs,3);
assert.ok(world.props.some(o=>o.kind=='nest'&&Math.hypot(o.x-ev.x,o.z-ev.z)<1),'usa ninho do mundo (item 3)');
const preds=W.a.filter(a=>a.nestEv);assert.ok(preds.length>=1,'predadores marcados: '+preds.length);
assert.ok(preds.every(a=>Math.hypot(a.x-p.x,a.z-p.z)>40),'predador nao nasce em cima do jogador');
const perto0=Math.min(...preds.map(a=>Math.hypot(a.x-ev.x,a.z-ev.z)));
for(let i=0;i<150;i++)sim(W,world,.1,true,rnd);
const perto1=Math.min(...W.a.filter(a=>a.nestEv).map(a=>Math.hypot(a.x-ev.x,a.z-ev.z)),1e9);
assert.ok(perto1<perto0,'predadores aproximam do ninho: '+Math.round(perto0)+'m -> '+Math.round(perto1)+'m');
const W2=newW(world,2,rnd),p2=W2.p[0];const ev2=startEvent(W2,rnd,world,'ninho');
const pr=W2.a.find(a=>a.nestEv);pr.x=ev2.x+4;pr.z=ev2.z;p2.x=ev2.x+200;p2.z=ev2.z;
stepEvent(W2,8,rnd,world);assert.ok(ev2.eggs<3,'sem defesa os ovos caem: '+ev2.eggs.toFixed(2));
const eggsAntes=ev2.eggs;p2.x=ev2.x+6;p2.z=ev2.z;stepEvent(W2,8,rnd,world);
assert.equal(ev2.eggs,eggsAntes,'jogador guardando pausa o ataque aos ovos');
pr.hurt=.4;stepEvent(W2,.1,rnd,world);
assert.ok(!pr.nestEv&&pr.s=='Fleeing','predador ferido foge do ninho');
ev2.t=40;stepEvent(W2,.1,rnd,world);assert.equal(ev2.wave,2,'segunda onda');
const g0=p2.g,h0=p2.h;ev2.t=.01;stepEvent(W2,.1,rnd,world);
assert.equal(eventInfo(W2),null);assert.ok(p2.ach.includes('Guardião do ninho'));
assert.ok(p2.g>g0&&p2.h>=h0,'recompensa do ninho');assert.ok(!W2.a.some(a=>a.nestEv),'marcas limpas');
const W3=newW(world,2,rnd),p3=W3.p[0];p3.h=70;const ev3=startEvent(W3,rnd,world,'ninho');
ev3.eggs=0;ev3.t=.01;stepEvent(W3,.1,rnd,world);
assert.equal(p3.h,70,'falha sem punicao');assert.ok(p3.qmsg.includes('sem punição'));
ok('ninho: ovos, aproximacao, defesa pausa, fuga, onda, recompensa e falha leve')}
// ---- item 7: eventos sem repetir, efeitos e snapshot enxuto ----
{const W=newW(world,0,rnd);W.time=.3;let last='';
for(let i=0;i<14;i++){const ev=startEvent(W,rnd,world);
assert.notEqual(ev.k,last,'sem repetir evento seguido');last=ev.k;
ev.t=.01;stepEvent(W,.1,rnd,world);assert.equal(eventInfo(W),null)}
assert.equal(Object.keys(EVENTS).length,7,'5 antigos + trex + ninho');
W.ev={k:'luacheia',t:60,id:3,x:4,z:-20};const p=W.p[0];p.rest=1;p.en=50;
stepEvent(W,4,rnd,world);assert.ok(p.en>54,'lua cheia: descanso rende mais');p.rest=0;
const alfa=W.a.find(a=>a.k==0);alfa.alfa=1;alfa.h=0;
W.ev={k:'alfa',t:.01,id:4,x:alfa.x,z:alfa.z};stepEvent(W,.1,rnd,world);
assert.ok(p.ach.includes('Caçador do alfa'),'alfa derrubado vira conquista');
const snap=JSON.stringify(Host({getW:()=>W,join:()=>null,action:()=>{},maxSpeed:()=>10}).snapshot());
assert.ok(snap.length<9000,'snapshot enxuto: '+snap.length);
assert.ok(!snap.includes('nestEv')&&!snap.includes('trexEv'),'marcas internas da IA nao viajam');
ok('eventos sem repetir, lua cheia/alfa com efeito, snapshot enxuto')}
// ---- item 7: comemoracao ao crescer registrada (contador evo) ----
{const W=newW(world,0,rnd),p=W.p[0];p.f=p.w=90;p.g=24;p.qseen=0;p.evo=0;
p.q={kind:'grow',text:'Cresca',need:99};p.g=26;stepQuests(W,world,.05,rnd);
assert.equal(p.evo,1,'contador de celebracao sobe');assert.ok(p.qmsg.includes('Jovem'));
assert.ok(p.ach.includes('Virou Jovem'));
stepQuests(W,world,.05,rnd);assert.equal(p.evo,1,'nao celebra duas vezes');
ok('crescer celebra uma vez, com conquista e contador p/ fanfarra/particulas')}
console.log('diversão ok —',n,'verificações');
