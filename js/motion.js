// Movimento vertical real (voo do pterodáctilo e nado do plesiossauro),
// sem DOM, testável no Node. Estado em cada entidade:
//   y   altitude absoluta da origem do corpo (m)
//   vy  velocidade vertical (m/s)
//   air 1 voando, 0 pousado (só espécie voadora)
//   br  fôlego de mergulho 0-100 (só nadador; sem punição de vida)
// O mundo fornece H (terreno), level (água), depth, nearby (sólidos).
export const FLY={ceil:235,above:150,clear:1.1,climb:7.5,sink:8.5,glide:.7,stall:2.4};
export const SWIM={rise:4.4,sink:4.4,breathDrain:1.35,breathGain:34};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const damp=(c,t,l,dt)=>c+(t-c)*(1-Math.exp(-l*Math.max(0,dt)));
// altura aproximada do topo de um sólido (colisão de voo e câmera)
export function solidTop(o){
 const s=o.s||1;
 switch(o.kind){
  case 'ancient':return 24*s;case 'tall':return 22*s;case 'tall2':return 18*s;
  case 'araucaria':return 15*s;case 'palm':return 11*s;case 'swamp':return 12*s;
  case 'dead':return 10*s;case 'small':return 6.4*s;case 'cycad':return 3*s;
  case 'fallen':return 1.6*s;case 'spire':return 8*s;case 'rock':return 3.4*s;
  case 'rock2':return 2.2*s;case 'bones':return 3.5*s;case 'nest':return 1*s; // etapa2: topo real da copa
  default:return 6*s}}
export const surfaceAt=(world,x,z)=>{const h=world.H(x,z),l=world.level(x,z);
 return l>-50?Math.max(h,l):h};
// completa save antigo / entidade nova sem altitude
export function ensureMotion(e,world,kind){
 if(!Number.isFinite(e.y)){
  if(kind=='swim'){const l=world.level?.(e.x,e.z)??-99;e.y=(l>-50?l:world.H?.(e.x,e.z)??0)-.7}
  else e.y=world.H?.(e.x,e.z)??0;
  e.vy=0;e.air=0}
 if(!Number.isFinite(e.vy))e.vy=0;
 if(kind=='fly'&&e.air===undefined)e.air=0;
 if(kind=='swim'&&!Number.isFinite(e.br))e.br=100;
 return e}
// colisão horizontal do voo: não atravessa encosta nem copa/tronco.
// Devolve [x,z,hit] com deslize por eixo quando dá.
export function flyCollide(e,world,nx,nz,bodyR=1){
 const ok=(x,z)=>{
  if(Math.abs(x)>908||Math.abs(z)>908)return false;
  // encosta acima do corpo: barra (pouso é descendo, não de frente)
  if(world.H(x,z)>e.y+1.2)return false;
  for(const o of world.nearby(x,z,bodyR+5)){
   const top=(o.y??world.H(o.x,o.z))+solidTop(o);
   if(e.y<top&&Math.hypot(x-o.x,z-o.z)<o.r+bodyR)return false}
  return true};
 if(ok(nx,nz))return[nx,nz,0];
 // deslize: tenta empurrar para fora do sólido mais próximo
 let tx=nx,tz=nz;
 for(const o of world.nearby(nx,nz,bodyR+5)){
  const top=(o.y??world.H(o.x,o.z))+solidTop(o);
  if(e.y>=top)continue;
  const dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz),min=o.r+bodyR;
  if(d<min&&d>.001){tx=o.x+dx/d*min;tz=o.z+dz/d*min}}
 if(ok(tx,tz))return[tx,tz,1];
 if(ok(nx,e.z))return[nx,e.z,1];
 if(ok(e.x,nz))return[e.x,nz,1];
 return[e.x,e.z,1]}
// um passo de voo. vert: -1 descer, 0 planar, 1 subir. forward: 0-1.
// stamina: fôlego atual (p.e do jogador / a.st do selvagem).
export function stepFly(e,world,dt,{vert=0,forward=0,stamina=100}={}){
 ensureMotion(e,world,'fly');
 const surf=surfaceAt(world,e.x,e.z),ev={};
 if(e.h!==undefined&&e.h<=0){ // morto cai/pousa
  e.y=Math.max(surf,e.y-9*dt);e.vy=0;if(e.y<=surf+.01)e.air=0;return ev}
 if(!e.air){
  e.y=surf;e.vy=0;
  if(vert>0&&stamina>4){e.air=1;e.vy=4.6;e.y=surf+.4;ev.tookOff=1}
  return ev}
 let target;
 if(vert>0)target=(stamina>1?FLY.climb:FLY.climb*.22)*Math.min(1,vert);
 else if(vert<0){target=-FLY.sink*Math.min(1,-vert);
  // flare de pouso (2.0): perto do solo a descida amortece p/ as asas
  // abertas frearem, em vez de despencar até o toque
  if(e.y<surf+9)target=Math.max(target,-2.6)}
 else target=forward>.15?-FLY.glide:-FLY.stall; // planar quase mantém
 e.vy=damp(e.vy,target,vert<0&&e.y<surf+9?4.2:2.4,dt); // flare freia rápido
 e.y+=e.vy*dt;
 const ceil=Math.min(FLY.ceil,surf+FLY.above);
 if(e.y>ceil){e.y=ceil;e.vy=Math.min(e.vy,0);ev.ceiling=1}
 // terreno/água embaixo
 if(e.y<=surf+FLY.clear){
  const slope=world.slope?world.slope(e.x,e.z):0;
  const water=world.level(e.x,e.z)>-50&&world.depth(e.x,e.z)>.25;
  if(vert<0||e.vy<-2.2||(vert==0&&forward<.15)){ // etapa2: stall pousa, nao flutua raspando
   if(water||slope<1.15){e.y=surf;e.vy=0;e.air=0;ev.landed=1;ev.water=water?1:0;return ev}
   e.y=surf+FLY.clear;e.vy=Math.max(e.vy,0);ev.steep=1;return ev}
  // raspando: acompanha o relevo sem atravessar nem prender
  e.y=surf+FLY.clear;e.vy=Math.max(e.vy,0);ev.skim=1}
 return ev}
// limites verticais do nado neste ponto: [fundo, superfície]
export function swimBand(e,world){
 const floor=world.H(e.x,e.z),lvl=world.level(e.x,e.z);
 const top=(lvl>-50?lvl:floor)-.55,bottom=floor+.45;
 return[Math.min(bottom,top),top,lvl,floor]}
// um passo de nado: flutuação neutra (não afunda sozinho), profundidade
// controlável, respiração leve: sem fôlego ele sobe sozinho, sem dano.
export function stepSwim(e,world,dt,{vert=0}={}){
 ensureMotion(e,world,'swim');
 const[bottom,top,lvl]=swimBand(e,world),ev={};
 if(e.h!==undefined&&e.h<=0){e.y=Math.max(bottom,e.y-2*dt);e.vy=0;return ev}
 let target=vert>0?SWIM.rise*Math.min(1,vert):vert<0?-SWIM.sink*Math.min(1,-vert):0;
 const headUnder=lvl>-50&&e.y<lvl-1.7;
 if(headUnder)e.br=clamp(e.br-SWIM.breathDrain*dt,0,100);
 else e.br=clamp(e.br+SWIM.breathGain*dt,0,100);
 if(e.br<=0&&headUnder){target=Math.max(target,3.6);ev.breathUp=1}
 if(e.y>top+.02||e.vy>2.5){ // etapa2: salto da superficie sai da agua; gravidade traz de volta
  e.vy-=13*dt;e.y+=e.vy*dt;
  if(e.y<=top){e.y=top;e.vy=Math.min(e.vy,0);ev.splash=1}
 }else{
  e.vy=damp(e.vy,target,3.2,dt);
  e.y+=e.vy*dt;
  if(e.y>top){e.y=top;e.vy=Math.min(e.vy,0)}}
 if(e.y<bottom){e.y=bottom;e.vy=Math.max(e.vy,0)}
 ev.depth=lvl>-50?Math.max(0,lvl-e.y):0;
 ev.submerged=headUnder?1:0;
 return ev}
// fôlego (p.e) gasto voando / recuperado planando — aplicado pelo sim
// nos jogadores; selvagem usa a.st com a mesma conta.
export const flyStamina=(vert,air)=>!air?0:vert>0?-9:vert<0?-1:-2.2;
