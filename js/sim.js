// Estado oficial do mundo e simulação do anfitrião (sem DOM, testável no Node).
import {SP,reach,P,modeOf} from './rules.js';
import {needs,wound,legs,meatOf} from './survival.js';
import {ecosystem,line,youngScale} from './ai.js';
import {spot,waterSpot,SWIM_MIN} from './world.js';
import {NEST_RANGE} from './legacy.js';
import {newWeather,stepWeather,WEATHER} from './weather.js';
import {stepQuests,fillEvent} from './quests.js';
import {stepFish,wildFishing} from './fish.js';
import {stepMysteries} from './mysteries.js';
import {ensureMotion,flyStamina,SWIM} from './motion.js';
import {fillGrowth,recordHist} from './growth.js';
import {fillArsenal} from './arsenal.js';
import {stage,STAGES} from './survival.js';
// protocolo 11 (1.10.0): altitude y/vy/air/br e entrada vertical viajam na rede
// etapa2: solidos/colisao mudaram, os dois aparelhos na mesma versao
// etapa6: habilidade/estatisticas viajam no estado (acao 'abil' nova)
// 2.5.1: sala p/ 3 pessoas (anfitriao + 2 convidados, W.p[2] novo)
// 2.6.0: arsenal de dinossauros na sala (acao swap0..8, p.ars viaja)
// 2.7.0: transporte novo (relay WSS/MQTT, sem P2P) — todos atualizam juntos
export const VERSION=16,LIMIT=920;
// 2.0: ciclo completo de 90 min reais — dia (nascer .25 → pôr .75) dura
// 60 min e a noite 30 min. W.time continua sendo a fase visual 0..1
// (0.25 amanhecer, 0.5 meio-dia, 0.75 pôr do sol) p/ céu/IA/save não
// mudarem; só a velocidade de avanço muda, com transição suave perto do
// horizonte (sem salto de velocidade do sol). Os coeficientes foram
// calibrados por integração: ∫dia=3600s, ∫noite=1800s. Só o anfitrião
// avança o relógio (sim roda nele) e W.time viaja no estado: os dois
// aparelhos veem o mesmo horário.
export const CYCLE={total:5400,day:3600,night:1800},DAY_SECONDS=CYCLE.total;
export function advanceTime(t,dt){
 let left=Math.max(0,dt),cur=((t%1)+1)%1;
 while(left>0){const step=Math.min(left,5);
  const elev=Math.sin((cur-.25)*6.283185307),x=Math.min(1,Math.max(0,(elev+.18)/.36)),
   s=x*x*(3-2*x),secsPerUnit=3519.02+3761.95*s;
  cur=(cur+step/secsPerUnit)%1;left-=step}
 return cur}
// espécie, região de origem
export const FAUNA=[[3,['jungle','forest'],220],[4,['plain','clearing','forest']],[4,['forest','river']],[5,['plain']],[5,['plain','river']],[1,['river','forest']],[1,['river','swamp']],
[3,['rocky','forest'],280],[0,['jungle'],120],[0,['rocky','forest'],120],[0,['swamp','jungle'],120],[2,['plain','clearing'],80],[2,['forest','plain'],80],[1,['river','clearing'],60],[1,['beach','forest'],60],
[1,['clearing','forest','river'],430],[5,['plain','clearing','forest'],420],[2,['clearing','forest'],430],[4,['forest','jungle'],420],[0,['jungle','mountain','forest'],450],[6,['river','swamp'],260],[7,['beach','rocky'],180],[7,['river','beach'],320],[8,['river'],200],[8,['swamp','river'],380],
// fauna dos lugares novos (1.10.0)
[0,['fernwood'],560],[1,['fernwood','plain'],560],[2,['canyon','rocky'],560],
[7,['canyon','beach'],520],[7,['fernwood','river'],600],[8,['river'],520]];
export const newW=(world,k,rnd=Math.random)=>{const p0=ensureMotion(P(k),world,modeOf(k));return{v:VERSION,seed:world.seed,time:.3,...newWeather(),ev:{k:'',t:0,next:150,id:0,x:0,z:0},fish:{ft:0,eaten:{}},p:[p0,null,null],
a:FAUNA.map(([k,b,away],i)=>{const[x,z]=k==8?waterSpot(world,rnd,away):spot(world,rnd,b,away);
// etapa5: filhote selvagem nas manadas/bando (escala derivada do indice)
const sc=youngScale(i,k),e={k,b,away,x,z,r:rnd()*6.28,sc,h:SP[k].hp*sc,m:meatOf(SP[k].hp)*sc,age:0,act:0,rest:0,run:0,kind:'',ac:0,hurt:0,jump:0,jc:0,vy:0,air:0,br:100};ensureMotion(e,world,modeOf(k));if(k==7){e.air=1;e.y=world.H(x,z)+26}return e}),
b:world.bushes.map(()=>100)}};
export const maxSpeed=p=>SP[p.k].v*(.7+p.g*.003)*1.7*legs(p)*(SP[p.k].fly?1.5:SP[p.k].swim?1.15:1);
export const env=world=>({drink:p=>world.drink(p.x,p.z,SP[p.k].len*.7+1.5),bush:world.bushes,clear:(a,b)=>line(world,a,b),
nest:p=>nestsOf(world).some(n=>Math.hypot(n.x-p.x,n.z-p.z)<NEST_RANGE),ok:(x,z)=>world.passable(x,z,4)&&world.depth(x,z)<.3,
swimOk:(x,z)=>world.depth(x,z)>=SWIM_MIN&&world.inSwimNet(x,z)});
export const nestsOf=world=>(world.props||[]).filter(o=>o.kind=='nest'&&!o.hidden);
export function sim(W,world,dt,online,rnd=Math.random){W.time=advanceTime(W.time,dt);stepWeather(W,dt,rnd);W.v=VERSION;
while(W.p.length<3)W.p.push(null); // save antigo (2 jogadores) ganha o 3o slot
const isOn=i=>typeof online=='function'?online(i):Array.isArray(online)?!!online[i]:!!online;
// arbustos se recuperam devagar
while(W.b.length<world.bushes.length)W.b.push(100); // save antigo, mapa novo
for(let i=0;i<W.b.length;i++)if(W.b[i]<100)W.b[i]=Math.min(100,Math.round((Math.max(0,W.b[i])+dt*.12)*1000)/1000);
for(const[i,p]of W.p.entries())if(p){fillGrowth(p);fillArsenal(p);p.act-=dt;p.cd-=dt;p.hurt-=dt;
p.swapCd=Math.max(0,(p.swapCd||0)-dt);p.combatT=Math.max(0,(p.combatT||0)-dt);
p.abCd=Math.max(0,(p.abCd||0)-dt);p.boostT=Math.max(0,(p.boostT||0)-dt);
p.shieldT=Math.max(0,(p.shieldT||0)-dt);p.revealT=Math.max(0,(p.revealT||0)-dt);
p.huntT=Math.max(0,(p.huntT||0)-dt);
{const o=W.p.filter(q=>q&&q!==p&&q.h>0&&!q.off)
 .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
p.buddy=o&&Math.hypot(o.x-p.x,o.z-p.z)<34?1:0; // etapa6: qualquer companheiro humano perto
if(p.h>0&&!p.off){p.stats.time+=dt;
 if(Number.isFinite(p.px))p.stats.dist+=Math.min(3,Math.hypot(p.x-p.px,p.z-p.pz));
 p.px=p.x;p.pz=p.z}}p.jump=Math.max(0,(p.jump||0)-dt);p.off=i!==0&&!isOn(i);
ensureMotion(p,world,modeOf(p.k));
// folego de voo e respiracao de mergulho (autoritativo no anfitriao)
if(SP[p.k].fly&&p.h>0)p.e=Math.max(0,Math.min(100,p.e+flyStamina(p.vert||0,p.air)*dt));
if(SP[p.k].swim&&p.h>0){const lvl=world.level(p.x,p.z);
p.br=lvl>-50&&p.y<lvl-1.7?Math.max(0,(p.br??100)-SWIM.breathDrain*dt):Math.min(100,(p.br??100)+SWIM.breathGain*dt)}
if(!modeOf(p.k)&&p.h>0)p.y=world.H(p.x,p.z);
// terrestre em agua funda (save antigo no mapa novo): volta p/ a margem
if(!modeOf(p.k)&&p.h>0&&world.depth(p.x,p.z)>world.maxDepth(Math.min(9,SP[p.k].len))+1){
outer:for(let r=8;r<400;r+=8)for(let i=0;i<16;i++){const a=i/16*6.283,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
if(world.passable(x,z,Math.min(9,SP[p.k].len))&&world.depth(x,z)<.3){p.x=x;p.z=z;p.tp=(p.tp||0)+1;break outer}}}
// plesiossauro em terra (save antigo, ovo no ninho, spawn errado) volta
// p/ a agua navegavel mais perto: em terra ele nao anda mais
if(SP[p.k].swim&&p.h>0&&world.depth(p.x,p.z)<SWIM_MIN){const[x,z]=world.nearestSwim(p.x,p.z);p.x=x;p.z=z;p.tp=(p.tp||0)+1}
if(p.off||p.h<=0)continue;needs(p,dt,{buddy:!!p.buddy,time:W.time,wet:W.wx!==undefined&&/chuva|tempest/i.test(WEATHER[W.wx].n),cave:!!world.caveAt(p.x,p.z),water:world.depth(p.x,p.z)>.3})}
ecosystem(W,world,dt,rnd);stepFish(W,world,dt);wildFishing(W,world,dt);fillEvent(W);stepQuests(W,world,dt,rnd);stepMysteries(W,world)}
