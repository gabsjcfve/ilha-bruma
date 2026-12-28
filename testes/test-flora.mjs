// Melhorias-2 item 2: vegetação modelada sem tapar o dinossauro (lógica pura).
import assert from 'node:assert/strict';import fs from 'node:fs';
import {VEG,FLOWER_COLORS,GRASS_COLORS,PLANT_SCALE_MAX,vegNearFactor,vegWorldHeight,saturation} from '../js/palette.js';
import {eyeHeight} from '../js/camera.js';
import {createWorld,PLANT_KINDS} from '../js/world.js';
let n=0;const ok=m=>console.log('ok',++n,m);
// modelagem prometida: tufo com muitas lâminas, flor com pétalas, camadas no arbusto/samambaia
assert.ok(VEG.grass.blades>=10,'tufo com 10+ lâminas');
assert.ok(VEG.flower.petals>=5&&VEG.flower.heads>=4,'flor com centro e 5+ pétalas, várias por tufo');
assert.ok(VEG.bush.layers>=4&&VEG.food.layers>=4,'arbustos em camadas');
assert.ok(VEG.fern.fronds>=12,'samambaia em duas camadas');
ok('tufo, flor, arbusto e samambaia modelados em camadas/peças');
// teto de altura mesmo na maior escala da distribuição (1,4)
const TETO={grass:.85,flower:1.05,fern:1,bush:1.3,broad:1.2,shore:.75,food:1.65};
for(const[k,t]of Object.entries(TETO))
 assert.ok(vegWorldHeight(k)<=t,`${k} longe <= ${t} m (${vegWorldHeight(k).toFixed(2)})`);
ok('teto de altura da vegetação baixa respeitado na escala máxima');
// colado no jogador, nada passa da altura do olho do filhote (raptor 4,5 m, growth .42)
const olho=eyeHeight(4.5,.42);
for(const k of['grass','flower','fern','bush','broad','shore'])
 assert.ok(vegWorldHeight(k,PLANT_SCALE_MAX,0)<olho,`${k} perto (${vegWorldHeight(k,PLANT_SCALE_MAX,0).toFixed(2)}) < olho do filhote (${olho.toFixed(2)})`);
ok('perto do jogador a vegetação fica abaixo do olho do filhote');
// encolhimento suave e monotônico entre 1,4 m e 6 m; longe volta ao tamanho normal
for(const k of['grass','flower','fern','bush','reeds','food']){
 assert.equal(vegNearFactor(k,0),VEG[k].shrink);
 assert.equal(vegNearFactor(k,6),1);assert.equal(vegNearFactor(k,50),1);
 let prev=0;for(let d=0;d<=7;d+=.5){const f=vegNearFactor(k,d);assert.ok(f>=prev&&f<=1);prev=f}}
assert.equal(vegNearFactor('lily',0),1,'vitória-régia (na água) não encolhe');
ok('encolhimento perto do jogador é suave, monotônico e some longe');
// cores vivas de flor e variação do capim
for(const c of FLOWER_COLORS.slice(0,4))assert.ok(saturation(c)>.5,'pétala viva');
assert.ok(new Set(GRASS_COLORS).size>=4,'capim com variação de cor');
ok('flores vivas e capim com variação de cor');
// distribuição intacta e determinística: mesmos tipos/escalas nos dois aparelhos, sem colisão nova
const w=createWorld(),w2=createWorld();let total=0;const vistos=new Set();
for(const[cx,cz]of[[0,-1],[2,2],[-4,3],[5,-4],[-2,-6],[7,7]]){
 const a=w.plants(cx,cz,32,2.6);assert.deepEqual(a,w2.plants(cx,cz,32,2.6));
 for(const o of a){total++;vistos.add(o.kind);
  assert.ok(PLANT_KINDS.includes(o.kind),'tipo conhecido: '+o.kind);
  assert.ok(o.s>=.65&&o.s<=PLANT_SCALE_MAX,'escala dentro do teto assumido: '+o.s)}}
assert.ok(total>200&&vistos.has('grass')&&vistos.has('fern'),'amostra com vegetação de verdade ('+total+')');
assert.equal(w.fingerprint(),w2.fingerprint(),'mundo/saves intactos');
ok('distribuição determinística, escala sob o teto e mundo intacto');
// tarefa 3: folha de costas nao pode sair preta (normal forcada p/ cima
// apos o normalMap, casca/osso fora) e UV de lamina/petala com largura
// (u constante degenera o quadro tangente do normalMap)
const scenery=fs.readFileSync(new URL('../js/scenery.js',import.meta.url),'utf8');
const flora=fs.readFileSync(new URL('../js/flora.js',import.meta.url),'utf8');
assert.ok(scenery.includes("normal_fragment_maps")&&scenery.includes("mix(normal,upV"),'shader devolve a normal da folha p/ cima');
assert.ok(flora.includes('5/6-.035')&&flora.includes('5/6+.035'),'lamina com UV em largura');
assert.ok((flora.match(/,SOLID,color/g)||[]).length<=2,"UV solido so no centro da petala/disco");
ok('folha de costas legivel e UV sem degeneracao');
// tarefa 4: polen/vaga-lume com sprite radial (sem quadrado) e flor do
// chao com caule/petalas/centro instanciados (sem icosaedro solto)
const life=fs.readFileSync(new URL('../js/life.js',import.meta.url),'utf8');
assert.ok(life.includes('createRadialGradient')&&life.includes('map:spriteRadial()'),'sprite redondo e suave nos pontos');
assert.ok(!life.includes('IcosahedronGeometry'),'sem pedra flutuando');
assert.ok(life.includes('geoCaule')&&life.includes('geoPetalas')&&life.includes('geoCentro'),'flor com caule, petalas e centro');
ok('particulas redondas e flor com caule');
console.log('flora ok —',n,'verificações');
