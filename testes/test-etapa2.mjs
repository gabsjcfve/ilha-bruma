// Etapa 2 (Documento Mestre): estabilidade e jogabilidade.
// Da raiz: node testes/test-etapa2.mjs
import assert from 'node:assert';
import {createWorld,SEED} from '../js/world.js';
import {stepFly,stepSwim,solidTop} from '../js/motion.js';
import {action,P,SP} from '../js/rules.js';
import {normalize,loadSolo,SOLO} from '../js/save.js';
import {VERSION} from '../js/sim.js';
import {minDistance,zoomLimits} from '../js/camera.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const w=createWorld(SEED);
// ancia do Planalto fora do canal
const anc=w.solids.find(o=>o.kind=='ancient'&&o.x>600);
assert.ok(anc&&w.depth(anc.x,anc.z)<.25,'ancia fora da agua funda');ok('ancia do Planalto fora do rio');
// pedra nao nasce em parede (slope>1.6)
const steep=w.solids.filter(o=>(o.kind.startsWith('rock')||o.kind=='spire')&&!o.cave&&w.slope(o.x,o.z)>1.6);
assert.equal(steep.length,0,'pedras em parede: '+steep.length);ok('sem pedra flutuando em parede');
// salto do plesiossauro sai da agua
{const e={k:8,x:78,z:68,y:w.level(78,68)-.55,vy:4.2,br:100,h:100};let max=e.y;
for(let i=0;i<60;i++){stepSwim(e,w,1/30,{vert:0});max=Math.max(max,e.y)}
assert.ok(max>w.level(78,68),'salto acima da superficie: '+max);ok('plesiossauro salta para fora da agua')}
// pterodactilo em stall pousa (nao flutua raspando)
{const e={k:7,x:0,z:-20,y:w.H(0,-20)+.4,vy:4.6,air:1,h:100};
for(let i=0;i<600&&e.air;i++)stepFly(e,w,1/30,{vert:0,forward:0,stamina:100});
assert.equal(e.air,0,'pousou no stall');ok('pterodactilo pousa sem segurar Descer')}
// combate: costas nao vira instantaneo; vertical curta; secundario metade
{const env={drink:()=>false,bush:[],clear:()=>true,nest:()=>false,ok:()=>true,swimOk:()=>true};
const p=P(5);p.g=100;p.x=0;p.z=0;p.r=0;p.y=0;
const a={k:0,x:0,z:-5,y:0,h:100,m:0};const W={a:[a],p:[p],b:[]};
action(W,p,'atk',env);assert.equal(a.h,100,'de costas nao acerta');assert.equal(p.r,0,'sem giro instantaneo');
const b={k:0,x:1,z:6,y:0,h:200,m:0},c={k:0,x:-1,z:6,y:0,h:200,m:0};
W.a=[b,c];p.cd=0;p.e=100;action(W,p,'atk',env);
assert.ok(b.h<200&&c.h<200&&Math.abs((200-b.h)-2*(200-c.h))<1.5,'secundario metade: '+b.h+'/'+c.h);
const d={k:7,x:0,z:6,y:30,h:100,m:0};W.a=[d];p.cd=0;p.e=100;action(W,p,'atk',env);
assert.equal(d.h,100,'alto demais nao acerta');ok('combate justo: costas, altura e dano secundario')}
// energia nunca negativa
{const env={drink:()=>false,bush:[],clear:()=>true,nest:()=>false,ok:()=>true,swimOk:()=>true};
const p=P(5);p.g=100;p.e=6;const W={a:[],p:[p],b:[]};
action(W,p,'jump',env);assert.ok(p.e>=0);p.e=6;action(W,p,'atk',env);assert.ok(p.e>=0);
ok('folego nunca negativo')}
// save antigo normaliza sem perder progresso
{const old={code:'SOLO',names:['Gabriel'],W:{seed:SEED,p:[{k:8,x:78,z:68,g:64,qn:3,qc:1,mys:{a:1},visited:['x']}],a:[],b:[]}};
const v=normalize(structuredClone(old));
assert.equal(v.W.p[0].k,8);assert.equal(v.W.p[0].g,64);assert.equal(v.W.p[0].qn,3);
assert.ok(v.W.ev&&v.W.fish&&v.W.p[0].e>=0);
const st={[SOLO]:JSON.stringify(old)};assert.equal(loadSolo(st).W.p[0].g,64);
ok('save antigo abre com padroes e progresso intacto')}
// protocolo e camera
assert.equal(VERSION,13);assert.ok(minDistance(20,1)>2.6);assert.equal(zoomLimits(20)[1],2.2);
assert.ok(solidTop({kind:'tall',s:1})>=20);ok('protocolo 13, camera e copa coerentes');
console.log('ETAPA2 OK',n,'verificacoes');
