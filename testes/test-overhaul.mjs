// World overhaul: margens contem a agua, leito nao seca, borda de lago
// nao fica suspensa, praia nao invade o interior, seed reproduz o mapa.
// Da raiz: node testes/test-overhaul.mjs
import assert from 'node:assert/strict';
import {createWorld,SEED} from '../js/world.js';
import {auditWorld} from './diagnostico-mundo.mjs';
let n=0;const ok=m=>console.log('ok',++n,m);
for(const seed of[SEED,777]){
 const r=auditWorld(createWorld(seed));
 assert.ok(r.suspended<=2,`seed ${seed}: borda de agua suspensa ${r.suspended}`);
 assert.equal(r.riverBankLow,0,`seed ${seed}: margem seca abaixo do nivel`);
 assert.equal(r.riverDry,0,`seed ${seed}: trecho de rio sem agua`);
 assert.ok(r.lakeRimLow<=2,`seed ${seed}: borda de lago abaixo do nivel ${r.lakeRimLow}`);
 assert.ok(r.beachInland<800,`seed ${seed}: praia longe do mar ${r.beachInland}`);
 assert.equal(r.spotBad,0,`seed ${seed}: spawn invalido`);
 assert.equal(r.propWet,0,`seed ${seed}: prop dentro d'agua`);
 assert.ok((r.solidWet.small||0)<=2&&((r.solidWet.fallen||0)<=8),
  `seed ${seed}: objeto baixo afogado ${JSON.stringify(r.solidWet)}`);
 assert.equal(r.solidSteep,0,`seed ${seed}: arvore em encosta impossivel`);
 ok(`seed ${seed}: agua contida, margens e assentamento (${r.fingerprint})`)}
assert.equal(createWorld().fingerprint(),createWorld().fingerprint(),
 'mesma seed, mesmo mapa');
ok('seed reproduzivel');
console.log('overhaul ok —',n,'verificações');
