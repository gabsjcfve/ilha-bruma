// IA do ecossistema (Etapa E), sem DOM. Só o anfitrião executa.
import {SP,reach,modeOf} from './rules.js';
import {jumpDuration} from './pose.js';
import {wound,meatOf,power,stage} from './survival.js';
import {stageScale,stageResist} from './growth.js';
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
export const size=e=>SP[e.k].len*(e.g===undefined?(e.sc||1):stageScale(e.g));
// etapa5: filhote selvagem nas especies de manada/bando. A escala deriva
// do indice+especie (mesma conta nos dois aparelhos, sem campo novo na
// rede: protocolo continua 12); o save guarda sc e save antigo = adulto.
export const youngScale=(i,k)=>(k==0||k==1||k==5)&&i%3==2?.58:1;
export const isYoung=e=>(e.sc||1)<.8;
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
export function hit(a,t,rnd){let dmg=TRAITS[a.k].power*(a.alfa?1.5:1)*Math.max(.2,Math.min(1.3,size(a)/size(t)));
// etapa6: resistencia do estagio, escudo do apato e filhote protegido
// junto do companheiro (multiplayer jogavel p/ quem acabou de nascer)
if(t.g!==undefined)dmg*=stageResist(t.g)*((t.shieldT||0)>0?.5:1)*(t.buddy&&stage(t.g)==0?.6:1);
a.act=1.2;a.kind='atk';a.ac++;t.h=Math.max(0,t.h-dmg);t.hurt=.4;if(t.g!==undefined)t.combatT=8;
if(t.g===undefined){t.bl=Math.min(60,(t.bl||0)+dmg*.4);if(!t.h)t.age=0}else wound(t,dmg,rnd)}
// pontos de água doce do mundo, calculados uma vez
const shores=new WeakMap();
const fresh=(world,x,z,r)=>world.drink?!!world.drink(x,z,r):world.depth(x,z)>.05;
function water(a,world){let l=shores.get(world);if(!l){l=[];for(let x=-640;x<=640;x+=8)for(let z=-640;z<=640;z+=8){const d=world.depth(x,z);if(d>.1&&d<1&&(world.slope?.(x,z)??0)<.6&&fresh(world,x,z,1))l.push({x,z})}shores.set(world,l)}
// distância, com punição se houver água funda no caminho
const cost=p=>{let c=dist(a,p);for(let i=1;i<8;i++)if(world.depth(a.x+(p.x-a.x)*i/8,a.z+(p.z-a.z)*i/8)>1.2)c+=60;return c};
return l.slice().sort((p,q)=>dist(a,p)-dist(a,q)).slice(0,12).sort((p,q)=>cost(p)-cost(q))[0]||null}
// arbusto so vale a viagem com comida de verdade: esgotado regrowna
// 0,03/passo e prendia o herbivoro em loop decide->Grazing->Idle
// (observacao etapa5: tricerátopo 111 s parado no arbusto vazio)
const nearestBush=(W,world,a)=>{let best=-1,d=1e9;(world.bushes||[]).forEach(([x,z],i)=>{const q=Math.hypot(x-a.x,z-a.z);if(W.b[i]>2.5&&q<d){d=q;best=i}});return best};
// etapa5 descanso seguro: cobertura perto, chao plano e seco, longe de
// predador percebido. Candidatos em anel; se nenhum melhora o atual,
// descansa onde esta (sem peregrinar).
export function safeRestSpot(world,a,near=[]){const mode=modeOf(a.k);
const score=(x,z)=>{let v=0;const d=world.depth?.(x,z)??0,sl=world.slope?.(x,z)??0;
if(mode=='swim')v+=d>=SWIM_MIN?3:-9;else if(mode!='fly')v+=d>.25?-9:d>0?-1:2;
v-=Math.min(4,sl*4);
const cover=world.nearby?.(x,z,14).filter(o=>o.r>.4).length||0;
v+=Math.min(3,cover*.8);
for(const t of near)if(TRAITS[t.k]?.meat&&t.k!==a.k)v-=Math.max(0,4-Math.hypot(t.x-x,t.z-z)/18);
return v};
let best={x:a.x,z:a.z},bs=score(a.x,a.z);
for(let i=0;i<8;i++){const an=i/8*6.283,x=a.x+Math.sin(an)*13,z=a.z+Math.cos(an)*13,sc=score(x,z)-.7;
if(sc>bs){bs=sc;best={x,z}}}
return{...best,safe:bs>=2.2,here:best.x===a.x&&best.z===a.z}}
// etapa5 fontes novas p/ herbivoro: pasto local (lento) e ramoneio em
// arvore (alto, p/ apatossauro/parassauro). Sem estado novo: a sessao
// esgota o retalho (grazeCd) e o animal procura outro lugar.
export function grazeSource(world,a){const b=world.biome?.(a.x,a.z);
if((world.depth?.(a.x,a.z)??0)>.25||(world.slope?.(a.x,a.z)??0)>.8)return null;
const tree=world.nearby?.(a.x,a.z,7).some(o=>['tall','tall2','ancient','fernwood','palm','umbrella'].includes(o.kind));
if(tree&&(a.k==5||a.k==1))return'browse';
return['plain','clearing','fernwood','forest','jungle','river'].includes(b)?'grass':null}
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
if(c.alarm&&!(a.cry>0)){a.loud=2;a.cry=8;a.call=(a.call||0)+1}
// etapa5 manada protege filhote/vulneravel: adulto se poe entre a
// ameaca e o companheiro jovem ou ferido, chama e enfrenta se preciso
const vuln=(c.herd||c.pack)&&!isYoung(a)&&!low?mates.find(t=>(isYoung(t)||t.h<SP[t.k].hp*.4)&&dist(t,threat)<30):null;
if(vuln){const gx=(threat.x+vuln.x)/2,gz=(threat.z+vuln.z)/2;
if(!(a.cry>0)){a.loud=2;a.cry=8;a.call=(a.call||0)+1}
if(d<reach(a)+6||dist(a,vuln)<7&&d<reach(a)+14)return set('Attacking',threat);
return set('Wander',{x:gx,z:gz})}
// etapa5 territorio perceptivel: aviso antes do ataque (encara, chama,
// cava o chao) — so ataca se o intruso insistir e fechar distancia
if(c.terr&&d<c.terr&&d>reach(a)+4&&!low&&!(a.warnCd>0)){
if(a.warnFor!==threat.id){a.warnFor=threat.id;a.warnT=6;a.warnCd=35;a.loud=2;a.call=(a.call||0)+1;a.act=1.2;a.kind='call';return set('Alert',threat)}
if(a.warnT>0)return set('Alert',threat)}
if(brave)return set(d<Math.max(c.terr||0,reach(a)+6)?'Attacking':'Alert',threat);
return d<c.sight*.7||low?set('Fleeing',null,angle(threat,a)):set('Alert',threat)}
// etapa5 territorio (predador sem fome / intruso qualquer): avisa antes
if(c.terr&&!low&&a.hu<80&&a.th<80&&(a.stillT||0)<14){const intr=noticed.find(t=>t.k!==a.k&&dist(a,t)<c.terr&&dist(a,t)>reach(a)+4&&!(c.meat&&a.hu>45&&viable(a,t,pack)));
if(intr&&a.warnFor===intr.id&&!(a.warnT>0)&&dist(a,intr)>=c.terr*.7){/* habituou: intruso nao fechou, volta a viver */}
else if(intr&&!(a.warnCd>0&&a.warnFor!==intr.id)){
if(a.warnFor!==intr.id){a.warnFor=intr.id;a.warnT=6;a.warnCd=35;a.loud=2;a.call=(a.call||0)+1;a.act=1.2;a.kind='call'}
a.alertT=8;return set(a.warnT>0?'Alert':'Attacking',intr)}}
// etapa5 investigar sons: chamado/ataque ouvido vira investigacao
// (presa ja fugiu do predador acima; aqui e curiosidade cautelosa)
const sound=near.find(t=>t.k!==a.k&&t.loud>0&&hears(a,t)&&dist(a,t)>8);
if(sound&&!(a.investCd>0)&&(!c.meat||a.hu>30)){a.investCd=25;return set('Investigating',sound)}
// etapa5 anti-preso: rota de fuga persiste contra patrulha/manada
if(a.escapeT>0&&a.escape){if(dist(a,a.escape)<4){a.escapeT=0;a.escape=null}
else return set('Wander',a.escape)}
const scared=mates.find(t=>t.s=='Fleeing');if(scared)return set('Fleeing',null,scared.dir);
const caller=c.alarm&&mates.find(t=>t.loud>0);if(caller&&(a.stillT||0)<10)return set('Alert',caller);
const wary=mates.find(t=>t.s=='Alert'&&t.to&&(t.alertT||0)>0);
if(wary&&!c.meat&&(a.stillT||0)<10){a.alertT=Math.max(0,Math.min(2.5,wary.alertT-.5));return set('Alert',wary.to)}
if(c.meat){const body=(pool||live).filter(t=>t.g===undefined&&t.h<=0&&t.m>0&&dist(a,t)<c.smell&&(modeOf(a.k)!='swim'||inReachOfWater(world,t))).sort((p,q)=>dist(a,p)-dist(a,q))[0];
if(body){const rival=noticed.find(t=>TRAITS[t.k].meat&&t.k!==a.k&&size(t)<size(a)&&dist(t,body)<12);
if(rival&&dist(a,rival)<reach(a)+6)return set('Attacking',rival);
if(a.hu>30)return set(dist(a,body)<reach(a)+SP[body.k].len*.15?'Feeding':'Investigating',body)}
const old=near.find(t=>t.id===a.tg&&viable(a,t,pack)&&(modeOf(a.k)!='swim'||inReachOfWater(world,t)));
if((a.hu>(a.alfa?30:45))&&!(a.cool>0)){ // etapa5: caca so com fome
if(a.st<25||a.chase>c.give){a.cool=20;a.chase=a.hunt=0;return set('Recovering')}
// plesiossauro so caca presa na agua/beirinha: nao persegue em terra
const mateHunt=c.pack?mates.find(t=>(t.s=='Chasing'||t.s=='Attacking')&&t.tg):null;
const shared=mateHunt?near.find(t=>t.id===mateHunt.tg&&viable(a,t,pack)):null;
const prey=old&&noticed.includes(old)?old:shared||noticed.find(t=>viable(a,t,pack)&&(modeOf(a.k)!='swim'||inReachOfWater(world,t)));
if(prey){const d=dist(a,prey);a.hunt=1;a.last={x:prey.x,z:prey.z};a.mem=8;return set(d<reach(a)+size(prey)*.2?'Attacking':d>20&&sees(world,W,a,prey)?'Stalking':'Chasing',prey)}
// perdeu a presa: vai até a última posição conhecida
if(old&&a.mem>0&&dist(a,a.last)>3){a.s='Investigating';a.to=a.last;return}
a.hunt=0;const scent=near.find(t=>viable(a,t,pack)&&dist(a,t)<c.smell*.4&&(modeOf(a.k)!='swim'||inReachOfWater(world,t)));if(scent)return set('Investigating',scent)}}
if(a.st<25||a.s=='Recovering'&&a.st<60){const spot=safeRestSpot(world,a,near);
if(!spot.here&&a.st>12)return set('Wander',spot);return set('Recovering')}
if(a.th>60||a.s=='Drinking'&&a.th>10){if(fresh(world,a.x,a.z,reach(a)))return set('Drinking');
const w=modeOf(a.k)=='swim'?freshSwim(a,world):water(a,world);if(w)return set('Wander',w)}
if(!c.meat&&(a.hu>40||a.s=='Grazing'&&a.hu>10)){const i=nearestBush(W,world,a);
const bd=i<0?1e9:Math.hypot(world.bushes[i][0]-a.x,world.bushes[i][1]-a.z);
// etapa5: sem arbusto bom por perto, pasta/ramoneia onde esta
const src=bd>55&&!(a.grazeCd>0)?grazeSource(world,a):null;
if(src){if(a.s!='Grazing'||a.bush>=0)a.grazeT=14;a.bush=-1;a.grazeSrc=src;return set('Grazing',{x:a.x,z:a.z})}
if(i<0){const s2=!(a.grazeCd>0)?grazeSource(world,a):null;
if(s2){a.bush=-1;a.grazeSrc=s2;if(a.s!='Grazing')a.grazeT=14;return set('Grazing',{x:a.x,z:a.z})}
return set('Wander')}
const[x,z]=world.bushes[i];a.bush=i;return set(bd<reach(a)?'Grazing':'Wander',{x,z})}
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
if(a.beh=='descansar'){const spot=safeRestSpot(world,a,near);
if(!spot.here)return set('Wander',spot);return set('Resting')}
if(a.beh=='passo'||a.beh=='mergulho'){if(a.to&&dist(a,a.to)>2.2)return set('Wander',a.to);a.bt=0}
return set('Idle')}
const plan=idlePlan(a,rnd,night);a.beh=plan.beh;a.bt=plan.dur;
if(plan.beh=='descansar'&&!(a.restCd>0)){a.restCd=plan.dur+18;const spot=safeRestSpot(world,a,near);
if(!spot.here)return set('Wander',spot);return set('Resting')}
if(plan.beh=='olhar')a.look=a.r+(rnd()-.5)*2.4;
if(plan.beh=='passo'||plan.beh=='mergulho'){const d=a.r+(rnd()-.5)*2.2,r=modeOf(a.k)=='swim'?10+rnd()*16:5+rnd()*9;
return set('Wander',{x:a.x+Math.sin(d)*r,z:a.z+Math.cos(d)*r})}
return set('Idle')}
function walk(a,world,dir,v,dt){const len=Math.min(SP[a.k].len,9),side=a.side??=1;
if(a.detour>0){a.detour-=dt;dir+=side*1.4}
const bx=a.x,bz=a.z,mode=modeOf(a.k),look=4+Math.min(6,v);
// etapa5 desvio melhor: pontua cada rumo candidato por progresso +
// folga dos solidos - penalidade de agua funda/declive, em vez de
// aceitar o primeiro que passa (preso em canal/margem na observacao)
const cand=[0,.45,.9,1.4,2,-.45,-.9,-1.4,-2,3].map(off=>{const r=dir+off*side,
x=a.x+Math.sin(r)*look,z=a.z+Math.cos(r)*look;let score=Math.cos(off)*3;
const dep=world.depth(x,z),sl=world.slope?.(x,z)??0;
if(mode!='fly'&&mode!='swim'){if(dep>Math.min(1.2,world.maxDepth(len)))score-=9;else score-=dep*1.5;
if(sl>.9)score-=9;else score-=sl*1.2}
if(mode=='swim'&&dep<SWIM_MIN&&world.depth(a.x,a.z)>=SWIM_MIN)score-=9;
if(mode!='fly'){let clear=9;for(const o of world.nearby?.(x,z,9)||[])
if(o.r>.4)clear=Math.min(clear,Math.hypot(o.x-x,o.z-z)-o.r);
if(clear<1)score-=9;else score+=Math.min(2,clear*.3)}
return{r,score}}).sort((p,q)=>q.score-p.score);
for(const[rIdx,{r,score}]of cand.entries()){if(score<-4&&rIdx>0)continue; // menos pior tenta sair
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
for(const a of W.a){a.act-=dt;a.hurt-=dt;a.bt=Math.max(0,(a.bt||0)-dt);a.restCd=Math.max(0,(a.restCd||0)-dt);a.alertT=Math.max(0,(a.alertT||0)-dt);a.jump=Math.max(0,(a.jump||0)-dt);a.jcd=Math.max(0,(a.jcd||0)-dt);a.loud-=dt;a.cry-=dt;a.cool-=dt;a.mem-=dt;a.climbT=Math.max(0,(a.climbT||0)-dt);a.warnCd=Math.max(0,(a.warnCd||0)-dt);a.escapeT=Math.max(0,(a.escapeT||0)-dt);a.warnT=Math.max(0,(a.warnT||0)-dt);a.investCd=Math.max(0,(a.investCd||0)-dt);a.grazeCd=Math.max(0,(a.grazeCd||0)-dt);if(!a.warnCd)a.warnFor=null;
if(a.h<=0){a.s='Dead';a.run=a.rest=0;a.age=(a.age||0)+dt;if((a.m-=dt*.2)<=0){[a.x,a.z]=a.k==8?waterSpot(world,rnd,a.away):spot(world,rnd,a.b,a.away);Object.assign(a,{h:SP[a.k].hp*(a.sc||1),m:meatOf(SP[a.k].hp)*(a.sc||1),age:0,s:'Idle',tg:null,hunt:0,chase:0,bl:0,hu:20,th:20,vy:0,br:100});ensureMotion(a,world,modeOf(a.k));if(a.k==7){a.air=1;a.y=world.H(a.x,a.z)+26}}continue}
const c=TRAITS[a.k];a.hu??=rnd()*70;a.th??=rnd()*60;a.st??=100;a.s??='Idle';
// plesiossauro selvagem encalhado/spawn errado volta p/ a rede navegavel
if(modeOf(a.k)=='swim'&&world.depth(a.x,a.z)<SWIM_MIN){[a.x,a.z]=world.nearestSwim(a.x,a.z);a.tg=null;a.hunt=0;a.s='Idle'}
a.hu=Math.min(100,a.hu+dt*(c.meat?.25:.35));a.th=Math.min(100,a.th+dt*.3);
if(a.bl>0){a.h=Math.max(0,a.h-a.bl*.02*dt);a.bl=Math.max(0,a.bl-dt*.5);if(!a.h){a.age=0;continue}}
const dPlayer=players.length?Math.min(...players.map(p=>dist(a,p))):9999,far=dPlayer>260;
// longe: decide pouco e anda devagar, mas continua vivendo (3 faixas)
ensureMotion(a,world,modeOf(a.k));
if(!modeOf(a.k)&&world.H)a.y=world.H(a.x,a.z); // terrestre acompanha o relevo (y nao fica velho do spawn)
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
if(s=='Grazing'&&a.bush<0){ // pasto/ramoneio local (etapa5)
a.grazeT=(a.grazeT??14)-dt;const bite=Math.min(a.hu,dt*c.eat*(a.grazeSrc=='browse'?.7:.45));
a.hu-=bite;a.act=1;a.kind='eat';
if(a.grazeT<=0||a.hu<=10){a.grazeCd=70;a.s='Idle';a.tk=0}}
else if(s=='Grazing'){const q=world.bushes?.[a.bush],left=W.b[a.bush]||0;
if(q&&left>0&&Math.hypot(q[0]-a.x,q[1]-a.z)<reach(a)+1){const bite=Math.min(left,a.hu,dt*c.eat);W.b[a.bush]=left-bite;a.hu-=bite;a.act=1;a.kind='eat';if(W.b[a.bush]<=0){a.s='Idle';a.tk=0}}else{a.s='Idle';a.tk=0}}
if(s=='Drinking'&&fresh(world,a.x,a.z,reach(a))){a.th=Math.max(0,a.th-dt*8);a.act=1;a.kind='drink'}
if(s=='Feeding'&&t&&t.m>0){const bite=Math.min(t.m,dt*3);t.m-=bite;a.hu=Math.max(0,a.hu-bite*3);a.act=1;a.kind='eat'}
if(a.st<=0)v=Math.min(v,c.walk);a.run=v>=c.run?1:0;a.rest=s=='Resting'||s=='Recovering'?1:0;
a.st=Math.max(0,Math.min(100,a.st+dt*(a.run?-7:a.rest?10:4)));
if(a.k==7&&a.air)v*=1.55; // cruzeiro de voo
if(isYoung(a))v*=.92; // filhote acompanha, nao lidera
const mass=Math.min(1,SP[a.k].len/20),acc=v>(a.spd||0)?3.2-1.9*mass:5.5-2.6*mass;
a.spd=Math.max(0,(a.spd||0)+Math.max(-acc*dt*3,Math.min(acc*dt*3,v-(a.spd||0))));
if(s=='Idle'||s=='Resting'||s=='Alert')a.stillT=(a.stillT||0)+dt;else a.stillT=0;
if(s=='Idle'&&a.beh){if(a.beh=='olhar'&&Number.isFinite(a.look))
a.r+=Math.atan2(Math.sin(a.look-a.r),Math.cos(a.look-a.r))*Math.min(1,dt*1.1);
else if(['pastar','farejar','cocar'].includes(a.beh)&&a.act<=0){a.act=.9;a.kind='eat'}}
if(a.climbT>0&&a.escape&&!a.rest){const d=Math.hypot(a.escape.x-a.x,a.escape.z-a.z);
if(d<3){a.climbT=0;a.escape=null;a.escapeT=0}else{const step=Math.min(d,c.walk*.7*dt);
a.r=Math.atan2(a.escape.x-a.x,a.escape.z-a.z);
const nx2=a.x+(a.escape.x-a.x)/d*step,nz2=a.z+(a.escape.z-a.z)/d*step;
if(modeOf(a.k)!='swim'||world.depth(nx2,nz2)>=SWIM_MIN){a.x=nx2;a.z=nz2}else a.climbT=0}}
else if(a.spd>.05&&!a.rest){const px0=a.x,pz0=a.z;walk(a,world,dir,far?a.spd*.5:a.spd,dt);
// etapa5 anti-preso: querendo andar e nao saindo do lugar por 3 s,
// abandona o alvo e ruma p/ o ponto passavel mais raso do anel
if(v>c.walk*.5&&Math.hypot(a.x-px0,a.z-pz0)<a.spd*dt*.5){a.stuckT=(a.stuckT||0)+dt;
if(a.stuckT>2){a.stuckT=0;a.tg=null;a.hunt=0;a.bush=-2;let best=null,bs=1e9;
for(let i=0;i<16;i++){const an=i/16*6.283,x=a.x+Math.sin(an)*14,z=a.z+Math.cos(an)*14;
const cost=(modeOf(a.k)=='swim'?(world.depth(x,z)<SWIM_MIN?90:0):world.depth(x,z)>1.2?90:world.depth(x,z)*20)+(world.slope?.(x,z)??0)*30+
(world.nearby?.(x,z,5).some(o=>o.r>.4&&Math.hypot(o.x-x,o.z-z)<o.r+1)?60:0);
if(cost<bs){bs=cost;best={x,z}}}
if(best){a.s='Wander';a.to=best;a.escape=best;a.escapeT=25;a.detour=2.5;a.side=-(a.side||1);
a.escapes=(a.escapes||0)+1;
// resgate final sem teleporte: escala p/ fora do barranco/canal
// devagar, em direcao ao ponto passavel (passo normal de caminhada)
if(a.escapes>=3){a.escapes=0;a.climbT=25;a.home={x:best.x,z:best.z};a.route=null}}}
else{a.stuckT=Math.max(0,(a.stuckT||0)-dt*.5);if(!a.escape)a.escapes=0}}}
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
