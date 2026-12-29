// Etapa 4 frente C: atmosfera por bioma (mood/tint/bruma de lago/
// poca/relampago/vento) + audio ambiente distinto. Logica pura.
import assert from 'node:assert/strict';
import {BIOME_MOOD,biomeMood,moodAt,skyAt,skyEnv,lakeMistAt,wetVisual,
 lightningAt,gustAt} from '../js/palette.js';
import {ambientMix} from '../js/audio.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11);
const warm=h=>(h>>16&255)-(h&255);

// 1. todo bioma tem assinatura completa e contida
const BIOMES=['sea','beach','swamp','river','mountain','rocky','plain',
 'jungle','forest','clearing','cave','canyon','fernwood','reef'];
for(const b of BIOMES){const m=BIOME_MOOD[b];assert.ok(m,b);
 for(const f of['fog','thick','canopy','ground','tint','tintK','mist','wet','windK'])
  assert.ok(m[f]!==undefined,b+'.'+f);
 assert.ok(m.tintK>=0&&m.tintK<=.3&&m.mist>=0&&m.mist<=1&&
  m.wet>=.3&&m.wet<=1.2&&m.windK>=.1&&m.windK<=1.4,b+' contido')}
ok('14 biomas com tint/mist/wet/windK contidos');
// identidade: pantano espesso/encharcado, mata abafada, serra exposta/fria,
// canion quente/seco, praia clara, lago com bruma
assert.ok(biomeMood('swamp').thick>biomeMood('canyon').thick&&
 biomeMood('swamp').wet>biomeMood('canyon').wet,'pantano espesso e encharcado');
assert.ok(biomeMood('jungle').windK<biomeMood('mountain').windK&&
 biomeMood('forest').windK<biomeMood('beach').windK,'mata abafa, serra/praia expoem');
assert.ok(warm(biomeMood('canyon').tint)>warm(biomeMood('mountain').tint)+40,
 'canion quente, serra fria');
assert.ok(lum(biomeMood('beach').fog)>lum(biomeMood('jungle').fog)+60,'praia clara, mata funda');
assert.ok(biomeMood('river').mist>=.9&&biomeMood('canyon').mist<=.2,'bruma pega no lago, nao no canion');
assert.equal(new Set(BIOMES.map(b=>BIOME_MOOD[b].fog)).size,BIOMES.length,'nevoa propria por bioma');
ok('identidade visual distinta por bioma');
// vulcao e overlay: mistura sem apagar o bioma, seco e avermelhado
const v0=moodAt('forest',0),v1=moodAt('forest',1),vh=moodAt('forest',.5);
assert.equal(v0,biomeMood('forest'),'sem vulcao = mood do bioma');
assert.ok(v1.wet<v0.wet&&warm(v1.tint)>warm(v0.tint)&&vh.thick>v0.thick&&vh.thick<v1.thick,
 'overlay vulcanico gradual, seco e quente');
ok('vulcao como overlay gradual sobre o bioma');

// 2. amanhecer/entardecer graduais, extremos e legibilidade intactos
assert.equal(skyAt(0).hor,0x3a5284);assert.equal(skyAt(.5).zen,0x2f7fd0);
assert.ok(lum(skyAt(0).hor)>35&&lum(skyEnv(0,.15,0).hor)>55,'noite legivel (1.6.0)');
let prev=-1,mono=true;for(let t=.19;t<=.33;t+=.005){const l=lum(skyAt(t).hor);
 if(l<prev-1)mono=false;prev=l}
assert.ok(mono,'amanhecer clareia sem voltar atras');
prev=1e9;mono=true;for(let t=.63;t<=.82;t+=.005){const l=lum(skyAt(t).hor);
 if(l>prev+1)mono=false;prev=l}
assert.ok(mono,'entardecer escurece sem voltar atras');
// smoothstep: perto da chave anda devagar (sem quina de cor)
const stepA=Math.abs(lum(skyAt(.255).hor)-lum(skyAt(.26).hor)),
 stepB=Math.abs(lum(skyAt(.29).hor)-lum(skyAt(.295).hor));
assert.ok(stepA<stepB,'transicao suave nas chaves do amanhecer');
ok('ceu gradual com smoothstep, noite/entardecer legiveis');

// 3. bruma de lago ao amanhecer
assert.ok(lakeMistAt(.29)>.95,'pico logo apos o nascer do sol');
assert.ok(lakeMistAt(.25)>.3&&lakeMistAt(.25)<lakeMistAt(.29),'sobe no pre-amanhecer');
assert.equal(lakeMistAt(.5),0);assert.equal(lakeMistAt(0),0);assert.equal(lakeMistAt(.75),0);
assert.ok(lakeMistAt(.36)>0&&lakeMistAt(.36)<lakeMistAt(.29),'dissipa de manha');
ok('bruma sobre lagos so ao amanhecer');

// 4. chuva com pocas: curva visual por bioma
assert.equal(wetVisual(0,0,1.18),0,'seco sem chuva = sem poca');
assert.ok(wetVisual(.25,0,1)>.25,'poca aparece cedo (curva)');
assert.ok(wetVisual(.6,.8,biomeMood('swamp').wet)>
 wetVisual(.6,.8,biomeMood('canyon').wet),'pantano encharca, canion escoa');
assert.ok(wetVisual(1,1,1.18)<=1&&wetVisual(2,2,2)<=1,'teto 1 sem estourar brilho');
assert.ok(wetVisual(.1,.9,1)>wetVisual(.1,0,1),'chuva caindo ja molha');
ok('molhado visual contido e por bioma');

// 5. relampago com repique e vento com frentes
assert.ok(lightningAt(.015)>.9,'clarao principal');
assert.ok(lightningAt(.07)<lightningAt(.13)&&lightningAt(.13)>.4,'vale e repique');
assert.equal(lightningAt(.6),0);assert.equal(lightningAt(-1),0);
assert.ok(Math.max(...Array.from({length:60},(_,i)=>lightningAt(i*.01)))<=1,'flash contido');
let mn=9,mx=0;for(let t=0;t<120;t+=.5){const g=gustAt(t,.9,1);
 mn=Math.min(mn,g);mx=Math.max(mx,g)}
assert.ok(mx>mn+.2&&mx<=1.4,'rajada respira com teto');
ok('relampago em duas descargas, rajada com frentes');

// 6. audio ambiente distinto por bioma, picos contidos
const mix=(biome,extra={})=>ambientMix({biome,day:1,wind:.35,...extra});
assert.ok(mix('beach').gaivotas>0&&mix('jungle').gaivotas==0,'gaivotas so na costa');
assert.ok(mix('reef').mar>0&&mix('reef').mar<mix('beach').mar,'mar no recife, menor que na praia');
assert.ok(mix('swamp',{day:.1}).borbulha>0&&mix('swamp',{day:.1}).sapos>.8,'pantano borbulha e coaxa');
assert.ok(mix('river').borbulha>0&&mix('canyon').borbulha==0,'borbulha no lago, nao no canion');
assert.ok(mix('canyon').eco>mix('mountain').eco&&mix('forest').eco==0,'eco no canion/serra');
assert.ok(mix('mountain').vento>mix('jungle').vento*1.8,'vento da serra >> mata abafada');
assert.ok(mix('jungle',{rain:.8}).folhas>mix('jungle').folhas,'chuva nas copas soma');
assert.ok(mix('mountain').passaros>0&&mix('mountain').passaros<mix('jungle').passaros,
 'passaro esparso na serra');
assert.ok(ambientMix({biome:'plain',day:.25}).insetos>0,'insetos no campo ao entardecer');
assert.ok(ambientMix({biome:'cave',cave:1,rain:1}).chuva==0&&
 ambientMix({biome:'beach',cave:1}).gaivotas==0,'caverna isola o exterior');
const vulc=mix('forest',{volcano:1});
assert.ok(vulc.vulcao>0&&vulc.vulcao<=.8&&vulc.passaros==0&&vulc.gaivotas==0,
 'vulcao contido e sem fauna por cima');
for(const b of[...BIOMES,'volcano'])for(const day of[0,.3,1])
 for(const v of Object.values(ambientMix({biome:b,day,rain:.6,wind:.8,
  cave:b=='cave'?1:0,waterNear:.5,falls:.5,volcano:b=='volcano'?1:0})))
  assert.ok(v>=0&&v<=1.01,b+' camada fora de 0..1: '+v);
ok('audio por bioma distinto, camadas em 0..1');
console.log('etapa4-atmosfera ok —',n,'verificações');
