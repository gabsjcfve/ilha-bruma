// Ilha Bruma 2.0 — mundo vivo/jogabilidade/audio (frente VIVO).
// IA: manada coesa, ninguem idle eterno, fuga/caca, pouso/mergulho.
// Particulas: pooling limitado por perfil. Audio: ambientMix por bioma
// incl. vulcao. Sem WebGL/WebAudio: 'three' vira stub minimo via loader.
import a from 'node:assert/strict';
import {register} from 'node:module';
const STUB=`
export class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
 set(x,y,z){this.x=x;this.y=y;this.z=z;return this}setScalar(v){this.x=this.y=this.z=v;return this}}
export class Euler{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
 set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
export class Quaternion{setFromEuler(){return this}}
export class Matrix4{compose(){return this}}
export class Color{set(v){this.v=v;return this}setHex(v){this.v=v;return this}
 offsetHSL(){return this}}
export class BufferAttribute{constructor(arr,n){this.array=arr;this.itemSize=n;
 this.count=arr.length/n}setX(i,v){this.array[i]=v}setUsage(){}}
export class InstancedBufferAttribute extends BufferAttribute{}
export class Float32BufferAttribute extends BufferAttribute{}
class Geo{constructor(){this.attributes={position:new BufferAttribute(new Float32Array(9),3),
 normal:new BufferAttribute(new Float32Array(9),3),
 uv:new BufferAttribute(new Float32Array(6),2)}}
 toNonIndexed(){return this}applyMatrix4(){return this}
 setAttribute(k,v){this.attributes[k]=v}computeVertexNormals(){}}
export class BufferGeometry extends Geo{}
export class CylinderGeometry extends Geo{}
export class SphereGeometry extends Geo{}
export class ConeGeometry extends Geo{}
export class RingGeometry extends Geo{}
class Mat{constructor(o){this.color=new Color();Object.assign(this,o)}}
export class MeshLambertMaterial extends Mat{}
export class MeshBasicMaterial extends Mat{}
export class PointsMaterial extends Mat{}
export class ShaderMaterial extends Mat{}
export class CanvasTexture{constructor(){}}
export const SRGBColorSpace='srgb',DoubleSide=2,DynamicDrawUsage=1;
export class Object3D{constructor(){this.position=new Vector3();
 this.rotation=new Euler();this.scale=new Vector3(1,1,1);this.matrix={};
 this.visible=true;this.children=[]}
 updateMatrix(){}add(...c){this.children.push(...c)}}
export class InstancedMesh extends Object3D{constructor(g,m,n){super();
 this.geometry=g;this.material=m;this.count=n;this.instanceMatrix={};
 this.instanceColor={};this._cap=n}
 setMatrixAt(){}setColorAt(){}}
export class Points extends Object3D{constructor(g,m){super();this.geometry=g;this.material=m}}
export class Mesh extends Object3D{constructor(g,m){super();this.geometry=g;this.material=m}}
export class Group extends Object3D{}`;
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
 if(spec==='three')return{url:'data:text/javascript,'+
  encodeURIComponent(${JSON.stringify(STUB)}),shortCircuit:true};
 return next(spec,ctx)}`));
globalThis.document={createElement:()=>({width:0,height:0,
 getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};

const {decide,ecosystem,herdSlot,idlePlan}=await import('../js/ai.js');
const {SP,P,action,massOf,moveProfile,inArc,hitRange}=await import('../js/rules.js');
const {needs}=await import('../js/survival.js');
const {ambientMix,volcanoLevel,surfaceFor,footstepProfile,breathProfile}=
 await import('../js/audio.js');
const {createParticles,PARTICLE_CAPS}=await import('../js/particles.js');
const {createLife,flockBird,LIFE_COUNTS}=await import('../js/life.js');
const {fishPos,fishField}=await import('../js/fish.js');
const {createDrawStats}=await import('../js/perf.js');
let n=0;const ok=m=>console.log('ok',++n,m);

// mundo falso plano e seco (IA pura); lago falso p/ nadador/peixe
const pond=(x,z)=>Math.hypot(x,z+30)<16;
const world={seed:7,biome:()=>'plain',H:()=>2,level:(x,z)=>pond(x,z)?1:-99,
 depth:(x,z)=>pond(x,z)?.5:0,
 slope:()=>0,maxDepth:()=>2,nearby:()=>[],bushes:[[8,0],[40,10],[-30,20]],
 drink:(x,z)=>pond(x,z),inSwimNet:()=>false,nearestSwim:(x,z)=>[x,z],
 move:(e,x,z)=>{e.x=Math.max(-880,Math.min(880,x));e.z=Math.max(-880,Math.min(880,z));return true}};
const mk=(k,o={})=>({k,x:0,z:0,r:0,h:SP[k].hp,m:80,act:0,ac:0,hu:0,th:0,
 st:100,s:'Idle',run:0,rest:0,...o});
const rng=seed=>{let s=seed;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648}};

// --- manada coesa: vagas em anel ao redor do centroide, sem empilhar
{const mates=[mk(1,{x:0,z:0,id:'a1'}),mk(1,{x:10,z:0,id:'a2'}),mk(1,{x:5,z:8,id:'a3'})];
 const slots=mates.map(m=>herdSlot(m,mates));
 for(const s of slots)a(Math.hypot(s.x-5,s.z-8/3)<12,'vaga perto do centroide');
 a(Math.hypot(slots[0].x-slots[1].x,slots[0].z-slots[1].z)>2,'vagas nao empilham');
 ok('manada: vagas coesas e espalhadas')}

// --- simulacao longa: ninguem idle/resting eterno; todos se mexem e giram
{const fauna=[mk(1,{x:0,z:0}),mk(1,{x:14,z:4}),mk(1,{x:-10,z:9}),
  mk(5,{x:30,z:-15}),mk(4,{x:-25,z:-10}),mk(2,{x:20,z:25}),mk(0,{x:-40,z:30})];
 const W={time:.5,fog:0,b:[100,100,100],p:[{...P(1),x:60,z:60}],a:fauna};
 const rnd=rng(42),prev=fauna.map(e=>[e.x,e.z]),path=fauna.map(()=>0),states=fauna.map(()=>new Set());
 let maxStill=0;
 for(let i=0;i<2400;i++){ecosystem(W,world,.25,rnd); // 10 min simulados
  W.b=W.b.map(v=>Math.min(100,v+.03)); // arbusto renasce (como no sim)
  fauna.forEach((e,j)=>{states[j].add(e.s);maxStill=Math.max(maxStill,e.stillT||0);
  path[j]+=Math.hypot(e.x-prev[j][0],e.z-prev[j][1]);prev[j]=[e.x,e.z]})}
 fauna.forEach((e,j)=>{a(path[j]>25,SP[e.k].n+' percorreu '+path[j].toFixed(0)+'m');a(states[j].size>=2,SP[e.k].n+' girou estados: '+[...states[j]] )});
 a(maxStill<20,'parado no maximo '+maxStill.toFixed(1)+'s (sem idle eterno)');
 ok('simulacao longa: mundo vivo, sem idle eterno')}

// --- fuga e caca continuam; bando de raptores divide a presa
{const W={time:.5,fog:0,b:[100],p:[],a:[]};
 const rex=mk(3,{hu:85}),para=mk(1,{z:14,r:Math.PI});
 decide(W,world,rex,[rex,para],()=>.5);a(['Stalking','Chasing'].includes(rex.s),'rex caca');
 decide(W,world,para,[para,rex],()=>.5);a.equal(para.s,'Fleeing','presa foge');
 const r1=mk(0,{hu:70,x:0,z:0,id:'a0',s:'Chasing',tg:'a9'}),
       r2=mk(0,{hu:70,x:4,z:-3,id:'a1'}),prey=mk(1,{x:0,z:20,id:'a9'});
 decide(W,world,r2,[r2,r1,prey],()=>.5);
 a.equal(r2.tg,'a9','raptor entra na caca do bando');
 ok('fuga, caca e caca em bando')}

// --- idlePlan: prazos limitados e repertorio por dieta/modo
{const rnd=rng(7),seen=new Set();
 for(let i=0;i<400;i++){const p=idlePlan(mk(1),rnd);seen.add(p.beh);
  a(p.dur>=4&&p.dur<=9,'prazo do idle limitado')}
 a(seen.has('pastar')&&seen.has('passo')&&seen.has('olhar'),'herbivoro: pastar/passo/olhar');
 const fly=new Set(),swim=new Set();
 for(let i=0;i<400;i++){fly.add(idlePlan(mk(7),rnd,true).beh);
  swim.add(idlePlan(mk(8),rnd).beh)}
 a(fly.has('descansar'),'voador pousa p/ descansar');
 a(swim.has('mergulho'),'nadador mergulha no idle');
 ok('idle com comportamento por dieta/modo')}

// --- voador cansado pousa; nadador varia profundidade
{const lake={...world,biome:()=>'river',H:()=>-3,level:()=>0,
  depth:(x,z)=>Math.hypot(x,z)<60?3:0,drink:()=>true,inSwimNet:()=>true,
  nearestSwim:(x,z)=>[x,z]};
 const ptero=mk(7,{x:0,z:80,y:40,air:1,st:10,s:'Recovering',hu:0,th:0});
 const W={time:.5,fog:0,b:[100],p:[{...P(1),x:30,z:30}],a:[ptero]};
 const rnd=rng(3);let minY=1e9;
 for(let i=0;i<240;i++){ecosystem(W,world,.25,rnd);minY=Math.min(minY,ptero.y)}
 a(minY<8,'pterodactilo cansado pousa (y min '+minY.toFixed(1)+')');
 const plesio=mk(8,{x:0,z:0,y:-.7,hu:0,th:0});
 const W2={time:.5,fog:0,b:[100],p:[{...P(1),x:30,z:30}],a:[plesio]};
 let lo=1e9,hi=-1e9;
 for(let i=0;i<480;i++){ecosystem(W2,lake,.25,rnd);
  lo=Math.min(lo,plesio.y);hi=Math.max(hi,plesio.y)}
 a(hi-lo>.5,'plesiossauro sobe e mergulha ('+lo.toFixed(2)+'..'+hi.toFixed(2)+')');
 ok('voo pousa p/ descansar; nado mergulha/sobe')}

// --- particulas: pooling limitado por perfil, tipos novos nao estouram
{const scene={add(){}};const ps=createParticles(scene);
 for(const q of['low','med','high']){ps.setQuality(q);
  for(let i=0;i<40;i++)ps.burst(0,1,0,'ripple',1,50);
  for(let i=0;i<40;i++)ps.burst(0,1,0,'ember',1,50);
  for(let i=0;i<40;i++)ps.burst(0,0,0,'print',1,50);
  const st=ps.stats();
  a(st.alive<=PARTICLE_CAPS[q],'pool '+q+' <= '+PARTICLE_CAPS[q]+' ('+st.alive+')');
  a.equal(st.calls,1,'particulas = 1 draw call')}
 ps.setQuality('med');ps.ambient(1,{x:0,z:0,biome:'volcano',day:.5,wind:.3,H:()=>0});
 ps.ambient(1,{x:0,z:0,biome:'jungle',day:.05,wind:.2,H:()=>0});
 a(ps.alive()>0,'ambiente vulcao/vagalumes emite no mesmo pool');
 ps.update(30);a.equal(ps.alive(),0,'pool esvazia com o tempo');
 ok('particulas: pooling limitado + ripple/pegada/brasa')}

// --- vida ambiente: bandos/caranguejos (borboletas removidas a pedido
// do Gabriel, 29/12/2026)
{const scene={kids:[],add(m){this.kids.push(m)}};
 const beach={...world,biome:()=>'beach',depth:()=>.05,H:()=>1};
 const life=createLife(scene,beach);life.setQuality('low');
 for(let i=0;i<60;i++)life(.1,{x:0,z:0},.5);
 const st=life.stats();
 a(st.birds<=LIFE_COUNTS.low.birds&&st.butterflies===0,
  'contagens por perfil, sem borboletas');
 a(st.crabs>0,'caranguejos na praia');a(st.frogs>0,'sapos na margem (etapa5)');a.equal(st.calls,3,'vida = 3 draw calls');
 life(.1,{x:0,z:0},.05);a.equal(life.stats().birds,0,'sem bando a noite');
 const b=flockBird(3,2);
 a([b.x,b.z,b.y].every(Number.isFinite),'helpers puros finitos');
 ok('vida ambiente contida (bandos/caranguejos/sapos, sem borboletas)')}

// --- audio: ambientMix por bioma, incl. vulcao contido
{const mata=ambientMix({biome:'jungle',day:1,wind:.3});
 a(mata.passaros>0&&mata.folhas>0&&mata.vulcao==0,'mata de dia');
 const noite=ambientMix({biome:'jungle',day:0,wind:.3});
 a(noite.corujas>0&&noite.passaros==0,'mata a noite');
 a(ambientMix({biome:'beach',day:1}).mar>0,'praia tem mar');
 a(ambientMix({biome:'river',day:1}).agua>0,'rio tem agua');
 a.equal(ambientMix({biome:'cave',cave:1,rain:1}).chuva,0,'caverna sem chuva');
 const vulc=ambientMix({biome:'volcano',day:1,wind:.3});
 a(vulc.vulcao>0&&vulc.vulcao<=.8,'vulcao: rumble contido ('+vulc.vulcao+')');
 a.equal(vulc.passaros,0,'sem passaros no vulcao');
 a(ambientMix({biome:'plain',volcano:.6}).vulcao>0,'proximidade do vulcao soa');
 a.equal(volcanoLevel('vulcao'),1,'bioma vulcao reconhecido');
 a.equal(surfaceFor('volcano',0,.2),'cinza','passo na cinza');
 a(footstepProfile('cinza',11,8).peak<=.52,'passo na cinza sem clipar');
 const bp=breathProfile(10,true),calm=breathProfile(100,false);
 a(bp.audible&&bp.interval<calm.interval&&!calm.audible,'respiracao por esforco');
 ok('audio: biomas + vulcao + respiracao')}

// --- jogabilidade: peso, arco legivel, ritmo do dia de 60 min
{a(massOf(5,100)>massOf(3,100)&&massOf(3,100)>massOf(0,0),'massa por especie/crescimento');
 const leve=moveProfile(0,100),pesado=moveProfile(5,100);
 a(leve.accel>pesado.accel&&leve.brake>pesado.brake&&leve.turn>pesado.turn,
  'leve acelera/freia/vira mais rapido');
 a(pesado.jumpCost>leve.jumpCost,'salto do gigante custa mais');
 const p={k:3,x:0,z:0,r:0,g:100},front={k:1,x:0,z:5},back={k:1,x:0,z:-5};
 a(inArc(p,front)&&!inArc(p,back),'arco de ataque legivel');
 a(hitRange(p,front)>5,'alcance cobre a presa a frente');
 // dia de 60 min parado: nao morre de fome/sede sem comer (so aperta)
 const q=P(1);q.f=q.w=100;
 for(let i=0;i<3600;i++){needs(q,1,{time:.5});
  if(i==1200||i==2400)q.f=Math.min(100,q.f+25); // 2 refeicoes
  if(i%900==450)q.w=Math.min(100,q.w+25)}        // 4 idas a agua
 a(q.h>50&&q.f>0&&q.w>0,'sobrevive um dia (fome '+q.f.toFixed(0)+
  ' sede '+q.w.toFixed(0)+' vida '+q.h.toFixed(0)+')');
 const run=P(0);run.run=1;const rest=P(0);rest.rest=1;
 for(let i=0;i<300;i++){needs(run,1,{time:.5});needs(rest,1,{time:.5})}
 a(run.f<rest.f&&run.w<rest.w,'correr gasta mais que descansar');
 ok('peso/arco/ritmo de sobrevivencia')}

// --- peixes: fuga com arranque e mergulho, sem sair da agua
{const lake={seed:11,H:()=>-4,level:()=>0,depth:()=>3.5};
 const field=fishField(lake);a(field.fish.length>0,'cardumes existem');
 const f=field.fish[0],p0=fishPos(lake,f,10,[]);
 const p1=fishPos(lake,f,10,[{x:p0.x+2,z:p0.z,y:-2.5}]);
 a(p1.fleeing&&p1.x<p0.x-.5,'arranque p/ longe do predador mergulhando');
 a(p1.y<p0.y,'peixe mergulha fugindo');
 a.deepEqual(fishPos(lake,f,10,[]),p0,'deterministico (multiplayer)');
 ok('cardume reage a predador/mergulho')}

// --- perf: draw stats por perfil
{const d=createDrawStats();
 d.add({calls:80,triangles:120000},'med');d.add({calls:100,triangles:160000},'med');
 d.add({calls:50,triangles:60000},'low');
 const s=d.summary();
 a.equal(s.med.calls,90);a.equal(s.med.maxCalls,100);a.equal(s.low.tris,60000);
 a(d.report().includes('med'),'relatorio por perfil');
 ok('perf: draw calls/triangulos por perfil')}

console.log('mundo vivo 2.0 ok —',n,'verificacoes');
