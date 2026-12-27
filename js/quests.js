// Diversão (Fase 6): objetivos curtos, eventos da ilha e evolução visível.
// Sem DOM; só o anfitrião executa (dentro de sim). Campos novos são opcionais:
// save antigo sem eles continua válido (fillQuests completa).
import {SP} from './rules.js';
import {LANDMARKS} from './world.js';
import {stage,STAGES} from './survival.js';
export const PLACES=[...LANDMARKS.filter(l=>l.n!='Clareira do Ninho'),
{n:'Arco de Pedra',x:10,z:-35},{n:'Cristais do Lago',x:66,z:42}];
export const EVENTS={
migracao:{n:'Migração da manada',dur:140,txt:'Herbívoros atravessam a Planície dos Gigantes',x:30,z:170},
frutas:{n:'Chuva de frutas',dur:120,txt:'Os arbustos frutificam depressa em toda a ilha',x:4,z:-20},
alfa:{n:'Predador alfa',dur:150,txt:'Um predador alfa ronda a ilha — cuidado (ou coragem)',x:0,z:0},
luacheia:{n:'Lua cheia',dur:160,txt:'Noite clara: os animais enxergam e se mexem mais',x:4,z:-20},
lago:{n:'Lago generoso',dur:130,txt:'O Lago Espelho atrai animais e matar a sede lá revigora',x:78,z:68}};
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function fillQuests(p){if(!p)return p;
p.q??=null;p.qn??=0;p.qc??=0;
if(p.q&&!p.q.kind)p.q=null;return p}
export const fillEvent=W=>{W.ev??={k:'',t:0,next:150,id:0,x:0,z:0};return W.ev};
const ach=(p,id)=>{p.ach??=[];if(p.ach.includes(id))return'';p.ach.push(id);return id};
// próximo objetivo: um de cada vez, conforme necessidade, dieta e estágio
export function nextObjective(W,p,rnd=Math.random){fillQuests(p);const s=SP[p.k],night=W.time<.23||W.time>.7;
const other=W.p.find(o=>o&&o!==p&&o.h>0);
const explore=()=>{const far=PLACES.filter(l=>dist(p,l)>70&&!(p.visited||[]).includes(l.n));
const pool=far.length?far:PLACES.filter(l=>dist(p,l)>70);
const l=pool.length?pool[Math.floor(rnd()*pool.length)]:PLACES[0];
return{kind:'explore',text:l.n,x:l.x,z:l.z}};
const eat=()=>s.meat?{kind:'hunt',text:'Cace e coma uma presa',base:Math.round(p.f)}:{kind:'eat',text:'Coma nos arbustos frutíferos',base:Math.round(p.f)};
if(p.w<50)return{kind:'drink',text:'Beba água doce',base:Math.round(p.w)};
if(p.f<50)return eat();
switch(p.qn%5){
case 0:return explore();
case 1:return p.g<97?{kind:'grow',text:'Cresça até '+(Math.min(100,Math.ceil(p.g+3)))+'% (coma, beba e descanse)',need:Math.min(100,Math.round((p.g+3)*10)/10)}:explore();
case 2:return other&&dist(p,other)>35?{kind:'companion',text:'Encontre seu companheiro'}:eat();
case 3:return night?{kind:'night',text:'Sobreviva até o amanhecer',saw:1}:explore();
default:return p.w<75?{kind:'drink',text:'Beba água doce',base:Math.round(p.w)}:eat()}}
function reward(W,p,title,rnd){p.qn++;p.qc++;
p.g=cl(p.g+1.2);p.h=cl(p.h+8);p.e=cl(p.e+30);p.en=cl((p.en??100)+20);
const first={explore:'Explorador',hunt:'Caçador',night:'Sobreviveu à noite',companion:'Juntos de novo'}[p.q?.kind];
const got=p.qn==1?'Primeiro objetivo':first&&p.qn<=6?first:'';
const novo=got?ach(p,got):'';
p.qmsg='Objetivo cumprido: '+title+' (+crescimento, +fôlego)'+(novo?' · Conquista: '+novo:'');
p.q=null}
function done(W,p,rnd){const q=p.q;if(!q||p.h<=0)return false;const other=W.p.find(o=>o&&o!==p);
switch(q.kind){
case 'explore':if(dist(p,q)<38){const n=q.text;p.visited??=[];if(!p.visited.includes(n))p.visited.push(n);return true}return false;
case 'drink':return p.w>=Math.min(92,(q.base??0)+20);
case 'eat':case 'hunt':return p.f>=Math.min(92,(q.base??0)+12);
case 'grow':return p.g>=q.need;
case 'companion':return!!other&&dist(p,other)<14;
case 'night':if(W.time<.23||W.time>.77)q.saw=1;return!!q.saw&&W.time>=.27&&W.time<.45;
default:return false}}
// evolução: cruzar de estágio é celebrado e recompensado
function evolution(p){const st=stage(p.g);if(p.qseen===undefined){p.qseen=st;return}if(st<=p.qseen)return;p.qseen=st;p.qc++;
p.e=cl(p.e+40);p.en=100;p.h=cl(p.h+12);
const novo=ach(p,'Virou '+STAGES[st]);
p.qmsg='Você virou '+STAGES[st]+'! Maior, mais forte e mais rápido.'+(novo?' · Conquista: '+novo:'')}
// ---------- eventos da ilha (estado oficial, iguais nos dois aparelhos) ----------
function startEvent(W,rnd){const ev=fillEvent(W),night=W.time<.23||W.time>.77;
const kinds=Object.keys(EVENTS).filter(k=>k!='luacheia'||night);
ev.k=kinds[Math.floor(rnd()*kinds.length)];const d=EVENTS[ev.k];
ev.t=d.dur;ev.id++;ev.x=d.x;ev.z=d.z;delete ev.next;
if(ev.k=='alfa'){const preds=W.a.filter(a=>a.h>0&&SP[a.k].meat);
const a=preds[Math.floor(rnd()*preds.length)];if(a){a.alfa=1;ev.x=a.x;ev.z=a.z}}
return ev}
function endEvent(W){const ev=fillEvent(W);ev.k='';ev.t=0;
for(const a of W.a)delete a.alfa}
export function stepEvent(W,dt,rnd=Math.random){const ev=fillEvent(W);
if(ev.k){ev.t-=dt;
if(ev.k=='frutas')for(let i=0;i<W.b.length;i++)if(W.b[i]<100)W.b[i]=Math.min(100,W.b[i]+dt*2.5);
if(ev.k=='alfa'){const a=W.a.find(a=>a.alfa);if(a&&a.h>0){ev.x=a.x;ev.z=a.z}else if(!a||a.h<=0)ev.t=Math.min(ev.t,5)}
if(ev.k=='lago')for(const p of W.p)if(p&&p.h>0&&dist(p,ev)<55&&p.kind=='drink'&&p.act>.9&&!p.lagoBonus){
p.lagoBonus=1;p.w=cl(p.w+20);p.h=cl(p.h+5)}
for(const p of W.p)if(p&&p.kind!='drink')p.lagoBonus=0;
if(ev.t<=0){endEvent(W);ev.next=240+rnd()*180}}
else{ev.next=(ev.next??150)-dt;if(ev.next<=0)startEvent(W,rnd)}
return ev}
export const eventInfo=W=>{const ev=W.ev;if(!ev?.k)return null;
return{k:ev.k,n:EVENTS[ev.k].n,txt:EVENTS[ev.k].txt,t:Math.max(0,ev.t),x:ev.x,z:ev.z,id:ev.id}};
// passo principal: chamado pelo sim do anfitrião a cada tick
export function stepQuests(W,world,dt,rnd=Math.random){stepEvent(W,dt,rnd);
for(const p of W.p){if(!p||p.bot)continue;fillQuests(p);
if(p.h<=0){p.q=null;continue}
if(p.off)continue;
if(!p.q)p.q=nextObjective(W,p,rnd);
else if(done(W,p,rnd)){reward(W,p,p.q.text,rnd);p.q=nextObjective(W,p,rnd)}
evolution(p)}}
