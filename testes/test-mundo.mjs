// Melhorias-2 item 3: mundo modelado (lógica pura, sem DOM).
// Da raiz: node testes/test-mundo.mjs
import assert from 'node:assert/strict';
import {SOLID_VARIANTS,variantOf,solidTint,solidShape,WATER,saturation} from '../js/palette.js';
import {createWorld,SEED,SOLID_KINDS,PROP_KINDS,LANDMARKS,TRAILS,CAVES} from '../js/world.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const w=createWorld(),w2=createWorld();
// variantes de silhueta: árvores/pedras com 2–3 formas, Anciã única
for(const k of['tall','tall2','small','rock'])assert.ok(SOLID_VARIANTS[k]>=3,k+' com 3 variantes');
for(const k of['palm','araucaria','swamp','dead','fallen','cycad','rock2','spire','bones','nest'])
 assert.ok(SOLID_VARIANTS[k]>=2,k+' com 2 variantes');
assert.equal(SOLID_VARIANTS.ancient,2); // 2.0: ancia normal + ancia oca
for(const k of[...SOLID_KINDS,...PROP_KINDS])for(let t=0;t<1;t+=.037){
 const v=variantOf(k,t);assert.ok(v>=0&&v<SOLID_VARIANTS[k],k+' variante no intervalo');
 assert.equal(v,variantOf(k,t),'variante determinística')}
ok('variantes de silhueta por tipo, escolhidas pelo tint da seed');
// a distribuição existente usa de fato as variantes (sem mudar posições)
// world overhaul: praia estreita devolveu floresta costeira (+solidos)
assert.ok(w.solids.length>16000&&w.solids.length<20000,"solidos no mapa de 1,84 km: "+w.solids.length);
for(const k of['tall','tall2','small','rock','palm','fallen','swamp','araucaria']){
 const vs=new Set(w.solids.filter(o=>o.kind==k).map(o=>variantOf(k,o.tint)));
 assert.ok(vs.size>=2,k+' aparece em mais de uma forma na ilha')}
ok('árvores e pedras da ilha usam as variantes novas');
// cor por bioma e escala não uniforme dentro de limites sãos
const mata=solidTint('tall','jungle',.3),planicie=solidTint('tall','plain',.3);
assert.ok(planicie[0]>mata[0]&&planicie[2]<mata[2],'planície mais dourada que a mata');
assert.notDeepEqual(solidTint('rock','mountain',.3),solidTint('rock','beach',.3));
for(const k of[...SOLID_KINDS,...PROP_KINDS])for(let t=0;t<1;t+=.11){
 const s=solidShape(k,t);assert.ok(s.w>=.8&&s.w<=1.26&&s.h>=.82&&s.h<=1.34,k+' escala sã');
 if(['fallen','bones','nest'].includes(k))assert.equal(s.lean,0,k+' não inclina')}
ok('cor por bioma e silhueta (largura/altura/inclinação) limitadas');
// ossadas e ninhos: determinísticos, fora de trilha/marco/caverna, em chão seco
assert.deepEqual(w.props,w2.props,'props idênticos nos dois aparelhos');
assert.equal(w.fingerprint(),w2.fingerprint());
assert.notEqual(createWorld(SEED+1).fingerprint(),w.fingerprint());
const bones=w.props.filter(o=>o.kind=='bones'),nests=w.props.filter(o=>o.kind=='nest');
assert.ok(bones.length>=20&&nests.length>=15,'ossadas e ninhos espalhados');
assert.ok(bones.some(o=>o.landmark&&o.s>=2),'ossada gigante é marco');
assert.ok(nests.some(o=>o.landmark),'ninho junto à Clareira do Ninho');
const seg=(px,pz,a,b)=>{const vx=b[0]-a[0],vz=b[1]-a[1],
 t=Math.max(0,Math.min(1,((px-a[0])*vx+(pz-a[1])*vz)/(vx*vx+vz*vz)));
 return Math.hypot(px-a[0]-vx*t,pz-a[1]-vz*t)};
for(const o of w.props.filter(o=>!o.hidden&&!o.landmark)){
 assert.ok(w.depth(o.x,o.z)<.15&&w.slope(o.x,o.z)<.55,'prop em chão seco e plano');
 for(const t of TRAILS)for(let i=1;i<t.length;i++)
  assert.ok(seg(o.x,o.z,t[i-1],t[i])>5,'prop fora da trilha');
 for(const l of LANDMARKS)assert.ok(Math.hypot(o.x-l.x,o.z-l.z)>16,'prop longe do marco');
 for(const c of CAVES)assert.ok(Math.hypot(o.x-c.x,o.z-c.z)>26,'prop longe da caverna')}
ok('ossadas/ninhos determinísticos e fora de rotas e objetivos');
// colisão coerente: ossada, ninho e pilar do arco seguram; spawn livre
for(const o of[bones.find(o=>o.landmark),nests.find(o=>o.landmark),
 w.props.find(o=>o.kind=='lmrock')]){
 const p={x:o.x-o.r-6,z:o.z};for(let i=0;i<200;i++)w.move(p,p.x+.1,p.z,4.5);
 assert.ok(Math.hypot(p.x-o.x,p.z-o.z)>=o.r+w.body(4.5)*.5-1e-6,o.kind+' não é atravessado')}
assert.ok(w.passable(4,-20,7.5),'spawn da Clareira do Ninho livre');
ok('obstáculos novos colidem sem bloquear o spawn');
// água: raso turquesa vivo, fundo mais escuro, pântano turvo, alfa por profundidade
assert.ok(saturation(WATER.shallow)>.6&&saturation(WATER.mid)>.6,'água turquesa viva');
const lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11);
assert.ok(lum(WATER.shallow)>lum(WATER.mid)&&lum(WATER.mid)>lum(WATER.deep),'profundidade escurece');
assert.ok(saturation(WATER.swamp)<saturation(WATER.shallow),'pântano mais turvo');
assert.ok(WATER.alphaShallow<WATER.alphaDeep&&WATER.alphaDeep<=.97,'transparência por profundidade');
ok('paleta da água: turquesa, profundidade e transparência');
console.log('mundo ok —',n,'verificações');
