// Fase 6 (diversão): objetivos, recompensas, eventos, evolução e save antigo.
import assert from 'node:assert/strict';
import {createWorld} from '../js/world.js';
import {P,action} from '../js/rules.js';
import {newW,sim,env} from '../js/sim.js';
import {nextObjective,stepQuests,stepEvent,eventInfo,fillQuests,EVENTS,PLACES} from '../js/quests.js';
import {STAGES,stage,stageProgress} from '../js/survival.js';
import {decide} from '../js/ai.js';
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
for(const p of W.p)if(p){delete p.q;delete p.qn;delete p.qc;delete p.ach;delete p.visited;delete p.qseen}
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
console.log('diversão ok —',n,'verificações');
