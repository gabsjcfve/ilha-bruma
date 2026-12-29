// Tutorial, combate, legado, save solo e medidor: partes sem DOM.
import a from 'node:assert/strict';
import {createWorld,SEED} from '../js/world.js';
import {SP,P,action,ATK_CD} from '../js/rules.js';
import {newW,sim,env,nestsOf,VERSION} from '../js/sim.js';
import {Host,Guest,SAVE_TTL} from '../js/net.js';
import * as store from '../js/save.js';
import {canLay,featList,raised,isLegend,damageBonus,growthBonus,fillLegacy,PLACES} from '../js/legacy.js';
import {needs} from '../js/survival.js';
import {newTutorial,stepTutorial,tutorialDone,tutorialText,STEPS} from '../js/tutorial.js';
import {pickTarget,cooldownLeft} from '../js/combat.js';
import {createStats,report} from '../js/perf.js';
let n=0;const ok=m=>console.log('ok',++n,m),copy=v=>JSON.parse(JSON.stringify(v));
const world=createWorld(SEED),e=env(world),fresh=k=>{const W=newW(world,k);W.a.forEach((x,i)=>{x.x=400;x.z=i*9-60});return W};

{const st={},data={at:0,code:'SOLO',W:fresh(0)};a.ok(store.write(st,true,data));a.ok(store.loadSolo(st),'sem prazo');a.equal(store.loadRoom(st,1e13),null);ok('save solo não expira')}
{const st={},W=fresh(0),at=Date.now()-SAVE_TTL-1;st[store.ROOM]=JSON.stringify({at,code:'SOLO',W});
a.equal(store.loadRoom(st,Date.now()),null);a.equal(store.loadSolo(st).at,at);a.equal(st[store.ROOM],undefined);ok('solo antigo migra para a chave nova')}
{const st={},W=fresh(0);store.write(st,true,{at:1,code:'SOLO',W});store.write(st,false,{at:Date.now(),code:'ABCDEF',W});
a.equal(store.loadSolo(st).code,'SOLO');a.equal(store.loadRoom(st,Date.now()).code,'ABCDEF');ok('criar sala não apaga o solo')}
{a.equal(store.loadSolo({[store.SOLO]:'{quebrado'}),null);a.equal(store.loadSolo({[store.SOLO]:'{"W":{}}'}),null);
const cheio={set x(v){}};a.equal(store.write(new Proxy(cheio,{set(){throw Error('quota')}}),true,{}),false);ok('save corrompido ou armazenamento cheio não derrubam o jogo')}

{const W=fresh(0),p=W.p[0],t=W.a[1];Object.assign(p,{r:0,g:50});Object.assign(t,{x:p.x,z:p.z+4,h:40,y:p.y});
action(W,p,'atk',e);a.equal(p.cd,ATK_CD);a.equal(p.hn,1);a.equal(p.ht[0][0],1);a.equal(p.ht[0][1],Math.round(40-t.h));a.equal(pickTarget(W,p,null,0),1);ok('golpe registra alvo e dano')}
{const W=fresh(0),p=W.p[0];action(W,p,'atk',e);a.equal(p.hn,undefined);a.equal(pickTarget(W,p,null,0),-1);
a.equal(cooldownLeft(10+ATK_CD,10),1);a.equal(cooldownLeft(10,11),0);ok('golpe no vazio não mostra número; recarga vai de 1 a 0')}

{const t=newTutorial(),p={...P(0),h:100};a.equal(stepTutorial(t,p,{x:0,z:0}),null);
a.equal(stepTutorial(t,p,{x:100,z:0}),null,'teleporte não conta');let got;for(let i=1;i<=9&&!got;i++)got=stepTutorial(t,p,{x:100+i,z:0});a.equal(got,'walk');
Object.assign(p,{kind:'drink',act:1});a.equal(stepTutorial(t,p,p),'drink');Object.assign(p,{kind:'eat',act:1,ac:3});a.equal(stepTutorial(t,p,p),'eat');
a.equal(stepTutorial(t,p,p),null);p.ac=4;a.equal(stepTutorial(t,p,p),'atk');a.ok(tutorialDone(t));
for(const s of STEPS)for(let k=0;k<6;k++)a.equal(tutorialText(s,k).length,2);ok('tutorial avança só com a ação feita')}
for(let k=0;k<6;k++){const W=fresh(k),p=W.p[0];for(const s of W.a)Object.assign(s,{x:300,z:300});
if(SP[k].meat){action(W,p,'tut',e);const c=W.a.filter(x=>x.h===0);a.equal(c.length,1,SP[k].n);a.ok(Math.hypot(c[0].x-p.x,c[0].z-p.z)<20);
action(W,p,'tut',e);a.equal(W.a.filter(x=>x.h===0).length,1);p.w=100;p.x=c[0].x;p.z=c[0].z;action(W,p,'use',{...e,drink:()=>false});a.equal(p.kind,'eat')}
else{action(W,p,'tut',e);a.equal(W.a.filter(x=>x.h===0).length,0)}}
ok('carnívoro ganha uma carcaça no tutorial, herbívoro não');

{const W=fresh(0),p=W.p[0],nest=nestsOf(world)[0];Object.assign(p,{x:nest.x,z:nest.z,g:80,qch:0});
action(W,p,'egg3',e);a.equal(p.k,0);p.qch=1;p.x=nest.x+60;action(W,p,'egg3',e);a.equal(p.k,0,'longe do ninho');
p.x=nest.x;fillLegacy(p).rec.eat=12;const tp=p.tp,qc=p.qc;a.ok(canLay(p));action(W,p,'egg3',e);
a.deepEqual([p.k,p.g,p.gen,p.anc,p.qch,p.rec.eat,p.tp,p.qc],[3,0,1,[0],0,12,tp+1,qc+1]);a.ok(!canLay(p));ok('ovo exige Ancião, 7 missões e ninho; mantém o legado')}
{const W=fresh(1),p=W.p[0];Object.assign(p,{gen:2,anc:[0,2],h:0,g:80});fillLegacy(p).rec.kill=7;action(W,p,'use',e);
a.deepEqual([p.gen,p.anc,p.rec.kill],[2,[0,2],7]);ok('morrer e renascer não perde a linhagem')}
{a.equal(damageBonus({gen:99}),1.25);a.equal(growthBonus({}),1);const p={...P(0),h:100,g:10},q={...copy(p),gen:5},ctx={time:.5};needs(p,10,ctx);needs(q,10,ctx);
a.ok(q.g-10>(p.g-10)*1.45);ok('bônus de geração tem teto e acelera o crescimento')}
{const p={...P(5),g:80,anc:[0,1,2,3,4,6,7,8]};a.equal(raised(p).length,9);a.ok(isLegend(p));
const q=fillLegacy(P(0));q.rec.places=PLACES.map(l=>l.n);a.equal(featList(q).find(f=>f.id=='places').level,3);ok('feitos e Lenda da Ilha')}
{const W=fresh(0),p=W.p[0],l=PLACES[1]; // Queda da Bruma (Lago Espelho resgata terrestre da agua funda)
Object.assign(p,{x:l.x,z:l.z});W.time=.9;sim(W,world,.05,true,()=>.5);a.ok(p.rec.places.includes(l.n));
W.time=.3;sim(W,world,.05,true,()=>.5);a.equal(p.rec.night,1);ok('lugares e noites contam sozinhos')}
{let W=fresh(0),now=1000;const h=Host({getW:()=>W,join:m=>P(m.k),action:(p,a)=>action(W,p,a,e),maxSpeed:()=>10,now:()=>now}),g=Guest({now:()=>now});
h.receive({t:'oi',k:0},()=>{});const q=W.p[1],nest=nestsOf(world)[0];Object.assign(q,{x:nest.x,z:nest.z,g:80,qch:1,h:100});
g.act('egg4');h.receive(g.pending(),()=>{});a.equal(q.k,4);a.equal(q.gen,1);a.equal(h.snapshot().w.p[1].gen,1);a.equal(VERSION,13);ok('convidado põe o ovo pelo protocolo')}

{const s=createStats();for(let i=0;i<60*120;i++)s.add(1000/60,1);for(let i=0;i<30*120;i++)s.add(1000/30,.8);
const r=s.summary();a.ok(r.drop>30&&r.prDrop>15&&r.low1<31);a.match(report(r,{}),/queda forte/);
a.match(report(createStats().summary(),{}),/Sem amostras/);ok('medidor detecta queda de FPS ao longo do tempo')}
console.log('melhorias 3 ok —',n,'verificações');
