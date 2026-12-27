// Fase 2 (visual): paleta viva, céu por horário e cor por espécie (lógica pura).
import assert from 'node:assert/strict';
import {TERRAIN,FOLIAGE,SPECIES_STYLE,skyAt,saturation,mixHex} from '../js/palette.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11);
// terreno e vegetação saturados o bastante para ler no celular (não marrom-oliva apagado)
for(const k of['clearing','plain','forest','jungle','river','beach'])
 assert.ok(saturation(TERRAIN[k])>.35,k+' saturado');ok('biomas principais com cor viva');
assert.ok(saturation(FOLIAGE.leaf)>.4&&saturation(FOLIAGE.leaf3)>.45);ok('folhagem viva');
// céu: meio-dia azul claro, noite legível (não preta), amanhecer != pôr do sol
const noon=skyAt(.5),night=skyAt(0),dawn=skyAt(.25),dusk=skyAt(.75);
assert.ok(lum(noon.hor)>170&&(noon.zen&255)>(noon.zen>>16&255));ok('meio-dia azul e claro');
assert.ok(lum(night.zen)>18&&lum(night.hor)>35);ok('noite legível, sem preto total');
assert.notEqual(dawn.hor,dusk.hor);assert.ok((dusk.hor>>16&255)>200);ok('amanhecer rosado difere do pôr do sol laranja');
assert.ok(lum(skyAt(.3).hor)>lum(dawn.hor));ok('transição amanhecer→dia clareia');
// espécies: 6 estilos distintos, corpo/destaque saturados, rim próprio
assert.equal(SPECIES_STYLE.length,6);
assert.equal(new Set(SPECIES_STYLE.map(s=>s.emissive)).size,6);
assert.equal(new Set(SPECIES_STYLE.map(s=>s.body)).size,6);
for(const s of SPECIES_STYLE){assert.ok(saturation(s.body)>.45,'corpo saturado');
 assert.ok(saturation(s.accent)>.45,'destaque saturado');assert.ok(s.rimStrength>0)}
ok('6 espécies com cor/destaque/rim próprios');
assert.equal(mixHex(0x000000,0xffffff,.5),0x808080);ok('mixHex interpola');
console.log('visual ok —',n,'verificações');
