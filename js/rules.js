// Regras sem DOM (testáveis no Node)
import {fill,power,stage} from './survival.js';
import {stagePower,abilityState,fillGrowth,recordHist,STAGE_NAMES} from './growth.js';
import {jumpDuration} from './pose.js';
import {fillLegacy,damageBonus,canLay,raised} from './legacy.js';
export const ATK_CD=.8;
export const SP=[{n:'Velociraptor',len:4.5,v:9,meat:1,hp:40},{n:'Parassauro',len:7,v:7.5,hp:40},{n:'Tricerátopo',len:7.5,v:6.5,hp:100},{n:'T-Rex',len:11,v:7,meat:1,pred:1,hp:150},{n:'Estegossauro',len:8,v:5,hp:90},{n:'Apatossauro',len:20,v:4,hp:200},{n:'Espinossauro',len:13,v:6.5,meat:1,pred:1,hp:140},{n:'Pterodáctilo',len:9,v:10,meat:1,fly:1,hp:35},{n:'Plesiossauro',len:10,v:7,meat:1,swim:1,hp:90}];
export const modeOf=k=>SP[k]?.fly?'fly':SP[k]?.swim?'swim':undefined;
export const reach=t=>2+SP[t.k].len*.3;
// --- 2.0 peso por especie (puro, testavel) ---
// massa percebida 0..1 pelo comprimento x crescimento (escala log-ish)
export const massOf=(k,g=100)=>Math.max(0,Math.min(1,
Math.log2(Math.max(SP[k].len*(.34+Math.max(0,Math.min(100,g))*.0074),1.2)/1.6)/Math.log2(20/1.6)));
// curvas de movimento: leve acelera/freia/vira rapido; gigante tem inercia.
// accel/brake = taxa exponencial (1/s) p/ damp de velocidade; turn idem.
export function moveProfile(k,g=100){const m=massOf(k,g),fly=!!SP[k].fly,swim=!!SP[k].swim;
return{mass:m,accel:fly?2.6:swim?3.4:6.5-3.6*m,brake:fly?1.8:swim?2.6:9-4.5*m,
turn:fly?5.5:swim?4.2:Math.max(5,15-8.5*m),
jumpCost:Math.round(4+7*m),jumpV:fly?4.6:swim?4.2:3.4-1.1*m}}
// arco de ataque legivel: o que a barra/anel promete e o que pega
export const ATK_CONE=.5; // cos do meio-angulo (~60 graus)
export const hitRange=(p,t)=>reach(p)+SP[t.k].len*.2;
export const inArc=(p,t)=>Math.hypot(t.x-p.x,t.z-p.z)<hitRange(p,t)&&
Math.cos(Math.atan2(t.x-p.x,t.z-p.z)-p.r)>ATK_CONE;
// alcance de quem come + meia largura aproximada do corpo da carcaça
export const carcass=(W,p)=>W.a.find(t=>t.h<=0&&t.m>0&&Math.hypot(t.x-p.x,t.z-p.z)<reach(p)+SP[t.k].len*.15);
// plesiossauro nasce/renasce no Lago Espelho (centro, agua funda da rede
// navegavel): nunca em terra, onde nao anda mais
export const P=k=>fillGrowth({k,x:SP[k]?.swim?78:k*4,z:SP[k]?.swim?68:-20,r:0,h:100,f:80,w:80,e:100,g:0,act:0,rest:0,call:0,tp:0,cd:0,off:false,en:100,tc:37,inj:{leg:0,body:0,head:0},bl:0,ec:0,dc:0,kind:'',ac:0,hurt:0,jump:0,jc:0,q:null,qn:0,qc:0,vy:0,air:0,br:100,vert:0});
// põe o ovo: recomeça como filhote da espécie escolhida, levando a linhagem
function layEgg(p,k){if(Array.isArray(p.ars)){p.ars[p.k]=null;p.ars[k]=null}const keep={gen:(p.gen||0)+1,anc:raised(p),rec:p.rec,ach:p.ach||[],mys:p.mys,qc:(p.qc||0)+1,evo:p.evo||0,qn:p.qn||0,call:p.call,tp:p.tp+1,x:p.x,z:p.z,r:p.r,off:p.off,hn:p.hn||0,ac:p.ac||0,jc:p.jc||0,stats:p.stats,hist:p.hist,tint:((p.tint||0)+1)%3};
Object.assign(p,P(k),keep,{qs:0,qch:0,visited:[],qseen:0,layTold:0,q:null,nsaw:0,mk:0,ht:[],
qmsg:'Geração '+keep.gen+': um novo filhote nasceu. A linhagem continua!',qm:8})}
// carcaça do tutorial: traz um bicho distante (sem evento) para perto, uma vez
function tutorialCarcass(W,p,ok,swimOk){if(p.tutc||!SP[p.k].meat||carcass(W,p))return;
const far=a=>Math.min(...W.p.filter(Boolean).map(q=>Math.hypot(a.x-q.x,a.z-q.z)));
const a=W.a.filter(a=>a.h>0&&!a.alfa&&!a.trexEv&&!a.nestEv&&SP[a.k].len<=7.5&&far(a)>60).sort((a,b)=>SP[a.k].len-SP[b.k].len||far(b)-far(a))[0];
if(!a)return;for(const r of[9,13,7,17])for(let i=0;i<12;i++){const t=p.r+i*.524,x=p.x+Math.sin(t)*r,z=p.z+Math.cos(t)*r;
// nadador so alcanca carcaca na agua; terrestre, em terra firme
const spot=SP[p.k].swim?swimOk:ok;if(spot&&!spot(x,z))continue;Object.assign(a,{x,z,h:0,m:40,age:0,s:'Dead',tg:null,run:0,rest:0,bl:0,hunt:0});p.tutc=1;return}}
export function action(W,p,a,{drink,bush,clear,nest,ok,swimOk}){const s=SP[p.k];if(p.h<=0){if(a=='use'){fillGrowth(p);p.stats.deaths++;recordHist(p,'Caiu como '+STAGE_NAMES[stage(p.g)]+' e renasceu.');Object.assign(p,P(p.k),{g:Math.min(3,p.g/25|0)*25,call:p.call,tp:p.tp+1,qn:p.qn||0,qc:p.qc||0,qs:p.qs||0,qch:p.qch||0,evo:p.evo||0,ach:p.ach||[],mys:p.mys,visited:p.visited||[],gen:p.gen||0,anc:p.anc||[],rec:p.rec,layTold:p.layTold||0,hn:p.hn||0,tutc:p.tutc||0,stats:p.stats,hist:p.hist,tint:p.tint})}return}
if(/^egg[0-8]$/.test(a)){if(canLay(p)&&nest?.(p))layEgg(fillLegacy(p),+a[3]);return}
if(a=='tut')return tutorialCarcass(W,p,ok,swimOk);
if(a=='rest')p.rest^=1;if(a=='call'){p.call++;p.loud=2}
// pulo: arco visual sincronizado pelo estado (posição no chão segue a simulação)
const jp=moveProfile(p.k,p.g);
if(a=='jump'&&s.fly&&!p.air&&p.e>=jp.jumpCost){p.air=1;p.vy=jp.jumpV;p.e=Math.max(0,p.e-jp.jumpCost);p.rest=0;p.jump=jumpDuration(s.len);p.jc=(p.jc||0)+1}
else if(a=='jump'&&s.swim&&p.e>=jp.jumpCost){p.vy=jp.jumpV;p.e=Math.max(0,p.e-jp.jumpCost);p.rest=0;p.jump=jumpDuration(s.len);p.jc=(p.jc||0)+1}
else if(a=='jump'&&!(p.jump>0)&&p.e>=jp.jumpCost){p.jump=jumpDuration(s.len);p.jc=(p.jc||0)+1;p.e=Math.max(0,p.e-jp.jumpCost);p.rest=0}

// etapa6: habilidade da especie (desbloqueia no Jovem, recarga+custo,
// mais forte no Adulto, recarga menor no Anciao). So o anfitriao executa.
if(a=='abil'){fillGrowth(p);const st=abilityState(p);p.combatT=8;
 if(!st.unlocked||st.cdLeft>0||p.e<st.ab.cost)return;
 p.e=Math.max(0,p.e-st.ab.cost);p.abCd=st.cdMax;p.stats.abil++;
 p.abSeq=(p.abSeq||0)+1;p.abFx=st.ab.id;p.rest=0;
 const lvl=st.level,pow=stagePower(p.g)*(0.85+lvl*.25);
 const area=(range,front,dmg,bleed=0,flee=0)=>{let n=0;
  for(const t of W.a){if(t.h<=0)continue;const d=Math.hypot(t.x-p.x,t.z-p.z);
   if(d>range+SP[t.k].len*.2)continue;
   if(front&&d>4&&Math.cos(Math.atan2(t.x-p.x,t.z-p.z)-p.r)<0)continue;
   if((SP[t.k].fly||SP[t.k].swim)&&Number.isFinite(t.y)&&Number.isFinite(p.y)&&Math.abs(t.y-p.y)>6)continue;
   const dd=dmg*Math.min(1.2,Math.max(.3,s.len/SP[t.k].len));
   t.h=Math.max(0,t.h-dd);t.bl=Math.min(60,(t.bl||0)+bleed);t.hurt=.5;n++;
   if(t.h<=0){t.age=0;fillLegacy(p).rec.kill++}
   else if(flee){t.s='Fleeing';t.dir=Math.atan2(t.x-p.x,t.z-p.z);t.hunt=0;t.tg=null}
   if(p===W.p[0])t.mk=1}
  return n};
 switch(p.k){
  case 0:p.boostT=4+lvl;p.cd=0;p.e=Math.min(100,p.e+18);p.kind='atk';p.act=.7;
   for(const t of W.a)if(t.k==0&&t.h>0&&Math.hypot(t.x-p.x,t.z-p.z)<40){t.s='Chasing';t.tk=Math.max(t.tk||0,.4)}break;
  case 1:p.call++;p.loud=4;p.revealT=10+lvl*3;p.kind='call';p.act=1.2;
   for(const t of W.a){if(t.h<=0||Math.hypot(t.x-p.x,t.z-p.z)>55)continue;
    if(!SP[t.k].meat&&t.k!==1){t.s='Fleeing';t.dir=Math.atan2(t.x-p.x,t.z-p.z);t.hunt=0}
    if(SP[t.k].meat)t.mk=1}break;
  case 2:p.boostT=2.6+lvl*.6;p.shieldT=Math.max(p.shieldT||0,3);p.kind='atk';p.act=1;
   area(reach(p)+3.5,true,26*pow,4,1);break;
  case 3:p.kind='atk';p.act=1.1;area(reach(p)+4.5,true,52*pow,14,1);break;
  case 4:p.kind='atk';p.act=1;area(reach(p)+3.5,false,30*pow,5,1);break;
  case 5:p.shieldT=10+lvl*4;p.h=Math.min(100,p.h+6+lvl*3);p.kind='call';p.act=1;break;
  case 6:p.huntT=8+lvl*3;p.boostT=3+lvl;p.kind='atk';p.act=.9;
   area(reach(p)+3,true,30*pow,10,0);break;
  case 7:p.revealT=12+lvl*4;p.e=Math.min(100,p.e+30);p.boostT=4+lvl;p.call++;p.loud=2;p.kind='call';p.act=.8;break;
  case 8:p.huntT=8+lvl*3;p.br=100;p.boostT=3+lvl;p.kind='atk';p.act=.9;
   area(reach(p)+3,true,26*pow,8,0);break;
 }
 return}
const atkCost=(p.run?1.8:1)*(7+massOf(p.k,p.g)*6);
if(a=='atk'&&p.e>=atkCost&&p.cd<=0){p.combatT=8;p.cd=ATK_CD;p.act=.8;p.kind='atk';p.ac++;const rush=p.run?1.6:1;
// etapa2: mira assistida so ate ~104 graus e girando no limite do corpo;
// tolerancia vertical curta; dano cheio no alvo principal, metade nos demais
const vTol=Math.min(3.5,reach(p)*.5),vOk=t=>!Number.isFinite(t.y)||!Number.isFinite(p.y)||Math.abs(t.y-p.y)<vTol;
const perto=W.a.filter(t=>t.h>0&&Math.hypot(t.x-p.x,t.z-p.z)<hitRange(p,t)&&vOk(t)&&(clear?.(p,t)??true)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
if(perto[0]&&!perto.some(t=>Math.cos(Math.atan2(t.x-p.x,t.z-p.z)-p.r)>.5)){
 const want=Math.atan2(perto[0].x-p.x,perto[0].z-p.z),diff=Math.atan2(Math.sin(want-p.r),Math.cos(want-p.r));
 if(Math.cos(diff)>-.25)p.r+=Math.max(-.9,Math.min(.9,diff))}
p.e=Math.max(0,p.e-atkCost);const hits=[];let mainHit=false;
for(const t of W.a.concat(W.p))if(t&&t!==p&&t.h>0&&inArc(p,t)&&vOk(t)&&t.g===undefined&&(clear?.(p,t)??true)){
 t.bl=Math.min(60,(t.bl||0)+5);
 const dmg=(mainHit?.5:1)*rush*[22,14,24,40,22,26,38,16,26][p.k]*Math.min(1.2,Math.max(.3,s.len/SP[t.k].len))*stagePower(p.g)*1.15*power(p)*damageBonus(p);
 mainHit=true;t.h=Math.max(0,t.h-dmg);hits.push([W.a.indexOf(t),Math.max(1,Math.round(dmg)),rush>1?1:0]);
 if(t.h<=0){t.age=0;fillLegacy(p).rec.kill++}t.hurt=.4;if(p===W.p[0])t.mk=1}
if(hits.length){p.ht=hits;p.hn=(p.hn||0)+1}}
if(a=='use'){fill(p);const eaten=()=>{p.ec=1.5;p.rest=0;fillLegacy(p).rec.eat++};const water=drink?.(p),food=()=>{if(p.ec>0)return false;if(s.meat){const c=carcass(W,p);if(c){const bite=Math.min(c.m,20*(1+p.g/100));c.m-=bite;p.f=Math.min(100,p.f+25*(bite/(20*(1+p.g/100)))/(1+p.g/150)*(c.age>150?.5:1));eaten();p.kind='eat';p.act=1;return true}}
else{const i=bush.findIndex(([x,z],i)=>W.b[i]>0&&Math.hypot(x-p.x,z-p.z)<4);if(i>=0){W.b[i]-=25;p.f=Math.min(100,p.f+15/(1+p.g/150));eaten();p.kind='eat';p.act=1;return true}}};
// bebe se houver água doce; com a sede cheia, come o que estiver ao lado
if(water&&(p.w<95||!food())){if(p.dc>0)return;p.w=Math.min(100,p.w+(water=='pantano'?15:25));p.kind='drink';p.act=1;p.dc=1.5;p.rest=0}else if(!water)food()}}
