// Diversão (Fase 6 + Melhorias-2 item 7): cadeia de missões, eventos da
// ilha (incl. chegada do T-Rex e defesa do ninho) e evolução celebrada.
// Sem DOM; só o anfitrião executa (dentro de sim). Campos novos são
// opcionais: save antigo sem eles continua válido (fillQuests completa).
// Tudo viaja no snapshot do anfitrião: os dois aparelhos veem o mesmo.
import {SP} from './rules.js';
import {PLACES,fillLegacy,trackLegacy,canLay} from './legacy.js';
import {stage,STAGES,meatOf} from './survival.js';
import {fillGrowth,recordHist,ABILITIES} from './growth.js';
export {PLACES};
export const EVENTS={
migracao:{n:'Migração da manada',dur:140,txt:'Herbívoros atravessam a Planície dos Gigantes',x:30,z:170},
frutas:{n:'Chuva de frutas',dur:120,txt:'Os arbustos frutificam depressa em toda a ilha',x:4,z:-20},
alfa:{n:'Predador alfa',dur:150,txt:'Um predador alfa ronda a ilha — cuidado (ou coragem)',x:0,z:0},
luacheia:{n:'Lua cheia',dur:160,txt:'Noite clara: os animais enxergam e se mexem mais',x:4,z:-20},
lago:{n:'Lago generoso',dur:130,txt:'O Lago Espelho atrai animais e matar a sede lá revigora',x:78,z:68},
trex:{n:'Chegada do T-Rex',dur:150,txt:'Um rugido distante… um T-Rex vem nesta direção',x:0,z:0},
ninho:{n:'Ninho em perigo',dur:120,txt:'Predadores rondam um ninho — defenda os ovos',x:-16,z:-40}};
// cadeia de missões: um passo de cada vez, capítulo após capítulo
export const CHAIN=['explore','drink','eat','grow','companion','defend','night'];
export const objectiveText=q=>q?.text||{drink:'Beba água doce',eat:'Coma nos arbustos frutíferos',
hunt:'Cace e coma uma presa',companion:'Encontre seu companheiro',
defend:'Defenda o ninho: chegue e afaste os predadores',night:'Sobreviva até o amanhecer'}[q?.kind]||'';
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const alive=W=>W.p.filter(p=>p&&p.h>0&&!p.off);
const minDist=(W,e)=>Math.min(...alive(W).map(p=>dist(p,e)),1e9);
export function fillQuests(p){if(!p)return p;
p.q??=null;p.qn??=0;p.qc??=0;p.qs??=0;p.qch??=0;p.evo??=0;
p.qs=Math.max(0,Math.min(CHAIN.length-1,p.qs|0));p.qch=Math.max(0,p.qch|0);
if(p.q&&!p.q.kind)p.q=null;return p}
export const fillEvent=W=>{W.ev??={k:'',t:0,next:150,id:0,x:0,z:0};return W.ev};
const msg=(p,t)=>{p.qmsg=t;p.qm=6};
const ach=(p,id)=>{p.ach??=[];if(p.ach.includes(id))return'';p.ach.push(id);return id};
// ponto longe dos jogadores (nunca spawn em cima): tenta anéis ao redor do
// grupo e só aceita chão passável, raso e sem declive forte
function farPoint(W,world,rnd,rMin=140,rMax=200){const ps=alive(W);if(!ps.length||!world)return null;
const cx=ps.reduce((s,p)=>s+p.x,0)/ps.length,cz=ps.reduce((s,p)=>s+p.z,0)/ps.length;
for(let i=0;i<48;i++){const a=rnd()*6.283,r=rMin+rnd()*(rMax-rMin);
const x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;
if(Math.abs(x)>860||Math.abs(z)>860)continue;
if(world.depth(x,z)>.3||world.slope(x,z)>.55||!world.passable(x,z,9))continue;
if(minDist(W,{x,z})>=rMin*.85)return{x,z}}
return null}
// próximo objetivo: necessidade urgente primeiro (sem avançar a cadeia);
// senão, o passo atual da cadeia (com substituto jogável quando o passo
// não cabe agora — ex.: defender sem evento de ninho, noite de dia)
export function nextObjective(W,p,rnd=Math.random){fillQuests(p);const s=SP[p.k],night=W.time<.23||W.time>.7;
const other=W.p.find(o=>o&&o!==p&&o.h>0);
const explore=()=>{const far=PLACES.filter(l=>dist(p,l)>70&&!(p.visited||[]).includes(l.n));
const pool=far.length?far:PLACES.filter(l=>dist(p,l)>70);
const l=pool.length?pool[Math.floor(rnd()*pool.length)]:PLACES[0];
return{kind:'explore',text:l.n,x:l.x,z:l.z}};
const eat=()=>s.meat?{kind:'hunt',base:Math.round(p.f),...(p.k==6||p.k==8?{text:'Cace uma presa ou pesque: chegue ao cardume e ataque quando o anel ficar verde'}:{})}:{kind:'eat',base:Math.round(p.f)};
const drink=()=>({kind:'drink',base:Math.round(p.w)});
if(p.w<50)return drink();
if(p.f<50)return eat();
const step=CHAIN[p.qs];let q;
switch(step){
case 'drink':q=p.w<92?drink():explore();break;
case 'eat':q=p.f<92?eat():explore();break;
case 'grow':q=p.g<97?{kind:'grow',text:'Cresça até '+(Math.min(100,Math.ceil(p.g+3)))+'% (coma, beba e descanse)',need:Math.min(100,Math.round((p.g+3)*10)/10)}:explore();break;
case 'companion':q=other&&dist(p,other)>35?{kind:'companion'}:explore();break;
case 'defend':q=W.ev?.k=='ninho'?{kind:'defend',x:W.ev.x,z:W.ev.z}:explore();break;
case 'night':q=night?{kind:'night',saw:1}:explore();break;
default:q=explore()}
return{...q,chain:1}}
function reward(W,p,title,rnd){const q=p.q;p.qn++;p.qc++;
p.g=cl(p.g+1.2);p.h=cl(p.h+8);p.e=cl(p.e+30);p.en=cl((p.en??100)+20);
const first={explore:'Explorador',hunt:'Caçador',night:'Sobreviveu à noite',companion:'Juntos de novo',defend:'Defensor do ninho'}[q?.kind];
const got=p.qn==1?'Primeiro objetivo':first&&p.qn<=8?first:'';
let novo=got?ach(p,got):'',extra='';
// avançar a cadeia só quando o objetivo era o passo dela
if(q?.chain){p.qs++;
if(p.qs>=CHAIN.length){p.qs=0;p.qch++;p.g=cl(p.g+1);p.h=cl(p.h+10);
const cap=ach(p,'Capítulo '+p.qch+' da ilha');if(cap)novo=novo||cap;
extra=' · Capítulo '+p.qch+' completo!'}}
msg(p,'Objetivo cumprido: '+title+' (+crescimento, +fôlego)'+extra+(novo?' · Conquista: '+novo:''));
p.q=null}
function done(W,p,rnd){const q=p.q;if(!q||p.h<=0)return false;const other=W.p.find(o=>o&&o!==p);
switch(q.kind){
case 'explore':if(dist(p,q)<38){const n=q.text;p.visited??=[];if(!p.visited.includes(n))p.visited.push(n);return true}return false;
case 'drink':return p.w>=Math.min(92,(q.base??0)+20);
case 'eat':case 'hunt':return p.f>=Math.min(92,(q.base??0)+12);
case 'grow':return p.g>=q.need;
case 'companion':return!!other&&dist(p,other)<14;
case 'defend':return W.ev?.k=='ninho'&&dist(p,W.ev)<22;
case 'night':if(W.time<.23||W.time>.77)q.saw=1;return!!q.saw&&W.time>=.27&&W.time<.45;
default:return false}}
// evolução: cruzar de estágio é celebrado (banner+fanfarra+partículas no
// cliente, via contador evo) e recompensado; conquista registrada
function evolution(p){const st=stage(p.g);if(p.qseen===undefined){p.qseen=st;return}if(st<=p.qseen)return;p.qseen=st;p.qc++;p.evo=(p.evo||0)+1;
p.e=cl(p.e+40);p.en=100;p.h=cl(p.h+12);fillGrowth(p);p.stats.stageUps++;
recordHist(p,'Virou '+STAGES[st]+(st==1?' e desbloqueou a habilidade '+ABILITIES[p.k].n+'.':'.'));
const novo=ach(p,'Virou '+STAGES[st]);
msg(p,'Você virou '+STAGES[st]+'! Maior, mais forte'+(st==1?' — habilidade '+ABILITIES[p.k].n+' desbloqueada (botão ★)!':' e mais resistente.')+(novo?' · Conquista: '+novo:''))}
// ---------- eventos da ilha (estado oficial, iguais nos dois aparelhos) ----------
// T-Rex viável: um vivo longe dos jogadores, ou um morto p/ renascer longe.
// Se todos estão perto (já é tensão suficiente), o evento não entra.
function pickTrex(W,world,rnd){const rexes=W.a.filter(a=>a.k==3);
const far=rexes.filter(a=>a.h>0&&minDist(W,a)>85)
.sort((a,b)=>minDist(W,a)-minDist(W,b))[0];
if(far)return far;
const dead=rexes.find(a=>a.h<=0),pt=dead&&farPoint(W,world,rnd);
if(dead&&pt){Object.assign(dead,{x:pt.x,z:pt.z,h:SP[3].hp,m:meatOf(SP[3].hp),age:0,bl:0,hunt:0,chase:0,s:'Idle',tg:null});return dead}
return null}
// predadores do ninho: raptores vivos longe dos jogadores (aproximação
// real, sem teleporte); se faltar, um morto renasce longe do ninho/grupo
function pickNestPredators(W,world,rnd,nest,count){const out=[];
const cands=W.a.filter(a=>a.k==0&&a.h>0&&!a.nestEv&&minDist(W,a)>45&&dist(a,nest)>35)
.sort((a,b)=>dist(a,nest)-dist(b,nest));
for(const a of cands){if(out.length>=count)break;out.push(a)}
while(out.length<count){const dead=W.a.find(a=>a.k==0&&a.h<=0&&!out.includes(a));
const pt=dead&&farPoint(W,world,rnd,110,170);if(!dead||!pt)break;
Object.assign(dead,{x:pt.x,z:pt.z,h:SP[0].hp,m:meatOf(SP[0].hp),age:0,bl:0,hunt:0,chase:0,s:'Idle',tg:null});out.push(dead)}
return out}
function pickNest(W,world,rnd){const nests=(world?.props||[]).filter(o=>o.kind=='nest'&&!o.hidden);
if(!nests.length)return{x:-16,z:-40};
// ninho alcançável: nem colado no grupo, nem do outro lado da ilha
return nests.slice().sort((a,b)=>Math.abs(minDist(W,a)-110)-Math.abs(minDist(W,b)-110))[0]}
export function startEvent(W,rnd=Math.random,world=null,force=''){const ev=fillEvent(W),night=W.time<.23||W.time>.77;
let kinds=Object.keys(EVENTS).filter(k=>(k!='luacheia'||night)&&(k!='ninho'||world));
if(ev.last&&kinds.length>1)kinds=kinds.filter(k=>k!=ev.last); // sem repetir seguido
ev.k=force&&EVENTS[force]?force:kinds[Math.floor(rnd()*kinds.length)];
if(ev.k=='trex'&&!pickTrexPreview(W,world))ev.k='migracao'; // sem T-Rex justo, troca
const d=EVENTS[ev.k];
ev.t=d.dur;ev.id++;ev.x=Math.round(d.x*10)/10;ev.z=Math.round(d.z*10)/10;ev.last=ev.k;delete ev.next;delete ev.eggs;delete ev.wave;delete ev.seen;
if(ev.k=='alfa'){const preds=W.a.filter(a=>a.h>0&&SP[a.k].meat);
const a=preds[Math.floor(rnd()*preds.length)];if(a){a.alfa=1;ev.x=Math.round(a.x*10)/10;ev.z=Math.round(a.z*10)/10}}
if(ev.k=='trex'){const a=pickTrex(W,world,rnd);
if(a){a.trexEv=1;a.hu=Math.max(a.hu||0,75);a.cool=0;a.call=(a.call||0)+1; // rugido: contador sincronizado
ev.x=Math.round(a.x*10)/10;ev.z=Math.round(a.z*10)/10}else{ev.k='migracao';ev.x=EVENTS.migracao.x;ev.z=EVENTS.migracao.z;ev.t=EVENTS.migracao.dur;ev.last=ev.k}}
if(ev.k=='ninho'){const nest=pickNest(W,world,rnd);ev.x=Math.round(nest.x*10)/10;ev.z=Math.round(nest.z*10)/10;ev.eggs=3;ev.wave=1;ev.seen=0;
for(const a of pickNestPredators(W,world,rnd,nest,2)){a.nestEv=1;a.hu=Math.max(a.hu||0,60);a.cool=0}}
return ev}
function pickTrexPreview(W,world){return W.a.some(a=>a.k==3&&(a.h>0?minDist(W,a)>85:!!world))}
function clearMarks(W){for(const a of W.a){delete a.alfa;delete a.trexEv;delete a.nestEv}}
function announce(W,text,celebrate=false){for(const p of W.p)if(p&&!p.bot&&p.h>0){fillQuests(p);msg(p,text);if(celebrate)p.qc++}}
function endEvent(W,rnd,world){const ev=fillEvent(W),k=ev.k;
if(k=='ninho'){const won=(ev.eggs??0)>0;
if(won&&ev.seen){for(const p of W.p)if(p&&!p.bot&&p.h>0){fillQuests(p);fillLegacy(p).rec.nest++;
p.g=cl(p.g+1.5);p.h=cl(p.h+10);p.e=cl(p.e+30);
const novo=ach(p,'Guardião do ninho');
msg(p,'O ninho sobreviveu! Os ovos estão a salvo (+crescimento, +vida)'+(novo?' · Conquista: '+novo:''));p.qc++}}
else if(won)announce(W,'Os ovos do ninho sobreviveram sozinhos desta vez.');
else announce(W,'Os predadores levaram os ovos do ninho… sem punição: a ilha segue.')}
if(k=='alfa'&&!W.a.some(a=>a.alfa&&a.h>0)&&W.a.some(a=>a.alfa)){
for(const p of W.p)if(p&&!p.bot&&p.h>0){fillQuests(p);fillLegacy(p).rec.alpha++;p.g=cl(p.g+1.5);p.h=cl(p.h+10);
const novo=ach(p,'Caçador do alfa');
msg(p,'O predador alfa caiu! (+crescimento, +vida)'+(novo?' · Conquista: '+novo:''));p.qc++}}
if(k=='trex'&&!W.a.some(a=>a.trexEv&&a.h>0)&&W.a.some(a=>a.trexEv))
announce(W,'O T-Rex caiu. A ilha respira de novo.',true);
clearMarks(W);ev.k='';ev.t=0;delete ev.eggs;delete ev.wave;delete ev.seen;
ev.next=(k=='trex'||k=='ninho'?360+rnd()*240:240+rnd()*180)}
export function stepEvent(W,dt,rnd=Math.random,world=null){const ev=fillEvent(W);
if(ev.k){ev.t-=dt;
if(ev.k=='frutas')for(let i=0;i<W.b.length;i++)if(W.b[i]<100)W.b[i]=Math.min(100,W.b[i]+dt*2.5);
if(ev.k=='alfa'){const a=W.a.find(a=>a.alfa);if(a&&a.h>0){ev.x=Math.round(a.x*10)/10;ev.z=Math.round(a.z*10)/10}else if(!a||a.h<=0)ev.t=Math.min(ev.t,5)}
if(ev.k=='trex'){const a=W.a.find(a=>a.trexEv);
if(a&&a.h>0){ev.x=Math.round(a.x*10)/10;ev.z=Math.round(a.z*10)/10;if(minDist(W,a)<30)ev.t=Math.min(ev.t,45)} // chegou: tensão tem fim
else ev.t=Math.min(ev.t,3)}
if(ev.k=='ninho'){const nest={x:ev.x,z:ev.z};
if(alive(W).some(p=>dist(p,nest)<50))ev.seen=1;
// segunda onda leve na metade final, também vindo de longe
if(ev.wave==1&&ev.t<EVENTS.ninho.dur*.45){ev.wave=2;
for(const a of pickNestPredators(W,world,rnd,nest,1)){a.nestEv=1;a.hu=Math.max(a.hu||0,60);a.cool=0}}
const guarded=alive(W).some(p=>dist(p,nest)<20);
for(const a of W.a){if(!a.nestEv)continue;
if(a.h<=0){delete a.nestEv;continue}
// apanhou defendendo o ninho: o predador desiste e foge (sem punir o jogador)
if(a.hurt>0){delete a.nestEv;a.s='Fleeing';a.dir=Math.atan2(a.x-nest.x,a.z-nest.z);a.cool=25;a.hunt=0;continue}
if(!guarded&&dist(a,nest)<9)ev.eggs=Math.max(0,(ev.eggs??3)-dt/16)}
if((ev.eggs??3)<=0)ev.t=Math.min(ev.t,2)}
if(ev.k=='luacheia')for(const p of W.p)if(p&&p.h>0&&p.rest)p.en=cl((p.en??100)+dt*1.2);
if(ev.k=='lago')for(const p of W.p)if(p&&p.h>0&&dist(p,ev)<55&&p.kind=='drink'&&p.act>.9&&!p.lagoBonus){
p.lagoBonus=1;p.w=cl(p.w+20);p.h=cl(p.h+5)}
for(const p of W.p)if(p&&p.kind!='drink')p.lagoBonus=0;
if(ev.t<=0)endEvent(W,rnd,world)}
else{ev.next=(ev.next??150)-dt;if(ev.next<=0)startEvent(W,rnd,world)}
return ev}
export const eventInfo=W=>{const ev=W.ev;if(!ev?.k||!EVENTS[ev.k])return null;
return{k:ev.k,n:EVENTS[ev.k].n,txt:EVENTS[ev.k].txt,t:Math.max(0,ev.t),x:ev.x,z:ev.z,id:ev.id,
eggs:ev.eggs===undefined?undefined:Math.ceil(ev.eggs),wave:ev.wave}};
// passo principal: chamado pelo sim do anfitrião a cada tick
export function stepQuests(W,world,dt,rnd=Math.random){stepEvent(W,dt,rnd,world);
for(const p of W.p){if(!p||p.bot)continue;fillQuests(p);
if(p.qmsg&&(p.qm=(p.qm??6)-dt)<=0){delete p.qmsg;delete p.qm}
if(p.h<=0){p.q=null;continue}
if(p.off)continue;
if(!p.q)p.q=nextObjective(W,p,rnd);
else if(done(W,p,rnd)){reward(W,p,objectiveText(p.q),rnd);p.q=nextObjective(W,p,rnd)}
evolution(p);trackLegacy(p,W.time);
// avisa uma vez quando o objetivo de longo prazo abre
if(canLay(p)&&!p.layTold){p.layTold=1;msg(p,'Sua linhagem pode seguir: vá a um ninho e ponha um ovo (veja Ajustes → Legado).')}}}
