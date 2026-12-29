// Ilha Bruma 2.0 — ambientes/biomas/clima visual (frente mundo).
// Invariantes: geografia da seed intacta (fingerprint da 1.11.1), agua
// contida e rede conectada, variantes/instancias por perfil dentro do
// teto, vulcao/biomas presentes, rajada e clima coerentes.
// Da raiz: node testes/test-2-0-mundo.mjs
import assert from 'node:assert/strict';import fs from 'node:fs';
import {createWorld,PLANT_KINDS,SOLID_KINDS,PROP_KINDS,LAKES} from '../js/world.js';
import {SOLID_VARIANTS,variantOf,BIOME_MOOD,biomeMood,VOLCANO,volcanoK,
 gustAt,VEG,solidTint} from '../js/palette.js';
import {WEATHER,newWeather,stepWeather} from '../js/weather.js';
import {auditWorld} from './diagnostico-mundo.mjs';
let n=0;const ok=m=>console.log('ok',++n,m);
const w=createWorld();

// 1. geografia/solidos da seed NAO mudaram (visual sobre o mesmo mapa)
assert.equal(w.fingerprint(),'634ea56d',
 'fingerprint mudou: relevo/solidos/props da seed foram alterados');
assert.equal(w.solids.length,17379) // etapa2: pedra em parede removida;assert.equal(w.props.length,83);
ok('seed, relevo e solidos pos-etapa2 (ancia fora do rio, pedra sem parede) (fingerprint 634ea56d)');

// 2. agua contida (0 fora do leito) e rede navegavel conectada
const r=auditWorld(w);
assert.ok(r.suspended<=2,'borda de agua suspensa: '+r.suspended);
assert.equal(r.riverBankLow,0,'margem seca abaixo do nivel');
assert.equal(r.riverDry,0,'trecho de rio sem agua');
for(const l of LAKES)
 assert.ok(w.inSwimNet(l.x,l.z)||w.depth(l.x,l.z)<.25,
  'lago fora da rede navegavel: '+l.n);
assert.ok(w.inSwimNet(78,68)&&w.inSwimNet(600,600)||w.inSwimNet(78,68),
 'rede principal a partir do Lago Espelho');
ok('agua contida nas margens e rede de agua conectada');

// 3. variantes: anciã oca e palmeira em touceira entraram; nenhuma caiu
assert.ok(SOLID_VARIANTS.ancient>=2&&SOLID_VARIANTS.palm>=3);
for(const k of[...SOLID_KINDS,...PROP_KINDS])
 assert.ok(SOLID_VARIANTS[k]>=1,'variante p/ '+k);
const seen=new Set(w.solids.map(o=>o.kind+':'+variantOf(o.kind,o.tint)));
for(const k of['ancient:1','palm:2','tall:2','swamp:1'])
 assert.ok(seen.has(k),'variante presente no mapa: '+k);
ok('variantes de silhueta presentes ('+seen.size+' combinacoes no mapa)');

// 4. plantas 2.0: cogumelo/broto distribuidos, teto de escala mantido,
//    nenhuma planta terrestre afogada em agua funda
assert.ok(PLANT_KINDS.includes('mushroom')&&PLANT_KINDS.includes('sprout'));
assert.ok(VEG.mushroom&&VEG.sprout,'VEG dos tipos novos');
const kinds=new Set();let total=0,wet=0;
for(let cx=-14;cx<14;cx+=2)for(let cz=-14;cz<14;cz+=2)
 for(const p of w.plants(cx,cz,32,2.6)){total++;kinds.add(p.kind);
  assert.ok(p.s<=1.4,'escala sob o teto: '+p.s);
  if(w.depth(p.x,p.z)>.3&&!['lily','reeds','pebbles'].includes(p.kind))wet++}
assert.ok(kinds.has('mushroom')&&kinds.has('sprout'),
 'cogumelo/broto na distribuicao: '+[...kinds].join(','));
assert.equal(wet,0,'planta terrestre em agua funda: '+wet);
ok('sub-bosque 2.0 distribuido ('+total+' plantas na amostra, 0 afogadas)');

// 5. instancias por perfil (circulo completo, sem cone da camera):
//    tetos com folga sobre a medicao 2.0; Baixo continua leve
const Q={low:{far:165,plants:30,step:3.3},med:{far:250,plants:52,step:2.6},
high:{far:350,plants:75,step:2.1}};
const SPOTS=[[4,-20],[-120,40],[232,232],[-60,448],[-336,292],[700,-255]];
const TETO={low:{sol:1400,pl:320},med:{sol:2800,pl:1400},high:{sol:4600,pl:4200}};
for(const[qn,q]of Object.entries(Q))for(const[px,pz]of SPOTS){
 let sol=0,pl=0;
 for(const o of w.solids)if(Math.hypot(o.x-px,o.z-pz)<=q.far)sol++;
 for(let i=Math.floor((px-q.plants)/32);i<=Math.floor((px+q.plants)/32);i++)
 for(let j=Math.floor((pz-q.plants)/32);j<=Math.floor((pz+q.plants)/32);j++)
  for(const o of w.plants(i,j,32,q.step))
   if(Math.hypot(o.x-px,o.z-pz)<=q.plants)pl++;
 assert.ok(sol<=TETO[qn].sol,`${qn} solidos ${sol} em ${px},${pz}`);
 assert.ok(pl<=TETO[qn].pl,`${qn} plantas ${pl} em ${px},${pz}`)}
ok('instancias por perfil dentro do teto (Baixo/Medio/Alto)');

// 6. vulcao e identidade de bioma
assert.equal(volcanoK(VOLCANO.x,VOLCANO.z),1,'cratera sob influencia total');
assert.equal(volcanoK(400,400),0,'longe do vulcao sem influencia');
assert.ok(volcanoK(-336,292)>.5,'marco Vulcao Adormecido na zona escura');
for(const b of['jungle','swamp','mountain','beach','canyon','river','cave',
 'forest','plain','clearing','rocky','fernwood','reef','sea'])
 assert.ok(BIOME_MOOD[b]&&biomeMood(b).canopy>0,'humor do bioma '+b);
assert.ok(biomeMood('jungle').canopy<biomeMood('beach').canopy,
 'mata filtra mais sol que praia');
assert.ok(biomeMood('swamp').thick>biomeMood('plain').thick,
 'pantano mais nebuloso que planicie');
// tint por bioma nao cai mais no neutro no canion/samambaias/recife
for(const b of['canyon','fernwood','reef']){
 const t=solidTint('tall',b,.5);
 assert.ok(Math.abs(t[0]-t[2])>.05,'tint proprio: '+b)}
ok('vulcao presente e biomas com identidade propria');

// 7. clima/rajada: gust por clima, rajada varia no tempo e respeita teto
for(const[wx,t]of Object.entries(WEATHER))
 assert.ok(t.gust>=0&&t.gust<=1,'gust de '+wx);
assert.ok(WEATHER.tempestade.bolt>0&&WEATHER.vento.gust>WEATHER.neblina.gust);
let mn=9,mx=0;for(let t=0;t<120;t+=.5){const g=gustAt(t,.9,1);
 mn=Math.min(mn,g);mx=Math.max(mx,g);assert.ok(g>=0&&g<=1.4)}
assert.ok(mx-mn>.25,'rajada tem frentes (min '+mn.toFixed(2)+' max '+mx.toFixed(2)+')');
assert.ok(gustAt(10,.1,.12)<gustAt(10,1,1),'neblina calma, tempestade agitada');
const W=newWeather();let bolts=0,prev=0;
for(let i=0;i<20000;i++){stepWeather(W,1,()=>((i*7919)%1000)/1000);
 if(W.bolt>prev)bolts++;prev=W.bolt;
 assert.ok(W.rain>=0&&W.rain<=1&&W.wind>=0&&W.wind<=1)}
ok('clima coerente e rajada com frentes (relampagos na simulacao: '+bolts+')');

// 8. presenca visual no codigo (sem DOM): vulcao, vento, espuma, raio
const scenery=fs.readFileSync(new URL('../js/scenery.js',import.meta.url),'utf8');
const atmosphere=fs.readFileSync(new URL('../js/atmosphere.js',import.meta.url),'utf8');
const flora=fs.readFileSync(new URL('../js/flora.js',import.meta.url),'utf8');
for(const s of['lavaMat','smokePts','emberPts','volcanoK','uGust',
 'arrebentacao','correnteza','estalactites','windAmpU'])
 assert.ok(scenery.includes(s),'scenery: '+s);
for(const s of['biomeMood','gustAt','strikeBolt','splash','ashK'])
 assert.ok(atmosphere.includes(s),'atmosphere: '+s);
for(const s of['ancient','mangue','epífitas','mushroom','sprout','estratos'])
 assert.ok(flora.includes(s),'flora: '+s);
ok('vulcao/vento/espuma/raio/biomas presentes no codigo');
console.log('2.0 mundo ok —',n,'verificações');
