// Melhorias-2 item 1: dinossauros legíveis (pintura por papel, rim/marcas
// definidos por espécie e enquadramento do filhote). Lógica pura.
import assert from 'node:assert/strict';
import {SPECIES_STYLE,speciesPaint,materialRole,saturation} from '../js/palette.js';
import {desiredDistance,eyeHeight,clampZoom} from '../js/camera.js';
let n=0;const ok=m=>console.log('ok',++n,m);
// materiais reais dos FBX Quaternius (levantados no diagnóstico de modelos)
const MATS=[['Brown','Black','LightBrown'],['Green','LightGreen','LightYellow','Red'],
['Purple','LightBrown','Brown'],['Green','Black','LightGreen','Red','LightYellow'],
['DarkBrown','LightBrown','Brown'],['Brown','Black','Material','LightBrown']];
MATS.forEach((mats,k)=>{for(const name of mats){const{role,color}=speciesPaint(k,name);
 assert.ok(Number.isInteger(color)&&color>=0&&color<=0xffffff,`${k}/${name} cor válida`);
 if(role=='body'||role=='accent')assert.ok(saturation(color)>.45,`${k}/${name} ${role} saturado`)}});
ok('toda espécie pinta corpo/destaque com cor forte');
assert.equal(materialRole(SPECIES_STYLE[4],'DarkBrown'),'body');   // corpo do stego
assert.equal(materialRole(SPECIES_STYLE[4],'Brown'),'accent');     // placas do stego
assert.equal(materialRole(SPECIES_STYLE[2],'Purple'),'body');      // corpo roxo do trike
assert.equal(materialRole(SPECIES_STYLE[2],'Brown'),'accent');     // chifres do trike
assert.equal(materialRole(SPECIES_STYLE[1],'Red'),'accent');       // crista do para
assert.equal(speciesPaint(0,'Black').role,'black');                // olho/garra
assert.equal(speciesPaint(5,'Material').role,'light');
ok('papéis: placas/gola/crista no destaque, preto é olho/garra');
assert.equal(new Set(SPECIES_STYLE.map(s=>s.body)).size,9);
assert.equal(new Set(SPECIES_STYLE.map(s=>s.rim)).size,9);
for(const s of SPECIES_STYLE){assert.ok(s.rimStrength>=.6&&s.rimStrength<=.85,'rim presente sem virar neon');
 assert.ok(s.markStrength>=.25&&s.markStrength<=.45,'marca visível sem apagar o corpo');
 assert.ok(s.markFreq>=10,'frequência de marca sã')}
ok('6 corpos e 6 rims distintos, intensidades sãs');
// enquadramento: filhote (growth .42 = escala inicial) bem mais perto que na
// fórmula 1.3.1 (1.8+L*1.05), adulto quase igual, zoom do usuário respeitado
const filhote=desiredDistance({len:4.5,growth:.42,aspect:.46});
const antes=(1.8+4.5*.42*1.05)*1.05;
assert.ok(filhote<antes*.85,`filhote mais perto (${filhote.toFixed(2)} < ${antes.toFixed(2)})`);
const adulto=desiredDistance({len:11,growth:1,aspect:1.8});
assert.ok(adulto>9&&adulto<12,'adulto grande continua enquadrado');
assert.ok(Math.abs(desiredDistance({len:4.5,growth:.42,zoom:1.8})/
 desiredDistance({len:4.5,growth:.42,zoom:1})-1.8)<1e-9,'zoom multiplica a distância');
assert.equal(clampZoom(.1,4.5),.55);ok('zoom do usuário preservado');
assert.ok(eyeHeight(4.5,.42)<1,'mira baixa no filhote');
assert.ok(desiredDistance({len:20,cave:true})<=7,'caverna continua limitando');
ok('enquadramento do filhote maior na tela, sem quebrar limites');
console.log('dino ok —',n,'verificações');
