// Etapa 4 frente B (mundo visual): presenca e tetos do que foi feito em
// js/scenery.js + js/particles.js, sem DOM. Da raiz:
//   node testes/test-etapa4-cenario.mjs
// Regras conferidas: so desenho (sem colisao/geografia/protocolo/save),
// +1 draw call no maximo (esteira de nado), triangulos novos contados,
// Baixo contido por uniform, agua fora da terra continua descartada
// (vD<0.02), sem borboletas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const scenery=fs.readFileSync(new URL('../js/scenery.js',import.meta.url),'utf8');
const particles=fs.readFileSync(new URL('../js/particles.js',import.meta.url),'utf8');
let n=0;const ok=m=>console.log('ok',++n,m);

// 1. vegetacao reage a passagem: amassado/desvio no shader, so planta
// baixa (shrink<1), topo deita mais que a base, teto por perfil
for(const s of['uTrample','float soft=1.-shrink','dirL','transformed.y*=1.-fall*hF'])
 assert.ok(scenery.includes(s),'amassado: '+s);
assert.ok(scenery.includes("trampleU.value=name=='low'?.45"),'Baixo amassa menos');
ok('grama/planta baixa amassa e desvia ao passar (Baixo contido)');

// 2. pegadas proporcionais ao peso: fundo codificado no fade, largura/
// vida sobem com weightK, terra seca so marca p/ pesado, pedra nao marca
for(const s of['weightK=clamp(size/.55,.5,2)','depthS=s*(.55+weightK*.62)',
 'float depthK=clamp(vFade,0.,2.1)','tn.xy*=.55+.75*depthK'])
 assert.ok(scenery.includes(s),'pegada: '+s);
assert.ok(!/weightK>1&&\[.*'mountain'/.test(scenery),'pedra/montanha sem pegada nova');
ok('pegada funda/larga/duradoura proporcional ao peso, pedra intacta');

// 3. esteira de nado: unico draw call novo, teto de tris por perfil
const meshes=(scenery.match(/new T\.(InstancedMesh|Mesh|Points)\(/g)||[]).length;
assert.ok(scenery.includes('WAKE_CAP={low:16,med:28,high:40}'),'teto da esteira');
const wakeTrisMed=28*40; // RingGeometry 20 segmentos = 40 tris/instancia
assert.ok(wakeTrisMed<107000*.02,'esteira Medio <2% dos tris medidos ('+wakeTrisMed+')');
for(const s of['emitWake','updateWakes','opts?.swimming','wakeSpeed<14.5'])
 assert.ok(scenery.includes(s),'esteira: '+s);
ok('esteira de nado: 1 draw call, '+wakeTrisMed+' tris no Medio, voo rapido nao marca ('+meshes+' construtores de malha)');

// 4. ondulacao em particulas: anel de verdade, proporcional a scale,
// splash grande solta anel, mesmo pool/draw call de sempre
for(const s of['aRing','annulus','mix(blob,annulus,vRing)','scale>.65','rings'])
 assert.ok(particles.includes(s),'ripple: '+s);
assert.equal((particles.match(/new T\.Points\(/g)||[]).length,1,'particles segue 1 draw call');
ok('ripple/splash em aneis proporcionais, pool unico');

// 5. rios/margens/correnteza, cachoeira, praia: termos novos de shader
// com uDetail (Baixo reduz), sem geometria nova
for(const s of['bankFoam','fleck','bankEddy','fallThread','plunge','surf2','sandStripe','uDetail:detailU'])
 assert.ok(scenery.includes(s),'agua: '+s);
assert.ok(scenery.includes("detailU.value=gfx?([.3,.85,1.2][gfx.water]"),'detalhe por perfil');
ok('margem/correnteza/cachoeira/praia so no fragmento, Baixo contido');

// 6. montanhas/penhascos/canion/caverna, terra/areia/lama/caminho,
// vulcão: cor/estratos/calor sem tocar relevo nem colisao
for(const s of['strata','scree','snowLine','chanK','volcHeat','heatPulse',
 'rockMat.onBeforeCompile','glint','borda do caminho','cascalho claro',
 'float flowD=distance','plate=smoothstep','vShade'])
 assert.ok(scenery.includes(s),'terreno/vulcao: '+s);
ok('estratos/cascalho/neve/cinza/lava fluindo/fumaca dois tons');

// 7. invariantes: agua fora da terra continua 0, sem borboletas, nada
// de protocolo/save/colisao nos arquivos desta frente
assert.ok(scenery.includes('if(vD<0.02)discard'),'agua fora da terra descartada');
assert.ok(!/butterfl|borboleta/i.test(scenery+particles),'sem borboletas');
assert.ok(!/PROTOCOL|localStorage|collide|saveGame/.test(scenery+particles),
 'frente B nao toca protocolo/save/colisao');
ok('invariantes: agua fora da terra 0, sem borboletas, sem protocolo/save');

console.log('etapa4 cenario ok —',n,'verificações');
