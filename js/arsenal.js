// Arsenal de dinossauros (2.6.0, só sala multiplayer), sem DOM.
// Cada jogador guarda um registro por espécie em p.ars[9]; o dinossauro
// ativo é o próprio p, os outros descansam no arsenal (não viram NPC).
// Descobertas/missões/conquistas são do jogador e valem p/ todos.
import {SP,P,modeOf} from './rules.js';
import {fillGrowth,STAGE_NAMES,stageOf} from './growth.js';
import {ensureMotion} from './motion.js';
import {SWIM_MIN} from './world.js';
export const SWAP_CD=120;          // 2 min entre trocas
export const SWAP_COMBAT=8;        // sem trocar logo após lutar
export const SWAP_NEED=15;         // fome/sede <=15: morrendo, não troca
const DINO=['g','h','f','w','e','en','tc','bl','ec','dc','br','tint','gen','abCd',
 'boostT','shieldT','revealT','huntT','stats','hist','anc','evo'];
const copy=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
export function fillArsenal(p){
 if(!p)return p;
 if(!Array.isArray(p.ars))p.ars=Array(9).fill(null);
 while(p.ars.length<9)p.ars.push(null);
 p.ars=p.ars.slice(0,9).map((a,k)=>a&&typeof a=='object'?{...a,k}:null);
 p.swapCd??=0;p.combatT??=0;p.swapSeq??=0;
 return p}
// foto do dinossauro ativo p/ guardar no arsenal
export function snapshotDino(p){fillGrowth(p);const o={k:p.k,inj:copy(p.inj||{leg:0,body:0,head:0})};
 for(const f of DINO)if(p[f]!==undefined)o[f]=copy(p[f]);return o}
// grade p/ a tela: progresso de cada espécie do jogador
export function arsenalList(p){fillArsenal(p);
 return SP.map((s,k)=>{
  if(k===p.k)return{k,n:s.n,atual:true,g:Math.round(p.g||0),
   rotulo:STAGE_NAMES[stageOf(p.g)]+' '+Math.round(p.g||0)+'%'};
  const a=p.ars[k];
  if(!a)return{k,n:s.n,novo:true,rotulo:'Novo'};
  return{k,n:s.n,g:Math.round(a.g||0),
   rotulo:STAGE_NAMES[stageOf(a.g)]+' '+Math.round(a.g||0)+'%'}})}
// por que não pode trocar agora (null = pode). Texto honesto p/ a tela.
export function swapBlock(p,k){
 if(!SP[k])return'Espécie inválida.';
 if(k===p.k)return'Você já é '+SP[k].n+'.';
 if(p.h<=0)return'Você caiu: renasça antes de trocar.';
 if((p.swapCd||0)>0)return'Troca recarregando: '+Math.ceil(p.swapCd)+' s.';
 if((p.combatT||0)>0||(p.hurt||0)>0)
  return'Em combate recente: espere '+Math.ceil(Math.max(p.combatT||0,1))+' s p/ trocar.';
 if(p.f<=SWAP_NEED)return'Fome em '+Math.round(p.f)+'% (limite '+SWAP_NEED+'%): coma antes de trocar.';
 if(p.w<=SWAP_NEED)return'Sede em '+Math.round(p.w)+'% (limite '+SWAP_NEED+'%): beba antes de trocar.';
 return null}
// lugar de nascimento da troca: mesmo ponto, ajustado ao meio da espécie
function place(p,k,world){
 const mode=modeOf(k);
 if(mode=='swim'){
  if(world.depth(p.x,p.z)<SWIM_MIN){const[x,z]=world.nearestSwim(p.x,p.z);p.x=x;p.z=z}
  p.y=undefined;ensureMotion(p,world,'swim');return}
 if(mode=='fly'){p.air=0;p.vy=0;p.y=undefined;ensureMotion(p,world,'fly');return}
 // terrestre: se estava no meio do lago, nasce na margem mais próxima
 if(world.depth(p.x,p.z)>world.maxDepth(Math.min(9,SP[k].len))){
  outer:for(let r=6;r<500;r+=6)for(let i=0;i<20;i++){
   const a=i/20*6.283,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
   if(world.passable(x,z,Math.min(9,SP[k].len))&&world.depth(x,z)<.3){p.x=x;p.z=z;break outer}}}
 p.y=world.H(p.x,p.z);p.vy=0;p.air=0}
// troca de verdade (só o anfitrião executa). Devolve {ok} ou {erro}.
export function swapDino(p,k,world){
 fillArsenal(p);
 const erro=swapBlock(p,k);if(erro)return{ok:false,erro};
 const de=p.k;
 p.ars[de]=snapshotDino(p);                    // guarda como deixou
 const guardado=p.ars[k];
 // campos do jogador (descobertas, missões, contadores de rede) ficam
 const keep={x:p.x,z:p.z,r:p.r,off:p.off,tp:(p.tp||0)+1,call:p.call||0,
  ac:p.ac||0,jc:p.jc||0,hn:p.hn||0,swapCd:SWAP_CD,combatT:0,
  swapSeq:(p.swapSeq||0)+1,swapTo:k,ars:p.ars,
  mys:p.mys,visited:p.visited,ach:p.ach,rec:p.rec,
  q:p.q,qn:p.qn,qc:p.qc,qs:p.qs,qch:p.qch,qseen:p.qseen,
  tutc:p.tutc,layTold:p.layTold,buddy:p.buddy};
 const novo=guardado?{...P(k),...copy(guardado)}:P(k);
 if(novo.h<=0){novo.h=100;novo.f=Math.max(novo.f,60);novo.w=Math.max(novo.w,60);
  novo.g=Math.min(3,(novo.g||0)/25|0)*25;novo.inj={leg:0,body:0,head:0};novo.bl=0}
 Object.assign(p,novo,keep,{k,act:0,kind:'',rest:0,run:0,cd:0,hurt:0,
  jump:0,vert:0,loud:0,ht:[]});
 p.ars[k]=null;                                  // o ativo não fica duplicado
 fillGrowth(p);place(p,k,world);
 return{ok:true,de,para:k}}
