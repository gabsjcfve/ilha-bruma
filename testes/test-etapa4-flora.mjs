// Ilha Bruma etapa 4 (frente A: flora + distribuição de vegetação).
// Invariantes: geografia/sólidos/colisão intactos (fingerprint), plantas
// determinísticas agrupadas por bioma+altitude/margem/trilha, tetos de
// instância por perfil e de triângulos por geometria, planta baixa sem
// tapar o dino (shrink/teto de altura). Da raiz: node testes/test-etapa4-flora.mjs
import assert from 'node:assert/strict';import fs from 'node:fs';
import {createWorld,PLANT_KINDS,SOLID_KINDS,PROP_KINDS} from '../js/world.js';
import {VEG,SOLID_VARIANTS} from '../js/palette.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const w=createWorld(),w2=createWorld();

// 1. nada de geografia/sólido/props mudou: só a distribuição decorativa
assert.equal(w.fingerprint(),'634ea56d','fingerprint mudou');
assert.equal(w.solids.length,17379);assert.equal(w.props.length,83);
ok('seed, relevo, sólidos e colisão intactos (fingerprint 634ea56d)');

// amostra determinística (mesma grade do test-2-0-mundo)
const amostra=[];
for(let cx=-14;cx<14;cx+=2)for(let cz=-14;cz<14;cz+=2)
 for(const p of w.plants(cx,cz,32,2.6))amostra.push(p);
assert.deepEqual(w.plants(2,2,32,2.6),w2.plants(2,2,32,2.6),'plants determinístico');
for(const p of amostra){
 assert.ok(PLANT_KINDS.includes(p.kind),'kind conhecido: '+p.kind);
 assert.ok(p.s>=.65&&p.s<=1.4,'escala no piso/teto: '+p.s);
 if(w.depth(p.x,p.z)>.3)assert.ok(['lily','reeds','pebbles'].includes(p.kind),
  'planta terrestre em água funda: '+p.kind)}
ok('distribuição determinística, escala 0,65–1,4, 0 afogadas ('+amostra.length+' na amostra)');

// 2. agrupamento de verdade: variância/média por célula de 16 m bem acima
// do sorteio uniforme (~1) p/ samambaia, flor de prado e taboa
function cluster(kind,biomes){const cells=new Map();
 for(const p of amostra){if(!biomes.includes(w.biome(p.x,p.z)))continue;
  const k=Math.floor(p.x/16)+','+Math.floor(p.z/16);
  if(!cells.has(k))cells.set(k,0);if(p.kind==kind)cells.set(k,cells.get(k)+1)}
 const v=[...cells.values()],m=v.reduce((a,b)=>a+b,0)/v.length;
 return v.reduce((a,b)=>a+(b-m)*(b-m),0)/v.length/m}
assert.ok(cluster('fern',['jungle','forest'])>1.8,'samambaia agrupada em bosque');
assert.ok(cluster('flower',['plain','clearing','forest'])>2.5,'flor em manchas de prado');
assert.ok(cluster('reeds',['swamp','river'])>2.5,'taboa em tufos de margem');
ok('agrupamento/clareiras: var/média samambaia/flor/taboa acima do uniforme');

// 3. identidade por bioma (fração dentro do bioma; blocos dirigidos p/
// os biomas de borda que a grade central não alcança)
const amostraB=[...amostra];
for(const[cx,cz]of[[20,17],[21,16],[22,-8],[21,-9],[-5,24],[2,-25],[-17,3],[14,5]])
 amostraB.push(...w.plants(cx,cz,32,2.6));
const frac=(biome,kinds)=>{let t=0,c=0;
 for(const p of amostraB)if(w.biome(p.x,p.z)==biome){t++;if(kinds.includes(p.kind))c++}
 assert.ok(t>80,'amostra do bioma '+biome+': '+t);
 return c/t};
assert.ok(frac('swamp',['reeds'])>frac('jungle',['reeds'])+.2,'pântano é taboa');
assert.ok(frac('fernwood',['fern'])>frac('forest',['fern'])+.15,'samambaias gigantes dominam');
assert.ok(frac('canyon',['pebbles','shore'])>frac('canyon',['grass','flower','bush'])*2,
 'cânion seco: pedra/tufo, verde só na água');
assert.ok(frac('plain',['grass','flower'])>.75,'planície é capim+prado');
assert.ok(frac('beach',['shore'])>frac('forest',['shore'])+.1,'praia é tufo de areia');
ok('composição por bioma distinta (pântano/samambaia/cânion/planície/praia)');

// 4. altitude na serra: topo pedra/tufo seco, embaixo flor/arbusto
const faixa=(min,max)=>{const t={};let tot=0;
 for(const p of amostra){const b=w.biome(p.x,p.z);if(b!='mountain'&&b!='rocky')continue;
  const h=w.H(p.x,p.z);if(h>=min&&h<max){t[p.kind]=(t[p.kind]||0)+1;tot++}}
 return{t,tot}};
const alto=faixa(38,999),baixo=faixa(0,24);
assert.ok(alto.tot>200&&baixo.tot>200,'amostra de serra nos dois andares');
assert.ok(((alto.t.pebbles||0)+(alto.t.shore||0))/alto.tot>.6,'topo: pedra+tufo seco');
assert.ok(((alto.t.flower||0)+(alto.t.bush||0))/alto.tot<.12,'topo quase sem flor/arbusto');
assert.ok((baixo.t.flower||0)/baixo.tot>(alto.t.flower||0)/alto.tot*2,'flor fica embaixo');
ok('vegetação por altitude: topo seco, flor/arbusto no andar de baixo');

// 5. borda de trilha: só planta baixa encostada no caminho
const idx=(x,z)=>{const N=921,i=Math.min(N-1,Math.max(0,Math.floor((x+920)/2+.5))),
 j=Math.min(N-1,Math.max(0,Math.floor((z+920)/2+.5)));return j*N+i};
const nearT=(x,z)=>w.TRAIL[idx(x,z)]||w.TRAIL[idx(x+3,z)]||w.TRAIL[idx(x-3,z)]||
 w.TRAIL[idx(x,z+3)]||w.TRAIL[idx(x,z-3)];
let borda=0;
for(const p of amostra)if(nearT(p.x,p.z)){borda++;
 assert.ok(['grass','shore','litter','pebbles','reeds','lily'].includes(p.kind),
  'planta alta na borda da trilha: '+p.kind)}
assert.ok(borda>50,'amostra com borda de trilha: '+borda);
ok('corredor de trilha legível ('+borda+' plantas baixas na borda)');

// 6. margem: taboa/vitória-régia só na água ou coladas nela
for(const p of amostra)if(p.kind=='lily')
 assert.ok(w.depth(p.x,p.z)>.01&&w.depth(p.x,p.z)<2.6,'vitória-régia na água: '+w.depth(p.x,p.z));
ok('vitória-régia só em água rasa; taboa em tufos de margem (item 2)');

// 7. tetos de instância: Médio (r52/step2,6) e Alto (r75/step2,1), com o
// teto por pool do scenery (samambaia/capim 2600, demais 1300)
const SPOTS=[[4,-20],[-120,40],[232,232],[-60,448],[-336,292],[700,-255],[640,540],[430,150]];
for(const[px,pz]of SPOTS)for(const[r,step,teto]of[[52,2.6,1400],[75,2.1,4200]]){
 let pl=0;const kinds={};
 for(let i=Math.floor((px-r)/32);i<=Math.floor((px+r)/32);i++)
  for(let j=Math.floor((pz-r)/32);j<=Math.floor((pz+r)/32);j++)
   for(const o of w.plants(i,j,32,step))if(Math.hypot(o.x-px,o.z-pz)<=r){
    pl++;kinds[o.kind]=(kinds[o.kind]||0)+1}
 assert.ok(pl<=teto,`plantas ${pl} > ${teto} em ${px},${pz} r${r}`);
 for(const[k,v]of Object.entries(kinds))
  assert.ok(v<=(k=='fern'||k=='grass'?2600:1300),`pool ${k} ${v} em ${px},${pz}`)}
ok('instâncias Médio/Alto e pools por tipo dentro do teto');

// 8. world.js determinístico: sem sin/cos/pow/hypot/random no código
const world=fs.readFileSync(new URL('../js/world.js',import.meta.url),'utf8');
const semComentario=world.split('\n').filter(l=>!l.trim().startsWith('//')).join('\n');
for(const s of['Math.sin','Math.cos','Math.pow','Math.hypot','Math.random'])
 assert.ok(!semComentario.includes(s),'world.js sem '+s);
ok('world.js só com + - * / sqrt floor imul (e noise/hash próprios)');

// 9. flora: assinaturas da etapa 4 presentes, sem borboleta
const flora=fs.readFileSync(new URL('../js/flora.js',import.meta.url),'utf8');
for(const s of['deadSpike','rootArches','shelves','drySkirt','pneumatóforos',
 'palmeira-real','anciã oca','fungos-prateleira','pica-pau','prato de raízes'])
 assert.ok(flora.includes(s),'flora: '+s);
assert.ok(!/borboleta|butterfly/i.test(flora),'sem borboletas');
ok('árvores antigas/caídas/pântano/tropicais com assinatura própria');

// 10. orçamento de triângulos por geometria (three local, se houver;
// senão pula — as capturas usam o mesmo THREE160//tmp/three160)
import {register} from 'node:module';import path from 'node:path';
const TH=process.env.THREE160||'/tmp/three160';
if(fs.existsSync(path.join(TH,'build/three.module.js'))){
 register('data:text/javascript,export async function resolve(s,c,n){'+
  'if(s==="three")return{url:"file://'+TH+'/build/three.module.js",shortCircuit:true};return n(s,c)}');
 const {solidGeometry,plantGeometry}=await import('../js/flora.js');
 const tri=g=>g.index.count/3;
 // tetos = medido na etapa 4 (antes→depois no relatório da frente);
 // folga de 2 tri p/ ajuste fino, sem deixar o custo subir escondido
 const TETO={tall:[356,42,294,42,324,58],tall2:[346,42,356,34,284,58],
  ancient:[648,54,535,54],small:[166,34,100,42,252,34],
  palm:[154,60,162,46,308,98],araucaria:[204,50,124,34],
  swamp:[384,50,286,74],dead:[138,58,106,46],fallen:[199,54,212,64],
  cycad:[138,46,168,46],rock:[102,22,122,22,130,42],rock2:[82,22,102,42],
  spire:[162,22,122,42],bones:[498,214,384,166],nest:[315,127,379,143]};
 for(const k of[...SOLID_KINDS,...PROP_KINDS]){
  const nv=SOLID_VARIANTS[k]||1;
  for(let v=0;v<nv;v++)for(const far of[false,true]){
   const t=tri(solidGeometry(k,far,v)),teto=TETO[k][v*2+(far?1:0)];
   assert.ok(t<=teto,`${k} v${v} ${far?'far':'near'} ${t} tri > teto ${teto}`)}}
 const PTETO={fern:90,grass:68,bush:124,broad:44,reeds:90,lily:68,roots:66,
  litter:30,twigs:56,pebbles:62,shore:38,flower:158,mushroom:86,sprout:62,food:154};
 for(const k of[...PLANT_KINDS,'food']){
  const g=plantGeometry(k);g.computeBoundingBox();
  assert.ok(tri(g)<=PTETO[k],`planta ${k} ${tri(g)} tri > teto ${PTETO[k]}`);
  assert.ok(Math.abs(g.attributes.shrink.array[0]-VEG[k].shrink)<.01,
   `shrink de ${k} preservado`);
  assert.ok(g.boundingBox.max.y<=VEG[k].maxH*1.12,
   `altura de ${k} ${g.boundingBox.max.y.toFixed(2)} > teto ${VEG[k].maxH}`)}
 ok('triângulos near/far e de planta dentro do orçamento; shrink/altura ok');
}else console.log('aviso: three local ausente, orçamento de triângulos pulado');
console.log('etapa4 flora ok —',n,'verificações');
