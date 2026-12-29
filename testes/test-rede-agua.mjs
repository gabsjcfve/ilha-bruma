// Rede de agua navegavel + plesiossauro so nadando.
// Da raiz: node testes/test-rede-agua.mjs
import assert from 'node:assert/strict';
import {createWorld,N,CELL,HALF,LAKES,RIVERS,SWIM_MIN,waterSpot} from '../js/world.js';
import {P,action} from '../js/rules.js';
import {newW,sim,env} from '../js/sim.js';
import {decide} from '../js/ai.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const idx=(x,z)=>Math.round((z+HALF)/CELL)*N+Math.round((x+HALF)/CELL);
const xy=k=>[(k%N)*CELL-HALF,((k/N)|0)*CELL-HALF];
// rota mais curta nas celulas da rede principal (BFS)
function route(w,from,to){
 const s=idx(...from),t=idx(...to);assert.ok(w.NAV[s],'origem fora da rede '+from);
 assert.ok(w.NAV[t],'destino fora da rede '+to);
 const prev=new Int32Array(N*N).fill(-2);prev[s]=-1;const q=[s];
 for(let head=0;head<q.length;head++){const c=q[head];if(c==t)break;
  const ci=c%N,cj=(c/N)|0;
  for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=ci+di,nj=cj+dj;
   if(ni<0||nj<0||ni>=N||nj>=N)continue;const k=nj*N+ni;
   if(prev[k]==-2&&w.NAV[k]){prev[k]=c;q.push(k)}}}
 assert.ok(prev[t]!=-2,`sem rota nadando ${from} -> ${to}`);
 const path=[];for(let c=t;c>=0;c=prev[c])path.push(xy(c));return path.reverse()}
// rota em grade fina de 1 m sobre a profundidade CONTINUA (a que o
// move() enxerga): o grafo de celulas de 2 m prova a ligacao, mas entre
// centros de celula a profundidade mergulha nas quedas (nivel cai
// ~2,5 m/celula) e o corredor de verdade serpenteia dentro do canal.
function fineRoute(w,from,to){
 const pad=140,x0=Math.min(from[0],to[0])-pad,z0=Math.min(from[1],to[1])-pad;
 const x1=Math.max(from[0],to[0])+pad,z1=Math.max(from[1],to[1])+pad;
 const W=Math.round(x1-x0)+1,H=Math.round(z1-z0)+1;
 const idx2=(x,z)=>Math.round(z-z0)*W+Math.round(x-x0);
 const prev=new Int32Array(W*H).fill(-2),s=idx2(...from),t=idx2(...to);prev[s]=-1;
 const q=[s],ok=k=>w.depth(x0+k%W,z0+((k/W)|0))>=SWIM_MIN;
 for(let head=0;head<q.length;head++){const c=q[head];if(c==t)break;
  const ci=c%W,cj=(c/W)|0;
  for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;const k=nj*W+ni;
   if(prev[k]==-2&&ok(k)){prev[k]=c;q.push(k)}}}
 assert.ok(prev[t]!=-2,`sem corredor continuo ${from} -> ${to}`);
 const path=[];for(let c=t;c>=0;c=prev[c])path.push([x0+c%W,z0+((c/W)|0)]);
 return path.reverse()}
// segue a rota com world.move (modo swim), como o jogador/IA
function swimRoute(w,from,to,label){
 route(w,from,to); // grafo de celulas tambem liga
 const path=fineRoute(w,from,to),p={x:from[0],z:from[1]};
 // dirige com rumo e inercia, como jogador/IA (offsets instantaneos
 // entram em ciclo nas fronteiras de celula da queda)
 let wp=0,minDep=1e9,steps=0,lastWp=0,noProg=0,side=1,detour=0;
 let heading=Math.atan2(path[5][0]-p.x,path[5][1]-p.z);
 while(wp<path.length&&steps<path.length*40){
  let bd=1e9,bi=wp;for(let i=wp;i<Math.min(path.length,wp+60);i++){
   const d=Math.hypot(path[i][0]-p.x,path[i][1]-p.z);if(d<bd){bd=d;bi=i}}wp=bi;
  if(wp>=path.length-1&&Math.hypot(to[0]-p.x,to[1]-p.z)<6)break;
  let ti=wp;while(ti<path.length-1&&Math.hypot(path[ti][0]-p.x,path[ti][1]-p.z)<8)ti++;
  let desired=Math.atan2(path[ti][0]-p.x,path[ti][1]-p.z);
  if(detour>0){detour--;desired+=side*1.2}
  const diff=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
  heading+=Math.max(-.12,Math.min(.12,diff));
  const ox=p.x,oz=p.z,v=7*.05*Math.max(.3,Math.cos(diff)); // ~7 m/s, dt=0,05
  w.move(p,p.x+Math.sin(heading)*v,p.z+Math.cos(heading)*v,9,'swim');
  minDep=Math.min(minDep,w.depth(p.x,p.z));steps++;
  if(Math.hypot(p.x-ox,p.z-oz)<v*.3){if(++noProg>40){side=-side;detour=25;noProg=0}}
  else if(wp>lastWp){lastWp=wp;noProg=0}}
 const endDist=Math.hypot(to[0]-p.x,to[1]-p.z);
 assert.ok(endDist<8,`${label}: nao chegou (faltam ${endDist.toFixed(1)} m, wp ${wp}/${path.length})`);
 assert.ok(minDep>=SWIM_MIN-.02,`${label}: profundidade caiu p/ ${minDep.toFixed(2)}`);
 console.log(`   ${label}: rota ~${path.length} m em ${steps} passos, prof. minima ${minDep.toFixed(2)} m`);
 return path.length}

for(const seed of[20261,777,424242]){
 const w=createWorld(seed),{H0,WL}=w;
 // componentes navegaveis e participacao da rede principal
 let nav=0,main=0;for(let k=0;k<N*N;k++)if(WL[k]>-50&&WL[k]-H0[k]>=SWIM_MIN){nav++;if(w.NAV[k])main++}
 const share=100*main/nav;
 assert.ok(share>98,`seed ${seed}: rede principal so ${share.toFixed(1)}% da agua navegavel`);
 for(const l of LAKES)assert.ok(w.inSwimNet(l.x,l.z),`seed ${seed}: ${l.n} fora da rede`);
 // todo rio tem agua da rede ao longo do trajeto (amostra a cada ~20 m,
 // tolerando o meandro de +-4 m do canal)
 for(const[ri,river]of RIVERS.entries())for(let s=1;s<river.length;s++){
  const a=river[s-1],b=river[s],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let t=0;t<=1;t+=20/L){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;let near=false;
   for(let dx=-12;dx<=12&&!near;dx+=4)for(let dz=-12;dz<=12;dz+=4)
    if(w.inSwimNet(x+dx,z+dz)){near=true;break}
   assert.ok(near,`seed ${seed}: rio ${ri} sem rede perto de ${Math.round(x)},${Math.round(z)}`)}}
 ok(`seed ${seed}: rede principal ${share.toFixed(1)}% (${main}/${nav} celulas), 5 lagos e ${RIVERS.length} rios ligados, fp ${w.fingerprint()}`)}

// rotas nadando de verdade (move), seed padrao
const w=createWorld(20261);
swimRoute(w,[-180,-150],[470,60],'Lago Alto -> Lagoa das Garcas (2 lagos distantes)');
swimRoute(w,[-370,300],[78,68],'Lagoa do Vulcao -> Lago Espelho (corrego + tributario)');
swimRoute(w,[-236,-160],[-720,200],'cabeca do rio do oeste -> foz/mar');
swimRoute(w,[78,68],[520,640],'Lago Espelho -> mar sul (rio do sul + foz)');
swimRoute(w,[78,68],[-180,-150],'Lago Espelho -> Lago Alto (subindo a queda)');
ok('rotas nadando com move() sem encalhar nem sair da agua');

// confinamento: nao sai p/ terra, passable nega terra, encalhado foge p/ fundo
assert.equal(w.passable(4,-20,9,'swim'),false,'passable swim em terra');
assert.equal(w.passable(78,68,9,'swim'),true,'passable swim em agua funda');
{const p={x:78,z:68};let minDep=1e9;
 for(let i=0;i<2000;i++){const a=i*.37;w.move(p,p.x+Math.sin(a)*.8,p.z+Math.cos(a)*.8,9,'swim');
  minDep=Math.min(minDep,w.depth(p.x,p.z))}
 assert.ok(minDep>=SWIM_MIN-.02,'plesio saiu p/ raso/terra: '+minDep.toFixed(2))}
{const p={x:4,z:-20}; // encalhado: so anda p/ mais fundo
 for(let i=0;i<50;i++)w.move(p,p.x-1,p.z,9,'swim');
 assert.ok(w.depth(p.x,p.z)>=w.depth(4,-20),'encalhado andou p/ terra')}
ok('confinamento: move/passable nunca deixam o nadador em terra seca');

// spawn e resgate (jogador e selvagem)
assert.ok(w.depth(P(8).x,P(8).z)>1,'P(8) nasce em agua funda');
let s=99;const rnd=()=>{s=(Math.imul(s,1103515245)+12345)>>>0;return s/4294967296};
for(let i=0;i<50;i++){const[x,z]=waterSpot(w,rnd,0);
 assert.ok(w.depth(x,z)>.7&&w.inSwimNet(x,z),'waterSpot fora da rede')}
const W=newW(w,8,rnd);
assert.ok(w.depth(W.p[0].x,W.p[0].z)>=SWIM_MIN,'jogador plesio nasce nadando');
W.p[0].x=4;W.p[0].z=-20; // save antigo em terra
const wild=W.a.find(a=>a.k==8);wild.x=4;wild.z=-20;
sim(W,w,.1,true,rnd);
assert.ok(w.depth(W.p[0].x,W.p[0].z)>=.5&&w.inSwimNet(W.p[0].x,W.p[0].z),'jogador resgatado p/ a rede');
assert.ok(w.depth(wild.x,wild.z)>=.5&&w.inSwimNet(wild.x,wild.z),'selvagem resgatado p/ a rede');
ok('spawn na rede e resgate de encalhado (jogador e selvagem)');

// simulacao longa: ninguem em terra seca
{const W2=newW(w,8,rnd);let minP=1e9,minA=1e9;
 for(let i=0;i<3600;i++){sim(W2,w,.5,true,rnd);
  minP=Math.min(minP,w.depth(W2.p[0].x,W2.p[0].z));
  for(const a of W2.a)if(a.k==8&&a.h>0)minA=Math.min(minA,w.depth(a.x,a.z))}
 assert.ok(minP>=SWIM_MIN-.02,'jogador em terra na sim longa: '+minP.toFixed(2));
 assert.ok(minA>=SWIM_MIN-.02,'selvagem em terra na sim longa: '+minA.toFixed(2));
 console.log(`   sim longa 1800 s: prof. minima jogador ${minP.toFixed(2)} m, selvagens ${minA.toFixed(2)} m`)}
ok('simulacao longa sem plesiossauro em terra seca');

// beber/comer/atacar coerentes na agua
{const env_=env(w),p=P(8);p.w=40; // no Lago Espelho: agua doce
 assert.ok(env_.drink(p),'beber no lago');
 action({p:[p,null],a:[],b:w.bushes.map(()=>100)},p,'use',env_);
 assert.ok(p.w>40,'sede subiu bebendo no lago');
 const sea={...P(8),x:700,z:0};assert.ok(w.depth(sea.x,sea.z)>=SWIM_MIN,'ponto de mar navegavel');
 assert.equal(env_.drink(sea),null,'mar nao mata a sede');
 // IA sedenta no mar mira agua doce navegavel, nao a margem
 const a={k:8,x:700,z:0,r:0,h:90,hu:0,th:95,st:100,s:'Idle',id:'a0'};
 decide({time:.4,ev:{k:''},p:[null,null],a:[a],b:[]},w,a,[a],()=>.5);
 assert.equal(a.s,'Wander');assert.ok(a.to&&w.level(a.to.x,a.to.z)>0&&w.depth(a.to.x,a.to.z)>=.5,
  'IA sedenta no mar nao mirou agua doce navegavel');
 // mordida da agua e carcaca na agua
 const prey={k:1,x:p.x,z:p.z+5,h:100,m:50,act:0,rest:0,run:0,kind:'',ac:0,hurt:0};
 const W3={p:[p,null],a:[prey],b:[]};p.r=0;p.e=100;p.cd=0;p.g=50;
 action(W3,p,'atk',{drink:()=>null,bush:[],clear:()=>true,nest:()=>false,ok:()=>true});
 assert.ok(prey.h<100,'mordida nadando');
 prey.h=0;prey.m=40;p.f=40;p.ec=0;
 action(W3,p,'use',{drink:()=>null,bush:[],clear:()=>true,nest:()=>false,ok:()=>true});
 assert.ok(p.f>40,'comeu carcaca na agua')}
ok('beber (doce sim, mar nao), IA volta ao rio, morde e come nadando');
console.log('rede de agua ok —',n,'verificacoes');
