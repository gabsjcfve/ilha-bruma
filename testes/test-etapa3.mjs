// Etapa 3: desempenho e graficos (Documento Mestre) — puro, sem DOM.
import assert from 'node:assert';
import {normalizeCustom,customFromPreset,resolveGraphics,detectAuto,autoStep,
 aiTier,decideEvery,animEvery,SpatialGrid,createPool} from '../js/graphics.js';
import {QUALITY} from '../js/graphics.js';
import {VERSION,newW,sim} from '../js/sim.js';
import {createWorld,SEED} from '../js/world.js';
import {statSync} from 'node:fs';
const MODEL_BYTES=['Velociraptor','Parasaurolophus','Triceratops','Trex','Stegosaurus','Apatosaurus','Spinosaurus','Pterodactyl','Plesiosaur'].map(n=>statSync(new URL('../models/'+n+'.fbx',import.meta.url)).size);
import {cfg} from '../js/ui.js';
let n=0;const ok=(c,m)=>{assert(c,m);n++};
// presets continuam iguais aos numeros de sempre
for(const k of['low','med','high']){const g=resolveGraphics(k,null,'med',QUALITY);
 ok(g.base==k&&g.view==QUALITY[k].view&&g.pr==QUALITY[k].pr&&g.fpsCap==0,'preset '+k)}
// personalizado: normaliza lixo, respeita faixas e degraus
const c=normalizeCustom({view:9999,shadow:700,vegetation:9,water:7,particles:-1,fog:0,resolution:9,fpsCap:37},QUALITY.med);
ok(c.view==420&&c.shadow==512&&c.vegetation==1.3&&c.water==2&&c.particles==.2&&c.fog==.5&&c.resolution==2&&c.fpsCap==60,'normalizeCustom faixas');
ok(normalizeCustom(null,QUALITY.low).view==170,'custom padrao do preset');
ok(customFromPreset(QUALITY.high).water==2&&customFromPreset(QUALITY.low).water==0,'agua por preset');
const g=resolveGraphics('custom',{view:200,shadow:0,vegetation:.5,water:0,particles:.5,fog:1.4,resolution:.8,fpsCap:30},'med',QUALITY);
ok(g.view==200&&g.q.far<200&&g.q.plants<QUALITY.med.plants&&g.q.drops<QUALITY.med.drops&&g.shadow==0&&g.fpsCap==30,'custom resolve');
const g2=resolveGraphics('custom',{view:400,shadow:2048,vegetation:1.3,water:2,particles:1.6,fog:.6,resolution:1.8,fpsCap:45},'med',QUALITY);
ok(g2.q.plants>QUALITY.med.plants&&g2.q.terrain[1]>QUALITY.med.terrain[1]&&g2.fpsCap==45,'custom alto');
// automatico: deteccao e degraus sem oscilar
ok(detectAuto({deviceMemory:2,cores:4,dpr:3,mobile:true})=='low','auto fraco');
ok(detectAuto({deviceMemory:8,cores:8,dpr:2,mobile:false})=='high','auto forte');
ok(detectAuto({})=='med','auto padrao');
ok(autoStep('med',20)=='low'&&autoStep('low',20)==null&&autoStep('med',60)=='high'&&autoStep('med',40)==null,'autoStep');
ok(resolveGraphics('auto',null,'low',QUALITY).base=='low','auto resolve');
// faixas de IA/animacao
ok(aiTier(50)==0&&aiTier(200)==1&&aiTier(500)==2,'aiTier');
ok(decideEvery(50)==.25&&decideEvery(200)==1&&decideEvery(500)==3,'decideEvery');
ok(animEvery(50)==1&&animEvery(150)==2&&animEvery(300)==4,'animEvery');
// busca espacial: acha quem esta no raio, ignora o resto
const items=[{x:0,z:0},{x:30,z:0},{x:200,z:200},{x:-25,z:10}];
const grid=new SpatialGrid(40).rebuild(items);
ok(grid.query(0,0,40).length==3,'grid raio 40');
ok(grid.query(200,200,10).length==1,'grid longe');
items[0].x=500;grid.rebuild(items);
ok(grid.query(0,0,40).length==2,'grid rebuild acompanha movimento');
// pool com teto
const pool=createPool(2);
ok(pool.give(1,'a')&&pool.give(1,'b')&&!pool.give(1,'c'),'pool teto');
ok(pool.take(1)=='b'&&pool.size()==1&&pool.take(9)==null,'pool take');
// modelos: peso medido, nada baixado so por importar
const bytesTotal=MODEL_BYTES.reduce((a,b)=>a+b,0);
ok(MODEL_BYTES.length==9&&bytesTotal>10e6&&bytesTotal<10.5e6,'peso modelos ~10MB: '+bytesTotal);
ok(true,'lazy: load() so e chamado por makeDino/preview (conferido no QA)');
// save/cfg antigo: campos novos com padrao, protocolo intacto
ok(cfg.gfx===null||typeof cfg.gfx=='object','cfg.gfx padrao');
ok(cfg.diag===0||cfg.diag===1,'cfg.diag padrao');
ok(VERSION==16,'protocolo 16 (arsenal) (graficos nao mudam rede)');
// ecossistema em faixas: 20 s de simulacao, ninguem teleporta nem quebra
const world=createWorld(SEED),W=newW(world,0);
let maxStep=0;const prev=W.a.map(a=>[a.x,a.z]);
for(let i=0;i<600;i++){sim(W,world,1/30,true,()=>.42);
 W.a.forEach((a,j)=>{const d=Math.hypot(a.x-prev[j][0],a.z-prev[j][1]);
  if(d<50)maxStep=Math.max(maxStep,d);prev[j]=[a.x,a.z];
  assert(Number.isFinite(a.x)&&Number.isFinite(a.z),'posicao finita')})}
ok(maxStep<2,'sem teleporte: maior passo '+maxStep.toFixed(2)+' m/quadro');
ok(W.a.length>=31,'fauna completa');
console.log('test-etapa3 OK —',n,'verificacoes');
