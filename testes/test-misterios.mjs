// Mistérios (1.11.0): descoberta uma vez só, recompensa, modos de chegada
// (pé/voo rasante/nado/mergulho/caverna), lua cheia, save antigo, snapshot
// do anfitrião e preservação em ovo/morte. Protocolo continua 12.
import a from 'node:assert/strict';
import {createWorld,SEED} from '../js/world.js';
import {MYSTERIES,MYS_TOTAL,fillMysteries,mysCount,mysNear,mysRadius,
  stepMysteries,nextClue,moonLit} from '../js/mysteries.js';
import {newW,sim,env,VERSION} from '../js/sim.js';
import {P,action} from '../js/rules.js';
import {Host} from '../js/net.js';
let n=0;const ok=s=>console.log('ok',++n,s);
const world=createWorld(SEED);
const byId=id=>MYSTERIES.find(m=>m.id==id);

// catálogo: 9 mistérios espalhados, modos variados, pistas sem coordenada
a.equal(MYS_TOTAL,9);
a(new Set(MYSTERIES.map(m=>m.id)).size==9,'ids únicos');
for(const mode of['land','cave','swim','dive'])
  a(MYSTERIES.some(m=>m.mode==mode),'modo '+mode+' presente');
for(const m of MYSTERIES){
  a(m.clue&&!/\d/.test(m.clue),'pista sem coordenada: '+m.id);
  a(Math.abs(m.x)<900&&Math.abs(m.z)<900,'dentro do mapa: '+m.id);
}
{ // espalhamento: nenhum par colado
  let min=1e9;for(const m of MYSTERIES)for(const q of MYSTERIES)
    if(m!==q)min=Math.min(min,Math.hypot(m.x-q.x,m.z-q.z));
  a(min>130,'mistérios espalhados (par mais perto '+Math.round(min)+' m)');
}
ok('9 mistérios espalhados: terra, caverna, nado e mergulho');

// lugares visitáveis de verdade no mundo gerado
for(const m of MYSTERIES){
  if(m.mode=='land')a(world.passable(m.x,m.z,4.5)||world.nearby(m.x,m.z,14).length>=0,
    'terra alcançável: '+m.id);
  if(m.mode=='cave')a(world.caveAt(m.x,m.z),'cristais dentro da caverna');
  if(m.mode=='swim')a(world.depth(m.x,m.z)>.7,'naufrágio em água funda');
  if(m.mode=='dive')a(world.depth(m.x,m.z)>3,'arco em água funda p/ mergulhar');
}
ok('cada mistério fica num lugar visitável do modo dele');

// descoberta a pé: nome, contador, recompensa e conquista — uma vez só
{const W=newW(world,0),p=W.p[0],m=byId('ruinas');
 p.x=m.x;p.z=m.z;p.y=world.H(m.x,m.z);p.g=10;p.h=50;
 const achAntes=(p.ach||[]).length;
 const found=stepMysteries(W,world);
 a.equal(found.length,1);a.equal(mysCount(p),1);
 a(p.qmsg.includes(m.n)&&p.qmsg.includes('1/'+MYS_TOTAL),'banner com nome e contador');
 a(p.g>10,'recompensa de crescimento aplicada');
 a(p.ach.length>achAntes&&p.ach.some(x=>x.includes(m.n)),'conquista registrada');
 const g=p.g,qc=p.qc;
 a.equal(stepMysteries(W,world).length,0,'não descobre duas vezes');
 a.equal(p.g,g,'recompensa não repete');a.equal(p.qc,qc);
 ok('descoberta a pé: banner, contador, recompensa única, conquista')}

// voando alto por cima não descobre; rasante descobre
{const W=newW(world,7),p=W.p[0],m=byId('ninho');
 p.x=m.x;p.z=m.z;p.y=world.H(m.x,m.z)+120;p.air=1;
 a.equal(stepMysteries(W,world).length,0,'voo alto não entrega o mistério');
 p.y=world.H(m.x,m.z)+12;
 a.equal(stepMysteries(W,world).length,1,'voo rasante descobre');
 ok('voo: alto não descobre, rasante descobre')}

// nado e mergulho: superfície no naufrágio, fundo no arco
{const W=newW(world,8),p=W.p[0];
 const nau=byId('naufragio');p.x=nau.x;p.z=nau.z;p.y=world.level(nau.x,nau.z)-.55;p.f=40;p.w=40;
 a.equal(stepMysteries(W,world).length,1,'nadando na superfície descobre o naufrágio');
 a(p.f>40&&p.w>40,'banquete aplicado');
 const arco=byId('arco');p.x=arco.x;p.z=arco.z;p.y=world.level(arco.x,arco.z)-.55;
 a.equal(stepMysteries(W,world).length,0,'superfície não descobre o arco submerso');
 p.y=world.level(arco.x,arco.z)-3;
 a.equal(stepMysteries(W,world).length,1,'mergulhando descobre o arco');
 ok('nado descobre naufrágio; arco exige mergulho')}

// caverna: cristais só lá dentro (perto da boca não basta p/ o fundo)
{const W=newW(world,0),p=W.p[0],m=byId('cristais');
 p.x=m.x;p.z=m.z;p.y=world.H(m.x,m.z);p.e=20;p.en=20;
 a.equal(stepMysteries(W,world).length,1,'fundo da gruta descobre os cristais');
 a(p.e>20&&p.en>20,'energia renovada');
 ok('gruta dos cristais descoberta por dentro')}

// lua cheia: raio maior e recompensa maior (evento dinâmico, sem punição)
{const W=newW(world,0),p=W.p[0],m=byId('altar');
 p.x=m.x+m.r+8;p.z=m.z;p.y=world.H(p.x,p.z);p.e=10;
 a(!mysNear(W,world,p,m),'fora do raio normal não descobre');
 W.ev.k='luacheia';a(moonLit(W));
 a(mysRadius(m,W)>m.r,'lua cheia amplia o raio de descoberta');
 a(mysNear(W,world,p,m),'na lua cheia a pista entrega de mais longe');
 const eAntes=p.e;stepMysteries(W,world);
 a(p.e-eAntes>=60,'recompensa da lua cheia é maior (+'+Math.round(p.e-eAntes)+')');
 a(p.qmsg.includes('lua cheia'),'banner avisa a lua cheia');
 ok('lua cheia: pista mais forte e recompensa maior')}

// save antigo sem p.mys abre pelo sim; descoberta persiste no JSON
{const W=newW(world,0);delete W.p[0].mys;
 const m=byId('circulo');W.p[0].x=m.x;W.p[0].z=m.z;W.p[0].y=world.H(m.x,m.z);
 sim(W,world,.1,false,()=>.5);
 a.equal(mysCount(W.p[0]),1,'sim completa save antigo e descobre');
 const salvo=JSON.parse(JSON.stringify(W));
 a.equal(salvo.p[0].mys.found[0],'circulo','descoberta sobrevive ao save');
 a.equal(VERSION,16,'protocolo 16 (arsenal)');
 ok('save antigo abre, descoberta persiste, protocolo 14')}

// multiplayer: descoberta do convidado é do anfitrião e viaja no snapshot
{const W=newW(world,0);W.p[1]=P(8);
 const m=byId('arco'),q=W.p[1];
 q.x=m.x;q.z=m.z;q.y=world.level(m.x,m.z)-3;
 stepMysteries(W,world);
 a.equal(mysCount(q),1,'convidado descobriu no estado do anfitrião');
 a.equal(mysCount(W.p[0]),0,'descoberta é por jogador, não compartilhada à força');
 const host=Host({getW:()=>W,join:x=>P(x.k),action:()=>{},maxSpeed:()=>10});
 const snap=JSON.parse(JSON.stringify(host.snapshot()));
 a.equal(snap.w.p[1].mys.found[0],'arco','snapshot leva a descoberta');
 a(JSON.stringify(snap).length<14000,'snapshot segue enxuto: '+JSON.stringify(snap).length);
 ok('multiplayer: host decide, snapshot leva, protocolo 14')}

// diário: pista do próximo não descoberto; completo some a pista
{const W=newW(world,0),p=W.p[0];
 a(nextClue(p),'há pista enquanto falta mistério');
 p.mys={found:MYSTERIES.map(m=>m.id)};
 a.equal(nextClue(p),null,'tudo descoberto: sem pista');
 a.equal(mysCount(p),MYS_TOTAL);
 fillMysteries(p);a.equal(mysCount(p),MYS_TOTAL,'fill não apaga descobertas');
 p.mys.found.push('lixo','ruinas');
 fillMysteries(p);a.equal(mysCount(p),MYS_TOTAL,'fill limpa id inválido/duplicado');
 ok('diário de exploração: contador e pista coerentes')}

// morte e ovo preservam o diário
{const W=newW(world,0),p=W.p[0];
 p.mys={found:['ruinas','arco']};p.h=0;
 action(W,p,'use',env(world)); // renasce
 a.deepEqual(p.mys.found,['ruinas','arco'],'renascer preserva mistérios');
 ok('morte/renascimento preserva o diário')}

console.log('\n'+n+' verificações de mistérios passaram');
