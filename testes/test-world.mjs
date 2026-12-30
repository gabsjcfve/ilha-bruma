// Testes do mundo (terreno, biomas, água, colisões, clima, seed). Da raiz: node testes/test-world.mjs
import a from 'node:assert/strict';import {readFileSync as rd} from 'node:fs';
import {createWorld,SEED,HALF,N,BIOMES,LANDMARKS,RIVERS,CAVES,spot} from '../js/world.js';
import {newW,sim,env,maxSpeed,LIMIT,FAUNA} from '../js/sim.js';
import {stepWeather,newWeather,WEATHER} from '../js/weather.js';
import {action,P,SP} from '../js/rules.js';import {Host,Guest} from '../js/net.js';
let n=0;const ok=s=>console.log('ok',++n,s),copy=x=>JSON.parse(JSON.stringify(x)),rng=s=>()=>(s=s*16807%2147483647)/2147483647;
let t=Date.now();const w=createWorld(),ms=Date.now()-t,w2=createWorld();
a.equal(w.fingerprint(),w2.fingerprint());a.deepEqual(w.plants(3,-2,32,2.6),w2.plants(3,-2,32,2.6));a.notEqual(createWorld(SEED+1).fingerprint(),w.fingerprint());ok(`mesma seed gera o mesmo mundo (${w.fingerprint()}, ${ms} ms no Node)`);
a(!/Math\.(sin|cos|tan|atan2?|pow|exp|log|hypot|random)\b/.test(rd(new URL('../js/world.js',import.meta.url),'utf8').replace(/\/\/.*$/gm,'')));ok('gerador usa só operações iguais em qualquer aparelho');
a(w.H0.every(Number.isFinite));a(Math.max(...[w.H(-250,-220)])>90);a(w.H(880,880)<-5,'mar no canto do mapa novo');let steep=0,flat=0,cells=0;for(let x=-450;x<450;x+=15)for(let z=-450;z<450;z+=15){const s=w.slope(x,z);cells++;if(s>.5)steep++;if(s<.08)flat++}a(steep/cells>.03);a(flat/cells<.6);ok('relevo: serra alta, mar em volta, não é plano');
const seen=new Set();for(let x=-880;x<880;x+=6)for(let z=-880;z<880;z+=6)seen.add(w.biome(x,z));for(const c of CAVES)seen.add(w.biome(c.x+c.dx*20,c.z+c.dz*20));
for(const b in BIOMES)a(seen.has(b),'bioma ausente: '+b);ok('os '+Object.keys(BIOMES).length+' biomas existem');
for(const r of RIVERS){for(let i=1;i<r.length;i++)a(r[i][2]<=r[i-1][2],'rio sobe');for(let i=1;i<r.length;i++){const[x0,z0]=r[i-1],[x1,z1]=r[i];if(Math.abs((x0+x1)/2)>500)continue;
let wet=false;for(let dx=-24;dx<=24&&!wet;dx+=2)for(let dz=-24;dz<=24;dz+=2)if(w.depth((x0+x1)/2+dx,(z0+z1)/2+dz)>.2){wet=true;break}a(wet,'trecho de rio seco em '+x0+','+z0)}}ok('rios descem e têm água em todos os trechos');
a.equal(w.drink(36,34,4),'agua');a.equal(w.drink(4,-20,4),null);a.equal(w.drink(-60,462,5),null);ok('água doce bebe; clareira seca e mar não');
let pant=false;for(let x=180;x<290&&!pant;x+=4)for(let z=180;z<290;z+=4)if(w.drink(x,z,4)=='pantano'){pant=true;break}a(pant);ok('pântano tem água turva');
{const W=newW(w,0,rng(3)),p=W.p[0];Object.assign(p,{x:36,z:34,w:30,f:50});action(W,p,'use',env(w));a.equal(p.w,55);a.equal(p.kind,'drink');ok('beber usa a lógica de sede existente');
p.w=100;const[bx,bz]=w.bushes[0];Object.assign(p,{k:1,x:bx,z:bz,f:40});action(W,p,'use',env(w));a.equal(W.b[0],75);a.equal(p.f,55);for(let i=0;i<50;i++)sim(W,w,1,true,rng(5));a(W.b[0]>75);ok('arbusto consumido fica no estado oficial e se recupera')}
// colisões
const tree=w.solids.find(o=>o.kind=='tall'&&w.slope(o.x,o.z)<.2&&w.depth(o.x,o.z)==0&&w.nearby(o.x,o.z,9).length<=3);
{const p={x:tree.x-6,z:tree.z};for(let i=0;i<200;i++){w.move(p,p.x+.1,p.z,4.5);a(Math.hypot(p.x-tree.x,p.z-tree.z)>=tree.r+w.body(4.5)*.5-1e-6)}ok('tronco não é atravessado')}
{const p={x:-250,z:-90};let worst=0;for(let i=0;i<2000;i++){const h=w.H(p.x,p.z),ox=p.x,oz=p.z;w.move(p,p.x,p.z-.3,4.5);const d=Math.hypot(p.x-ox,p.z-oz);if(d>.05)worst=Math.max(worst,(w.H(p.x,p.z)-h)/d)}a(worst<1.6,worst);ok('subida íngreme demais é barrada (pior passo '+worst.toFixed(2)+')')}
{const p={x:78,z:5};for(let i=0;i<600;i++)w.move(p,p.x,p.z+.3,4.5);a(w.depth(p.x,p.z)<=w.maxDepth(4.5)+.01);a(p.z<68);ok('água funda não é atravessada a pé')}
for(const c of CAVES){const p={x:c.x-c.dx*6,z:c.z-c.dz*6};for(let i=0;i<500;i++)w.move(p,p.x+c.dx*.25,p.z+c.dz*.25,4.5);a(w.caveAt(p.x,p.z),c.n+' não se entra');const d=(p.x-c.x)*c.dx+(p.z-c.z)*c.dz;a(d>c.len*.6&&d<c.len+2,c.n+' '+d);
for(const side of[-1,1]){const q={x:c.x+c.dx*c.len/2,z:c.z+c.dz*c.len/2};for(let i=0;i<300;i++)w.move(q,q.x-c.dz*.25*side,q.z+c.dx*.25*side,4.5);a(Math.abs((q.z-c.z)*c.dx-(q.x-c.x)*c.dz)<c.w+2,'parede atravessada em '+c.n)}}ok('cavernas: entra, chega ao fundo e as paredes seguram');
// alcançabilidade: do ninho se chega a todos os marcos, com raptor e tricerátopo
for(const len of[4.5,7.5]){const S=4,vis=new Set(['4,-20']),q=[[4,-20]],todo=new Set(LANDMARKS.filter(l=>l.n!='Lago Espelho'));
while(q.length&&todo.size){const[x,z]=q.shift();for(const l of todo)if(Math.hypot(x-l.x,z-l.z)<25)todo.delete(l);for(const[dx,dz]of[[S,0],[-S,0],[0,S],[0,-S]]){const nx=x+dx,nz=z+dz,k=nx+','+nz;if(vis.has(k))continue;const p={x,z};for(let i=1;i<=8;i++)w.move(p,p.x+dx/8,p.z+dz/8,len);if(Math.abs(p.x-nx)+Math.abs(p.z-nz)<2.5){vis.add(k);q.push([nx,nz])}}}
a.equal(todo.size,0,'inalcançável para '+len+' m: '+[...todo].map(l=>l.n))}ok('todos os marcos são alcançáveis a pé');
// fauna
{const W=newW(w,0,rng(11));a.equal(W.a.length,FAUNA.length);for(const d of W.a){a(w.passable(d.x,d.z,SP[d.k].len,SP[d.k].fly?'fly':SP[d.k].swim?'swim':undefined),'nasceu preso');a(SP[d.k].swim?w.depth(d.x,d.z)>.5:w.depth(d.x,d.z)<.3,'habitat do nascimento')}
W.p[0].h=1e9;for(let i=0;i<3000;i++){W.p[0].x=W.a[i%W.a.length].x+40;W.p[0].z=W.a[i%W.a.length].z;sim(W,w,.1,true,rng(i+1))}for(const d of W.a){a(Math.abs(d.x)<HALF&&Math.abs(d.z)<HALF);a(SP[d.k].swim||SP[d.k].fly||w.depth(d.x,d.z)<=1.5,'bicho afundou')}ok(W.a.length+' animais nascem e andam em chão válido')}
// clima e horário
{const W={...newWeather()},r=rng(9),kinds=new Set();let maxStep=0;for(let i=0;i<40000;i++){const before=W.rain;stepWeather(W,.5,r);kinds.add(W.wx);maxStep=Math.max(maxStep,Math.abs(W.rain-before));a(W.rain>=0&&W.rain<=1&&W.wet>=0&&W.wet<=1)}
a.equal(kinds.size,Object.keys(WEATHER).length);a(maxStep<.02);ok('7 climas, com mudança gradual')}
// anfitrião -> convidado
{let now=1000;const W=newW(w,0,rng(2)),h=Host({getW:()=>W,now:()=>now,join:m=>P(m.k),action:(p,x)=>action(W,p,x,env(w)),maxSpeed,limit:LIMIT,valid:(x,z,p)=>w.passable(x,z,SP[p.k].len)}),g=Guest({now:()=>now});
let hello;h.receive({t:'oi',k:0},m=>hello=copy(m));a.equal(hello.seed,w.seed);a.equal(hello.v,14);a.equal(createWorld(hello.seed).fingerprint(),w.fingerprint());ok('convidado recebe a seed e gera a mesma ilha');
for(let i=0;i<300;i++)sim(W,w,.5,true,rng(i+7));W.wx='forte';const view=g.receive(copy(h.snapshot())).w;for(const k of['time','wx','rain','cloud','fog','wind','wet','bolt'])a.equal(view[k],W[k]);a.deepEqual(view.b,W.b);ok('horário, clima e recursos chegam iguais');
const size=JSON.stringify(h.snapshot()).length;a(size<14000,size);ok('estado enviado sem geometria ('+size+' bytes)');
const p=W.p[1];Object.assign(p,{x:400,z:100});now+=100;const m={...g.move(p),x:400.5};h.receive(m);a.equal(p.x,400.5);ok('posição além de 300 m é aceita no mapa novo');
const before=p.x;now+=100;h.receive({...g.move(p),x:tree.x,z:tree.z});a.equal(p.x,before);ok('salto para dentro de árvore é recusado')}
