// 1.10.0: voo real, nado/mergulho, camera 360/zoom/1a pessoa, mapa
// expandido (1,84 km) e protocolo 14 com altitude. Da raiz:
// node testes/test-voo-nado-camera.mjs
import a from 'node:assert/strict';
import {createWorld,HALF,LANDMARKS,LAKES,BIOMES} from '../js/world.js';
import {ensureMotion,stepFly,stepSwim,flyCollide,surfaceAt,swimBand,FLY} from '../js/motion.js';
import {createRig,clampZoom,fpEye,freeDistance} from '../js/camera.js';
import {newW,sim,env,VERSION,FAUNA} from '../js/sim.js';
import {Host,Guest} from '../js/net.js';
import {P,SP,action} from '../js/rules.js';
import {catchFish,fishField,fishPos} from '../js/fish.js';
let n=0;const ok=s=>console.log('ok',++n,s);
const w=createWorld();
const rng=s=>()=>(s=s*16807%2147483647)/2147483647;

// ---- mapa expandido ----
a.equal(HALF*2,1840,'mapa de 1,84 km');
for(const nome of['Planalto das Samambaias','Cânion Vermelho','Cratera do Véu',
 'Cachoeira do Véu','Gruta do Véu','Praia dos Ossos','Recife Azul','Ilhotas Gêmeas'])
 a.ok(LANDMARKS.some(l=>l.n==nome),'marco novo: '+nome);
a.ok(LANDMARKS.length>=23,'marcos: '+LANDMARKS.length);
for(const b of['canyon','fernwood','reef'])a.ok(BIOMES[b],'bioma '+b);
ok('mapa 1,84 km com 8 lugares novos nomeados');
// rede de agua: todos os lagos + lagoa do recife na mesma componente
for(const L of LAKES)a.ok(w.inSwimNet(L.x,L.z),'lago na rede: '+L.n);
a.ok(w.inSwimNet(-660,470)&&w.depth(-660,470)>4,'lagoa do Recife Azul na rede e funda');
ok('rede de agua conecta lagos novos, recife e mar');
// lugares novos tem conteudo (solidos/props por perto, nao vazio)
for(const[x,z,nome]of[[690,600,'planalto'],[700,-255,'canion'],[-612,-402,'cratera'],
 [-140,790,'praia dos ossos'],[-578,412,'recife'],[90,-785,'ilhotas']]){
 const perto=w.nearby(x,z,60).length;
 a.ok(perto>3,nome+' com cenario perto: '+perto)}
ok('lugares novos povoados de cenario');
// samambaias gigantes no planalto
a.ok(w.solids.some(o=>o.b=='fernwood'&&o.s>2),'samambaia gigante existe');
ok('samambaias gigantes no Planalto');

// ---- voo ----
{const p={k:7,x:4,z:-20,h:100,e:100};ensureMotion(p,w,'fly');
a.equal(p.air,0);a.ok(Math.abs(p.y-w.H(4,-20))<.01,'pousado no chao');
let ev=stepFly(p,w,.05,{vert:1,stamina:100});
a.ok(ev.tookOff&&p.air,'decola com Subir');
for(let i=0;i<200;i++)stepFly(p,w,.05,{vert:1,forward:1,stamina:100});
a.ok(p.y>w.H(p.x,p.z)+55,'ganhou altura: '+p.y.toFixed(0));
// planar quase mantem (perde pouco)
const y0=p.y;for(let i=0;i<100;i++)stepFly(p,w,.05,{vert:0,forward:1,stamina:100});
a.ok(y0-p.y<6,'plana perdendo pouco: '+(y0-p.y).toFixed(1));
// teto
for(let i=0;i<600;i++)stepFly(p,w,.05,{vert:1,forward:1,stamina:100});
a.ok(p.y<=FLY.ceil+.01,'teto de voo respeitado: '+p.y.toFixed(0));
// descer e pousar
for(let i=0;i<600&&p.air;i++)stepFly(p,w,.05,{vert:-1,forward:0,stamina:100});
a.equal(p.air,0,'pousou com Descer');
a.ok(Math.abs(p.y-surfaceAt(w,p.x,p.z))<.01,'pousado na superficie');
ok('voo: decolar, subir, planar, teto e pousar')}
// voo sobre a montanha sem atravessar encosta nem arvore
{const p={k:7,x:-250,z:-90,h:100,y:w.H(-250,-90)+8,vy:0,air:1};
let atravessou=false;
for(let i=0;i<400;i++){const nx=p.x,nz=p.z-.6;
const[fx,fz]=flyCollide(p,w,nx,nz,1.1);p.x=fx;p.z=fz;
stepFly(p,w,.05,{vert:0,forward:1,stamina:100});
if(p.y<w.H(p.x,p.z)-.01)atravessou=true}
a.ok(!atravessou,'nunca abaixo do terreno voando p/ a serra');
a.ok(p.y>60,'subiu acompanhando a serra: '+p.y.toFixed(0)+' em z='+p.z.toFixed(0));
const tree=w.solids.find(o=>o.kind=='tall'&&w.slope(o.x,o.z)<.2);
const q={k:7,x:tree.x-8,z:tree.z,y:w.H(tree.x,tree.z)+3,vy:0,air:1};
for(let i=0;i<80;i++){const[fx,fz]=flyCollide(q,w,q.x+.4,q.z,1.1);q.x=fx;q.z=fz}
a.ok(Math.hypot(q.x-tree.x,q.z-tree.z)>=tree.r+1,'nao atravessa a copa/tronco');
const alto={...q,y:w.H(tree.x,tree.z)+40};
const[hx]=flyCollide(alto,w,tree.x,tree.z,1.1);
a.equal(hx,tree.x,'acima da copa passa livre');
ok('voo: colisao com encosta e arvores, livre por cima')}
// sem folego nao sobe direito; pousado nao decola sem folego
{const p={k:7,x:4,z:-20,h:100};ensureMotion(p,w,'fly');
stepFly(p,w,.05,{vert:1,stamina:2});a.equal(p.air,0,'sem folego nao decola');
p.air=1;p.y+=30;const y0=p.y;
for(let i=0;i<100;i++)stepFly(p,w,.05,{vert:1,forward:1,stamina:0});
a.ok(p.y-y0<14,'sem folego sobe pouco: '+(p.y-y0).toFixed(1));
ok('voo: folego limita subida')}
// IA selvagem voando entre habitats e nadando fundo
{const W=newW(w,0,rng(7));
for(let i=0;i<2400;i++)sim(W,w,.1,true,rng(i+3));
const pteros=W.a.filter(x=>x.k==7),plesios=W.a.filter(x=>x.k==8);
a.ok(pteros.length>=4&&pteros.every(x=>Number.isFinite(x.y)),'pteros com altitude');
a.ok(pteros.some(x=>x.air&&x.y>w.H(x.x,x.z)+10),'ptero selvagem voando alto');
a.ok(plesios.every(x=>w.depth(x.x,x.z)>=.25),'plesios na agua');
a.ok(W.a.every(x=>Math.abs(x.x)<HALF&&Math.abs(x.z)<HALF),'fauna dentro do mapa');
ok('IA: pteros voam, plesios nadam, fauna no mapa novo')}

// ---- nado ----
{const p={k:8,x:78,z:68,h:100};ensureMotion(p,w,'swim');
const[bottom,top,lvl]=swimBand(p,w);
a.ok(p.y<=top+.01&&p.y>=bottom-.01,'nasce na faixa de nado');
// nao afunda sozinho
const y0=p.y;for(let i=0;i<200;i++)stepSwim(p,w,.05,{vert:0});
a.ok(Math.abs(p.y-y0)<.05,'flutuacao neutra: nao afunda sozinho');
// mergulha fundo e volta
for(let i=0;i<200;i++)stepSwim(p,w,.05,{vert:-1});
a.ok(lvl-p.y>4,'mergulhou fundo: '+(lvl-p.y).toFixed(1)+' m');
a.ok(p.y>=bottom-.01,'nao atravessa o fundo');
for(let i=0;i<200;i++)stepSwim(p,w,.05,{vert:1});
a.ok(Math.abs(p.y-top)<.05,'voltou a superficie');
// respiracao: sem folego sobe sozinho, sem dano
p.br=1;for(let i=0;i<200;i++)stepSwim(p,w,.05,{vert:-1});
a.ok(p.br<100,'respiracao gasta mergulhado');
let subiu=false;for(let i=0;i<400;i++){const ev=stepSwim(p,w,.05,{vert:-1});if(ev.breathUp)subiu=true}
a.ok(subiu||p.y>lvl-2,'sem respiracao forca a subida');
a.equal(p.h,100,'sem punicao de vida');
ok('nado: superficie, mergulho, fundo, respiracao leve')}
// pescar mergulhando (1.11.0: alcance vertical generoso — superficie pega
// peixe fundo e vice-versa; de muito acima da agua, nao)
{const W=newW(w,8,rng(5));W.fish.ft=10;const field=fishField(w);
a.ok(field.schools.length>=18,'cardumes: '+field.schools.length);
let fundo=null;
for(const f of field.fish){const pos=fishPos(w,f,10,[]);
 if(w.level(pos.x,pos.z)-pos.y>1.4){fundo={f,pos};break}}
a.ok(fundo,'existe peixe mergulhado');
for(const f of field.fish)if(f.id!==fundo.f.id)W.fish.eaten[f.id]=110;
const eater={k:8,x:fundo.pos.x,z:fundo.pos.z,r:0,h:100,y:w.level(fundo.pos.x,fundo.pos.z)+4};
a.ok(!catchFish(W,w,eater),'de muito acima da agua nao pega peixe');
eater.y=w.level(fundo.pos.x,fundo.pos.z)-.4;
a.ok(catchFish(W,w,eater),'da superficie pega peixe fundo (vertical generoso)');
ok('pesca mergulhando com alcance vertical')}
// ataque com altura coerente
{const W=newW(w,7,rng(9));const p=W.p[0];p.x=0;p.z=0;p.y=80;p.air=1;p.e=100;
const alvo=W.a[0];Object.assign(alvo,{x:3,z:0,y:w.H(3,0),h:50});
action(W,p,'atk',env(w));a.equal(alvo.h,50,'do alto nao morde quem esta no chao');
p.y=alvo.y+1;p.cd=0;p.e=100;action(W,p,'atk',env(w));
a.ok(alvo.h<50,'na mesma altura morde');
ok('ataque respeita altura')}

// ---- camera ----
{const rig=createRig({});
rig.turn(2000,0);a.ok(Math.abs(rig.targetYaw)>6.28,'yaw gira 360+ livre');
rig.turn(0,99999);a.equal(rig.targetPitch,1.25,'pitch teto (quase de cima)');
rig.turn(0,-99999);a.equal(rig.targetPitch,-.55,'pitch piso (camera baixa)');
rig.recenter(1.2);a.equal(rig.targetYaw,1.2);a.equal(rig.targetPitch,.42);
a.ok(clampZoom(99,3)==2.6&&clampZoom(.01,3)==.42,'zoom aberto e fechado');
const fp=createRig({fp:true});fp.turn(0,-500);
a.ok(fp.targetFpPitch>0&&fp.targetFpPitch<=1.1,'1a pessoa olha p/ cima');
fp.turn(0,99999);a.equal(fp.targetFpPitch,-1.1,'1a pessoa olha p/ baixo');
a.ok(fpEye(20,1).up>fpEye(4.5,.45).up,'olho da 1a pessoa escala com a especie');
const livre=freeDistance({x:0,z:0,base:30,yaw:0,pitch:.4,desired:12,minDist:2,
 heightAt:()=>0,obstaclesAt:()=>[{x:0,z:-6,r:.6,y:0,s:1,kind:'tall'}]});
a.equal(livre,12,'camera alta nao colide com copa baixa');
ok('camera 360, zoom, recentralizar e 1a pessoa')}

// ---- protocolo 14 ----
a.equal(VERSION,15,'protocolo 15 declarado');
{let now=1000;const W=newW(w,0,rng(2));
const h=Host({getW:()=>W,now:()=>now,join:m=>P(m.k),
 action:(p,x)=>action(W,p,x,env(w)),maxSpeed:()=>30,limit:920,
 valid:()=>true,validY:y=>y<240}),g=Guest({now:()=>now});
let hello;h.receive({t:'oi',k:7},m=>hello=m);
const p=W.p[1];Object.assign(p,{k:7,x:0,z:0,y:20,air:1});
now+=500;const m={...g.move({...p,x:2,y:42,vy:5,air:1,vert:1})};
h.receive(m);a.equal(p.y,42,'altitude do convidado aceita');a.equal(p.vert,1);
now+=500;const tp=p.tp;h.receive({...g.move({...p,x:3,y:999})});
a.ok(p.tp>tp&&p.y==42,'altitude impossivel recusada');
const snap=h.snapshot();a.ok('y' in snap.w.a[0]&&'air' in snap.w.a[0],
 'snapshot leva altitude da fauna');
const size=JSON.stringify(snap).length;
a.ok(size<14000,'snapshot enxuto: '+size+' bytes');
ok('protocolo 14: altitude sincroniza e e validada')}
// save antigo sem y/br/bushes novos abre
{const W=newW(w,8,rng(4));delete W.p[0].y;delete W.p[0].br;W.b=W.b.slice(0,240);
for(const x of W.a){delete x.y;delete x.air}
sim(W,w,.1,true,rng(1));
a.ok(Number.isFinite(W.p[0].y),'save antigo ganha altitude');
a.equal(W.b.length,w.bushes.length,'arbustos novos completados');
ok('save antigo compativel')}
console.log('voo/nado/camera/mapa ok —',n,'verificações');
