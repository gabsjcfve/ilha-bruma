// IA do ecossistema (Etapa E), sem DOM. Só o anfitrião executa.
import {SP,reach,modeOf} from './rules.js';
import {jumpDuration} from './pose.js';
import {wound,meatOf,power} from './survival.js';
import {spot,waterSpot,SWIM_MIN} from './world.js';
import {ensureMotion,stepFly,stepSwim,flyCollide,surfaceAt,swimBand} from './motion.js';
import {SpatialGrid,decideEvery} from './graphics.js';
// habitats entre os quais o pterodactilo selvagem voa (1.10.0)
export const FLY_HABITATS=[[60,-780],[-640,-430],[700,-255],[690,600],[-140,790],[-578,412],[200,-400],[-336,292]];
const T=(o)=>({sight:32,hear:45,smell:40,power:10,walk:2,run:6,eat:3,give:10,...o});
// pack: caça em grupo; herd: manada; terr: raio defendido; eat: ritmo de pasto
export const TRAITS=[T({meat:1,pred:1,herd:1,pack:1,sight:40,smell:90,power:11,walk:3,run:10,give:12}),T({herd:1,alarm:1,sight:38,hear:70,power:6,walk:2.5,run:8}),
T({terr:18,charge:1.3,power:22,run:7}),T({meat:1,pred:1,terr:30,patrol:90,sight:55,smell:140,power:34,walk:2.5,run:9.5,give:10}),T({terr:12,sight:28,power:18,walk:1.8,run:5.5}),T({herd:1,sight:40,power:24,walk:1.5,run:4,eat:2}),
T({meat:1,pred:1,terr:26,patrol:70,sight:48,smell:120,power:32,walk:2.4,run:8.5,give:10}), // espinossauro: rios/pântano
T({meat:1,pred:1,sight:60,hear:50,smell:70,power:9,walk:4,run:11,give:8}), // pterodáctilo: céu/praia
T({meat:1,pred:1,terr:20,sight:36,smell:80,power:20,walk:3,run:8,give:10})]; // plesiossauro: lagos/rios fundos
export const size=e=>SP[e.k].len*(e.g===undefined?1:.42+e.g*.0062);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
// --- 2.0 mundo vivo: coesao de manada/bando e idle com comportamento ---
// Campos novos sao INTERNOS do anfitriao (bt/beh/look/stillT/spd/restCd):
// o snapshot (net.js slim) e whitelist e nao os envia; save antigo ganha
// padrao via ??= no ecosystem. Protocolo inalterado.
const idNum=a=>{const n=parseInt(String(a.id||'a0').slice(1));return Number.isFinite(n)?n:0};
// vaga do animal na manada: centroide dos companheiros + deslocamento
// estavel por id (anel de 5-10 m) — coesao sem empilhar todo mundo no centro
export function herdSlot(a,mates){if(!mates.length)return null;
let cx=0,cz=0;for(const m of mates){cx+=m.x;cz+=m.z}cx/=mates.length;cz/=mates.length;
const ang=idNum(a)*2.399963,rad=5+(idNum(a)%4)*1.7; // angulo aureo: vagas espalhadas
return{x:cx+Math.sin(ang)*rad,z:cz+Math.cos(ang)*rad,cx,cz,
spread:Math.max(...mates.map(m=>Math.hypot(m.x-cx,m.z-cz)))}}
// plano de idle: ninguem parado sem motivo. Pesos por dieta/modo/hora;
// duracao limitada (4-9 s) p/ o comportamento sempre girar.
export function idlePlan(a,rnd=Math.random,night=false){const c=TRAITS[a.k],mode=modeOf(a.k);
const table=mode=='fly'?[['olhar',3],['descansar',night?4:1.5],['passo',2]]
:mode=='swim'?[['mergulho',3],['passo',3],['olhar',1.5],['descansar',night?2:.6]]
:!c.meat?[['pastar',4],['olhar',2],['passo',2.5],['cocar',1.2],['descansar',night?3.5:1]]
:[['farejar',2.5],['olhar',2.5],['passo',3],['cocar',1],['descansar',night?3:1.2]];
let tot=0;for(const[,w]of table)tot+=w;let r=rnd()*tot,beh=table[0][0];
for(const[b,w]of table){if((r-=w)<=0){beh=b;break}}
return{beh,dur:4+rnd()*5}}
// linha livre: troncos, rochas e morros bloqueiam
export function line(world,a,b){const d=dist(a,b),h0=world.H?.(a.x,a.z)??0,h1=world.H?.(b.x,b.z)??0;
for(let t=1;t<d-1;t++){const f=t/d,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
if((world.H?.(x,z)??0)>h0+(h1-h0)*f+2.5||world.nearby?.(x,z,3).some(o=>o.r>.4&&Math.hypot(o.x-x,o.z-z)<o.r))return false}return true}
export function sees(world,W,a,t){const d=dist(a,t),night=W.time<.23||W.time>.77;
const range=TRAITS[a.k].sight*(night?(W.ev?.k=='luacheia'?.8:.55):1)*(1-.5*(W.fog||0))*(world.biome?.(t.x,t.z)=='jungle'?.6:1)*(t.rest?.6:1);
return d<range&&(d<6||Math.cos(angle(a,t)-a.r)>-.2)&&line(world,a,t)}
export const hears=(a,t)=>dist(a,t)<TRAITS[a.k].hear*(t.loud>0?1.6:t.run?.7:t.moving?.25:t.act>0&&t.kind=='atk'?.8:.1);
export const viable=(a,t,pack=0)=>t.k!==a.k&&size(t)<=size(a)*(pack?1.7:1.2);
export function hit(a,t,rnd){const dmg=TRAITS[a.k].power*(a.alfa?1.5:1)*Math.max(.2,Math.min(1.3,size(a)/size(t)));
a.act=1.2;a.kind='atk';a.ac++;t.h=Math.max(0,t.h-dmg);t.hurt=.4;
if(t.g===undefined){t.bl=Math.min(60,(t.bl||0)+dmg*.4);if(!t.h)t.age=0}else wound(t,dmg,rnd)}
// pontos de água doce do mundo, calculados uma vez
const shores=new WeakMap();
const fresh=(world,x,z,r)=>world.drink?!!world.drink(x,z,r):world.depth(x,z)>.05;
function water(a,world){let l=shores.get(world);if(!l){l=[];for(let x=-640;x<=640;x+=8)for(let z=-640;z<=640;z+=8){const d=world.depth(x,z);if(d>.1&&d<1&&(world.slope?.(x,z)??0)<.6&&fresh(world,x,z,1))l.push({x,z})}shores.set(world,l)}
// distância, com punição se houver água funda no caminho
const cost=p=>{let c=dist(a,p);for(let i=1;i<8;i++)if(world.depth(a.x+(p.x-a.x)*i/8,a.z+(p.z-a.z)*i/8)>1.2)c+=60;return c};
return l.slice().sort((p,q)=>dist(a,p)-dist(a,q)).slice(0,12).sort((p,q)=>cost(p)-cost(q))[0]||null}
const nearestBush=(W,world,a)=>{let best=-1,d=1e9;(world.bushes||[]).forEach(([x,z],i)=>{const q=Math.hypot(x-a.x,z-a.z);if(W.b[i]>0&&q<d){d=q;best=i}});return best};
// agua doce navegavel (p/ o plesiossauro beber sem sair da rede: no mar
// nao bebe, volta ao rio/lago mais perto nadando)
const freshNet=new WeakMap();
function freshSwim(a,world){let l=freshNet.get(world);
if(!l){l=[];for(let x=-640;x<=640;x+=8)for(let z=-640;z<=640;z+=8)
if(world.level(x,z)>0&&world.depth(x,z)>=.5&&world.inSwimNet(x,z))l.push({x,z});freshNet.set(world,l)}
return l.slice().sort((p,q)=>dist(a,p)-dist(a,q))[0]||null}
// presa/carcaca alcancavel p/ quem so nada: na agua ou na beirinha
const inReachOfWater=(world,t)=>world.depth(t.x,t.z)>.05||
[[4,0],[-4,0],[0,4],[0,-4]].some(([dx,dz])=>world.depth(t.x+dx,t.z+dz)>=SWIM_MIN);
export function decide(W,world,a,live,rnd=Math.random,pool=null){
live.forEach((t,i)=>t.id??='x'+i);
const c=TRAITS[a.k],low=a.h<SP[a.k].hp*.45,set=(s,t,dir)=>{a.s=s;a.to=t?{x:t.x,z:t.z}:null;a.tg=t?.id??null;if(dir!==undefined)a.dir=dir};
const near=(pool||live).filter(t=>t!==a&&t.id!==a.id&&t.h>0&&dist(a,t)<150).sort((p,q)=>dist(a,p)-dist(a,q));
const mates=near.filter(t=>t.k===a.k&&t.g===undefined&&dist(a,t)<30),pack=c.pack?mates.length:0;
const farP=W.p.some(Boolean)&&W.p.every(q=>!q||q.off||dist(a,q)>260);
const noticed=near.filter(t=>(!farP||t.g!==undefined||t.k===a.k)&&(sees(world,W,a,t)||hears(a,t)));
// eventos conduzidos (item 7): T-Rex aproxima de verdade (investiga de
// longe, espreita no meio, caça normal de perto); predador do ninho ruma
// aos ovos e só desvia p/ brigar com quem chegar perto dele
const preyP=live.filter(t=>t.g!==undefined&&t.h>0&&!t.off).sort((x,y)=>dist(a,x)-dist(a,y));
if(a.trexEv&&preyP.length&&a.h>SP[a.k].hp*.25){const t=preyP[0],d=dist(a,t);
if(d>55)return set('Investigating',t);if(d>26)return set('Stalking',t);a.hu=Math.max(a.hu||0,75)}
if(a.nestEv&&W.ev?.k=='ninho'){const nest={x:W.ev.x,z:W.ev.z};
if(!preyP.length||dist(a,preyP[0])>14)return set(dist(a,nest)>8?'Investigating':'Alert',nest)}
let threat=noticed.find(t=>t.k!==a.k&&(c.meat?size(t)>size(a)*1.4:TRAITS[t.k].meat));
// carnivoro nao congela olhando herbivoro grande demais p/ cacar (so foge
// se ele atacar); alerta longo demais cansa e volta a viver (sem Alert eterno)
if(threat&&c.meat&&!TRAITS[threat.k].meat&&threat.s!='Attacking'&&dist(a,threat)>reach(a)+8)threat=null;
if(threat&&(a.stillT||0)>12&&dist(a,threat)>reach(a)+6)threat=null;
if(threat&&!c.meat&&size(threat)<size(a)*.5&&dist(a,threat)>reach(a)+6)threat=null; // gigante ignora predadorzinho longe
if(threat){a.alertT=8;const d=dist(a,threat),brave=!c.meat&&!low&&c.power>=10&&size(threat)<size(a)*(1.2+(c.herd?mates.length*.2:0));
if(c.alarm&&!(a.cry>0)){a.loud=2;a.cry=8}
if(brave)return set(d<Math.max(c.terr||0,reach(a)+6)?'Attacking':'Alert',threat);
return d<c.sight*.7||low?set('Fleeing',null,angle(threat,a)):set('Alert',threat)}
const scared=mates.find(t=>t.s=='Fleeing');if(scared)return set('Fleeing',null,scared.dir);
const caller=c.alarm&&mates.find(t=>t.loud>0);if(caller)return set('Alert',caller);
const wary=mates.find(t=>t.s=='Alert'&&t.to&&(t.alertT||0)>0);
if(wary&&!c.meat){a.alertT=Math.max(0,Math.min(2.5,wary.alertT-.5));return set('Alert',wary.to)}
if(c.meat){const body=(pool||live).filter(t=>t.g===undefined&&t.h<=0&&t.m>0&&dist(a,t)<c.smell&&(modeOf(a.k)!='swim'||inReachOfWater(world,t))).sort((p,q)=>dist(a,p)-dist(a,q))[0];
if(body){const rival=noticed.find(t=>TRAITS[t.k].meat&&t.k!==a.k&&size(t)<size(a)&&dist(t,body)<12);
if(rival&&dist(a,rival)<reach(a)+6)return set('Attacking',rival);
if(a.hu>30)return set(dist(a,body)<reach(a)+SP[body.k].len*.15?'Feeding':'Investigating',body)}
const old=near.find(t=>t.id===a.tg&&viable(a,t,pack)&&(modeOf(a.k)!='swim'||inReachOfWater(world,t)));
if((a.hu>(a.alfa?15:50)||old&&a.hunt)&&!(a.cool>0)){
if(a.st<25||a.chase>c.give){a.cool=20;a.chase=a.hunt=0;return set('Recovering')}
// plesiossauro so caca presa na agua/beirinha: nao persegue em terra
const mateHunt=c.pack?mates.find(t=>(t.s=='Chasing'||t.s=='Attacking')&&t.tg):null;
const shared=mateHunt?near.find(t=>t.id===mateHunt.tg&&viable(a,t,pack)):null;
const prey=old&&noticed.includes(old)?old:shared||noticed.find(t=>viable(a,t,pack)&&(modeOf(a.k)!='swim'||inReachOfWater(world,t)));
if(prey){const d=dist(a,prey);a.hunt=1;a.last={x:prey.x,z:prey.z};a.mem=8;return set(d<reach(a)+size(prey)*.2?'Attacking':d>20&&sees(world,W,a,prey)?'Stalking':'Chasing',prey)}
// perdeu a presa: vai até a última posição conhecida
if(old&&a.mem>0&&dist(a,a.last)>3){a.s='Investigating';a.to=a.last;return}
a.hunt=0;const scent=near.find(t=>viable(a,t,pack)&&dist(a,t)<c.smell*.4&&(modeOf(a.k)!='swim'||inReachOfWater(world,t)));if(scent)return set('Investigating',scent)}}
if(a.st<25||a.s=='Recovering'&&a.st<60)return set('Recovering');
if(a.th>60||a.s=='Drinking'&&a.th>10){if(fresh(world,a.x,a.z,reach(a)))return set('Drinking');
const w=modeOf(a.k)=='swim'?freshSwim(a,world):water(a,world);if(w)return set('Wander',w)}
if(!c.meat&&(a.hu>40||a.s=='Grazing'&&a.hu>10)){const i=nearestBush(W,world,a);
if(i<0)return set('Wander');const[x,z]=world.bushes[i];a.bush=i;return set(Math.hypot(x-a.x,z-a.z)<reach(a)?'Grazing':'Wander',{x,z})}
if((W.ev?.k=='migracao'||W.ev?.k=='lago')&&!c.meat){const i=parseInt((a.id||'a0').slice(1))||0,
t={x:W.ev.x+((i*37)%70-35),z:W.ev.z+((i*53)%70-35)};if(dist(a,t)>10)return set('Wander',t)}
// coesao: volta p/ sua vaga na manada/bando; separacao se apertado
if((c.herd||c.pack)&&mates.length){const slot=herdSlot(a,mates);
const close=mates.find(t=>dist(a,t)<2.6);
if(close)return set('Wander',{x:a.x+(a.x-close.x)*2,z:a.z+(a.z-close.z)*2});
if(slot&&Math.hypot(slot.x-a.x,slot.z-a.z)>(c.pack?11:13))return set('Wander',slot)}
if(c.patrol){a.home??={x:a.x,z:a.z};if(!a.route||dist(a,a.route)<8||rnd()<.01)a.route={x:a.home.x+(rnd()-.5)*c.patrol*2,z:a.home.z+(rnd()-.5)*c.patrol*2};return set('Wander',a.route)}
// idle vivo: comportamento com prazo (pastar/olhar/farejar/cocar/passo/
// mergulho/descansar). Parado tempo demais forca deslocamento curto.
const night=W.time<.23||W.time>.77;
if((a.stillT||0)>14&&modeOf(a.k)!='fly'){a.stillT=0;a.beh='passo';a.bt=6;
const d=rnd()*6.283,r=6+rnd()*8;return set('Wander',{x:a.x+Math.sin(d)*r,z:a.z+Math.cos(d)*r})}
if(a.bt>0&&a.beh){ // plano em curso: mantem ate o prazo
if(a.beh=='descansar')return set('Resting');
if(a.beh=='passo'||a.beh=='mergulho'){if(a.to&&dist(a,a.to)>2.2)return set('Wander',a.to);a.bt=0}
return set('Idle')}
const plan=idlePlan(a,rnd,night);a.beh=plan.beh;a.bt=plan.dur;
if(plan.beh=='descansar'&&!(a.restCd>0)){a.restCd=plan.dur+18;return set('Resting')}
if(plan.beh=='olhar')a.look=a.r+(rnd()-.5)*2.4;
if(plan.beh=='passo'||plan.beh=='mergulho'){const d=a.r+(rnd()-.5)*2.2,r=modeOf(a.k)=='swim'?10+rnd()*16:5+rnd()*9;
return set('Wander',{x:a.x+Math.sin(d)*r,z:a.z+Math.cos(d)*r})}
return set('Idle')}
function walk(a,world,dir,v,dt){const len=Math.min(SP[a.k].len,9),side=a.side??=1;
if(a.detour>0){a.detour-=dt;dir+=side*1.4}
const bx=a.x,bz=a.z;
for(const off of[0,.5,1.1,1.8,-.5,-1.1,-1.8,3]){const r=dir+off*side,x=a.x+Math.sin(r)*4,z=a.z+Math.cos(r)*4;
const mode=modeOf(a.k);if(mode!='fly'&&mode!='swim'&&(world.depth(x,z)>Math.min(1.2,world.maxDepth(len))||(world.slope?.(x,z)??0)>.9)||mode=='swim'&&world.depth(x,z)<SWIM_MIN&&world.depth(a.x,a.z)>=SWIM_MIN||mode!='fly'&&world.nearby?.(x,z,4).some(o=>o.r>.4&&Math.hypot(o.x-x,o.z-z)<o.r+1))continue;
a.r+=Math.atan2(Math.sin(r-a.r),Math.cos(r-a.r))*Math.min(1,dt*Math.max(2.2,7.5-SP[a.k].len*.42));
// anda para onde o corpo aponta (sem escorregar de lado) e freia na curva fechada
const ox=a.x,oz=a.z,vv=v*Math.max(.15,Math.cos(r-a.r));
const nx=a.x+Math.sin(a.r)*vv*dt,nz=a.z+Math.cos(a.r)*vv*dt;
if(mode=='fly'&&a.air){const[fx,fz]=flyCollide(a,world,nx,nz,1.1);a.x=fx;a.z=fz;break}
const groundedFly=mode=='fly'&&world.depth(a.x,a.z)<=.25;
if(world.move(a,nx,nz,len,groundedFly?undefined:mode)){if(mode||world.depth(a.x,a.z)<=1.2)break;a.x=ox;a.z=oz}}
// preso: troca o lado do desvio e contorna
if(Math.hypot(a.x-bx,a.z-bz)<v*dt*.3){if((a.stuck=(a.stuck||0)+dt)>1){a.side=-side;a.detour=2;a.stuck=0}}else a.stuck=0}
export function ecosystem(W,world,dt,rnd=Math.random){
W.p.forEach((p,i)=>p&&(p.id='p'+i));W.a.forEach((a,i)=>a.id??='a'+i);
const players=W.p.filter(p=>p&&!p.off),live=players.concat(W.a);for(const p of players)p.loud-=dt;
// etapa3: busca espacial das entidades vivas (world.nearby cobre os
// solidos do terreno; isto cobre animais/jogadores, que se movem)
const grid=new SpatialGrid(40).rebuild(live),cand=[];
for(const a of W.a){a.act-=dt;a.hurt-=dt;a.bt=Math.max(0,(a.bt||0)-dt);a.restCd=Math.max(0,(a.restCd||0)-dt);a.alertT=Math.max(0,(a.alertT||0)-dt);a.jump=Math.max(0,(a.jump||0)-dt);a.jcd=Math.max(0,(a.jcd||0)-dt);a.loud-=dt;a.cry-=dt;a.cool-=dt;a.mem-=dt;
if(a.h<=0){a.s='Dead';a.run=a.rest=0;a.age=(a.age||0)+dt;if((a.m-=dt*.2)<=0){[a.x,a.z]=a.k==8?waterSpot(world,rnd,a.away):spot(world,rnd,a.b,a.away);Object.assign(a,{h:SP[a.k].hp,m:meatOf(SP[a.k].hp),age:0,s:'Idle',tg:null,hunt:0,chase:0,bl:0,hu:20,th:20,vy:0,br:100});ensureMotion(a,world,modeOf(a.k));if(a.k==7){a.air=1;a.y=world.H(a.x,a.z)+26}}continue}
const c=TRAITS[a.k];a.hu??=rnd()*70;a.th??=rnd()*60;a.st??=100;a.s??='Idle';
// plesiossauro selvagem encalhado/spawn errado volta p/ a rede navegavel
if(modeOf(a.k)=='swim'&&world.depth(a.x,a.z)<SWIM_MIN){[a.x,a.z]=world.nearestSwim(a.x,a.z);a.tg=null;a.hunt=0;a.s='Idle'}
a.hu=Math.min(100,a.hu+dt*(c.meat?.25:.35));a.th=Math.min(100,a.th+dt*.3);
if(a.bl>0){a.h=Math.max(0,a.h-a.bl*.02*dt);a.bl=Math.max(0,a.bl-dt*.5);if(!a.h){a.age=0;continue}}
const dPlayer=players.length?Math.min(...players.map(p=>dist(a,p))):9999,far=dPlayer>260;
// longe: decide pouco e anda devagar, mas continua vivendo (3 faixas)
ensureMotion(a,world,modeOf(a.k));
if((a.tk=(a.tk??rnd())-dt)<=0){a.tk=decideEvery(dPlayer);
decide(W,world,a,live,rnd,grid.query(a.x,a.z,160,cand))}
// pterodactilo selvagem: voa entre habitats quando nao esta cacando/fugindo
if(a.k==7&&(['Idle','Wander'].includes(a.s)||a.s=='Recovering'&&a.st>=55)){
a.hab??=((a.id?parseInt(a.id.slice(1))||0:0)%FLY_HABITATS.length);
let[hx,hz]=FLY_HABITATS[a.hab];
if(Math.hypot(hx-a.x,hz-a.z)<45){a.hab=(a.hab+1)%FLY_HABITATS.length;[hx,hz]=FLY_HABITATS[a.hab]}
a.s='Wander';a.to={x:hx,z:hz};a.tg=null}
if(a.s=='Fleeing'&&a.ps!='Fleeing'&&!(a.jcd>0)&&!(a.jump>0)){a.jump=jumpDuration(SP[a.k].len);a.jc=(a.jc||0)+1;a.jcd=14}a.ps=a.s;
let t=a.tg?live.find(t=>t.id===a.tg&&t!==a):null;if(a.tg&&(!t||t.h<=0&&a.s!='Feeding'&&a.s!='Investigating')){a.tg=null;a.hunt=0;a.tk=0;a.s='Idle';t=null}const s=a.s;
if(s=='Chasing'||s=='Attacking'&&c.meat)a.chase=(a.chase||0)+dt;else a.chase=Math.max(0,(a.chase||0)-dt);let v=0,dir=a.r;
if(s=='Fleeing'){v=c.run;dir=a.dir}else if(s=='Chasing'){v=c.run}else if(s=='Stalking'){v=c.walk*.7}else if(s=='Investigating'){v=c.walk*1.3}else if(s=='Wander'){v=c.walk}
if(a.to&&(v&&s!='Fleeing'||s=='Alert'||s=='Attacking'))dir=angle(a,t&&s!='Wander'?t:a.to);
if(s=='Alert'||s=='Attacking')a.r=dir;
if(s=='Attacking'&&t&&t.h>0){if(dist(a,t)>reach(a)+size(t)*.2||(Number.isFinite(t.y)&&Number.isFinite(a.y)&&Math.abs(t.y-a.y)>reach(a)+5))v=c.run*(c.charge||1);else if(a.act<=0&&line(world,a,t))hit(a,t,rnd)}
if(s=='Grazing'){const q=world.bushes?.[a.bush],left=W.b[a.bush]||0;
if(q&&left>0&&Math.hypot(q[0]-a.x,q[1]-a.z)<reach(a)+1){const bite=Math.min(left,a.hu,dt*c.eat);W.b[a.bush]=left-bite;a.hu-=bite;a.act=1;a.kind='eat';if(W.b[a.bush]<=0){a.s='Idle';a.tk=0}}else{a.s='Idle';a.tk=0}}
if(s=='Drinking'&&fresh(world,a.x,a.z,reach(a))){a.th=Math.max(0,a.th-dt*8);a.act=1;a.kind='drink'}
if(s=='Feeding'&&t&&t.m>0){const bite=Math.min(t.m,dt*3);t.m-=bite;a.hu=Math.max(0,a.hu-bite*3);a.act=1;a.kind='eat'}
if(a.st<=0)v=Math.min(v,c.walk);a.run=v>=c.run?1:0;a.rest=s=='Resting'||s=='Recovering'?1:0;
a.st=Math.max(0,Math.min(100,a.st+dt*(a.run?-7:a.rest?10:4)));
if(a.k==7&&a.air)v*=1.55; // cruzeiro de voo
const mass=Math.min(1,SP[a.k].len/20),acc=v>(a.spd||0)?3.2-1.9*mass:5.5-2.6*mass;
a.spd=Math.max(0,(a.spd||0)+Math.max(-acc*dt*3,Math.min(acc*dt*3,v-(a.spd||0))));
if(s=='Idle'||s=='Resting'||s=='Alert')a.stillT=(a.stillT||0)+dt;else a.stillT=0;
if(s=='Idle'&&a.beh){if(a.beh=='olhar'&&Number.isFinite(a.look))
a.r+=Math.atan2(Math.sin(a.look-a.r),Math.cos(a.look-a.r))*Math.min(1,dt*1.1);
else if(['pastar','farejar','cocar'].includes(a.beh)&&a.act<=0){a.act=.9;a.kind='eat'}}
if(a.spd>.05&&!a.rest)walk(a,world,dir,far?a.spd*.5:a.spd,dt);
// vertical real: voo (decola, plana, pousa p/ comer/beber/descansar)
// e nado (superficie p/ beber, mergulho p/ cacar/fugir)
if(a.k==7){const surf=surfaceAt(world,a.x,a.z);
const land=['Feeding','Drinking','Resting','Recovering'].includes(s);
let targetY;
if(land)targetY=surf;
else if(s=='Fleeing')targetY=surf+36;
else if(s=='Chasing'||s=='Attacking'||s=='Stalking')targetY=(t&&Number.isFinite(t.y)?t.y:surf)+3;
else targetY=surf+26+((a.hab||0)%3)*9;
const vert=!a.air?(land?0:1):Math.max(-1,Math.min(1,(targetY-a.y)/7));
stepFly(a,world,dt,{vert,forward:v>1?1:0,stamina:a.st});
a.st=Math.max(0,Math.min(100,a.st+dt*(a.air?(vert>0?-6:-1.2):6)))}
if(a.k==8){const[bottom,top,lvl]=swimBand(a,world);
let targetY=top;
if(s=='Fleeing')targetY=bottom+.4;
else if(s=='Chasing'||s=='Attacking'||s=='Stalking'||s=='Investigating')targetY=Math.max(bottom,Math.min(top,lvl-2.4));
else if(s=='Wander'||s=='Idle'){const cyc=Math.sin((a.bt||0)*.9+idNum(a)*1.7);
targetY=Math.max(bottom,Math.min(top,lvl-(a.beh=='mergulho'?1.9+cyc*1.1:1.3+cyc*.7)))}
stepSwim(a,world,dt,{vert:Math.max(-1,Math.min(1,(targetY-a.y)/2.5))})}
if(dPlayer<260)for(const o of grid.query(a.x,a.z,14,cand)){if(o.g!==undefined)continue;const d=dist(a,o),min=(SP[a.k].len+SP[o.k].len)*.2;if(o!==a&&d<min&&d>.01){const x=a.x+(a.x-o.x)/d*dt*2,z=a.z+(a.z-o.z)/d*dt*2;if(modeOf(a.k)||world.depth(x,z)<.8){const ox=a.x,oz=a.z;world.move(a,x,z,Math.min(SP[a.k].len,9),modeOf(a.k));if(!modeOf(a.k)&&world.depth(a.x,a.z)>1.2){a.x=ox;a.z=oz}}}}}}
