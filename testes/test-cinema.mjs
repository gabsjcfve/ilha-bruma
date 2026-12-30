// Cinema itens 1-12 (branch visual-cinema): chão, normais/pegadas,
// rugosidade, AO, céu HDRI procedural e sombras — lógica pura, sem DOM.
// Da raiz: node testes/test-cinema.mjs
import assert from 'node:assert/strict';
import {GROUND,groundMix,NORMAL_SCALE,PRINT,printStrength,SURFACE,roughnessFor,shininessFor,specFor,AO_KIND,aoFor,AO_QUALITY,terrainAO,vertexAO,contactAO,skyAt,skyEnv,envStops,goldenAt,ENV_INTENSITY,SHADOW,shadowTexel,REFLECT,waterFresnel,reflectMix,STREAK_KIND,streakFor,SSS,SSS_ACCENT,sssFor,translucency,PARTICLES,stepSurface,stepBurst,ambientRates,BEAMS,beamStrength,beamAlpha,MOTION,motionFactor,fovFor,speedVignette,GRADE,gradeAt,twilightAt} from '../js/palette.js';
let n=0;const ok=m=>console.log('ok',++n,m);

// item 1: pesos do chão por bioma/umidade/altura/trilha
const swamp=groundMix('swamp',{h:1,ny:1,nearWater:.8});
const plain=groundMix('plain',{h:6,ny:1,nearWater:0});
const beachDry=groundMix('beach',{h:2.5,ny:1,nearWater:0});
const beachWet=groundMix('beach',{h:.4,ny:1,nearWater:1});
const jungle=groundMix('jungle',{h:8,ny:1,nearWater:0});
const cliff=groundMix('mountain',{h:60,ny:.45,nearWater:0});
const peak=groundMix('mountain',{h:105,ny:.9,nearWater:0});
const trail=groundMix('forest',{h:6,ny:1,nearWater:0,trail:1});
for(const s of[swamp,plain,beachDry,beachWet,jungle,cliff,peak,trail])
 for(const v of s)assert.ok(v>=0&&v<=1,'peso no intervalo 0..1');
assert.ok(swamp[0]>.75,'pântano é lama');
assert.ok(plain[2]>.4&&plain[0]<.1,'planície seca é terra/grama seca, sem lama');
assert.ok(beachWet[0]>beachDry[0]+.3,'areia molhada na margem escurece (lama leve)');
assert.ok(beachWet[0]<swamp[0],'areia molhada não vira lama de pântano');
assert.ok(jungle[1]>.35,'mata tem musgo no chão');
assert.ok(cliff[3]>.8,'encosta íngreme expõe pedra');
assert.ok(peak[0]<.05&&peak[1]<.15,'topo alto sem lama/musgo');
assert.equal(trail[2],1,'trilha é terra batida cheia');
assert.ok(trail[1]<groundMix('forest',{h:6,ny:1})[1],'trilha perde o musgo');
// margem de rio/lago vira lama mesmo em bioma seco
assert.ok(groundMix('plain',{h:4,ny:1,nearWater:1})[0]>.8,'margem molhada vira lama');
// manchas modulam sem apagar a identidade
const a=groundMix('forest',{h:6,ny:1,noise:0}),b=groundMix('forest',{h:6,ny:1,noise:1});
assert.ok(b[1]>a[1]&&b[2]>a[2]&&a[1]>0,'ruído do lugar modula musgo/terra');
assert.ok(Object.values(GROUND).every(c=>Number.isInteger(c)&&c>=0&&c<=0xffffff),
 'cores do chão válidas');
ok('chão procedural: lama/musgo/terra/pedra por bioma, água, altura e trilha');
// item 2: pegadas só onde o chão marca; normais escalam por qualidade
assert.ok(printStrength('swamp',{depth:.2})>.9,'lama do pântano marca forte');
assert.ok(printStrength('beach',{depth:.1})>.85,'areia molhada submersa marca');
assert.ok(printStrength('beach',{})>.6,'areia da praia marca');
assert.ok(printStrength('plain',{})<.3,'grama seca quase não marca');
assert.ok(printStrength('plain',{wet:1})>printStrength('plain',{}),'chuva faz a planície marcar');
assert.equal(printStrength('mountain',{}),0,'pedra seca não marca');
assert.equal(printStrength('river',{depth:.8}),0,'água funda não mostra pegada');
assert.ok(printStrength('forest',{trail:1})>.45,'terra batida da trilha marca');
assert.equal(NORMAL_SCALE.low,0,'Baixo não amostra mapa de normais');
assert.ok(NORMAL_SCALE.med>0&&NORMAL_SCALE.high>NORMAL_SCALE.med,'normal cresce com a qualidade');
assert.ok(PRINT.cap.low<PRINT.cap.med&&PRINT.cap.med<PRINT.cap.high,'pool de pegadas escala');
assert.ok(PRINT.life.low<PRINT.life.high,'pegada vive mais no Alto');
ok('pegadas na lama/areia molhada + normais por qualidade');
// item 3: rugosidade — molhado brilha, seco fosco, sem plastico
assert.ok(SURFACE.water<SURFACE.mud&&SURFACE.mud<SURFACE.groundWet,'agua < lama < chao molhado');
assert.ok(SURFACE.groundDry>.9&&SURFACE.bark>.9&&SURFACE.rockDry>.85,'chao/tronco/pedra secos foscos');
assert.ok(SURFACE.claw<SURFACE.dinoAccent&&SURFACE.dinoAccent<SURFACE.dinoBody,
 'garra brilha mais que placa, placa mais que corpo');
assert.ok(SURFACE.eye<SURFACE.claw,'olho e o mais brilhante');
for(const role of['ground','mud','bark','leaf','rock','body','light','accent','black'])
 assert.ok(roughnessFor(role,1)<roughnessFor(role,0),role+' molhado menos rugoso');
assert.ok(roughnessFor('body',0)>.55,'pele seca nao e plastico');
assert.ok(roughnessFor('body',1)<.45,'pele molhada brilha');
assert.ok(shininessFor(.3)>shininessFor(.6)&&shininessFor(.6)>shininessFor(.95),
 'shininess cai com a rugosidade');
assert.ok(specFor('body',1)>specFor('body',0),'brilho da pele sobe molhada');
assert.ok(specFor('black',0)>specFor('body',0),'garra/olho brilham secos');
ok('rugosidade: lama/agua/pele umida brilham, seco fosco, garra com brilho');

// item 4: AO barato — contato por tipo, escala por qualidade, sem SSAO
assert.ok(aoFor('ancient',2.1).r>aoFor('tall').r&&aoFor('tall').r>aoFor('small').r,
 'contato cresce com a copa');
assert.ok(aoFor('rock').r>aoFor('rock2').r&&aoFor('rock').strength>=aoFor('palm').strength,
 'pedra grande ancora mais que palmeira');
assert.ok(aoFor('fallen').rz<.5&&aoFor('bones').rz<1&&aoFor('tall').rz===1,
 'tronco caido/ossada com elipse comprido, arvore redonda');
assert.ok(Math.abs(aoFor('tall',2).r-2*aoFor('tall').r)<1e-9,'raio escala com o solido');
for(const k in AO_KIND){const a=aoFor(k);assert.ok(a.r>0&&a.strength>0&&a.strength<.7,k+' AO valido')}
assert.ok(AO_QUALITY.low.cap<AO_QUALITY.med.cap&&AO_QUALITY.med.cap<AO_QUALITY.high.cap,
 'decalques de AO escalam por qualidade');
assert.ok(AO_QUALITY.low.cap>=150&&AO_QUALITY.low.reach>=35,
 'Baixo mantem o minimo de contato (sem shadow map la)');
assert.equal(terrainAO(10,10),1,'plano nao escurece');
assert.ok(terrainAO(5,9)<.9&&terrainAO(5,9)>terrainAO(0,20),'vale escurece, fenda mais');
assert.ok(terrainAO(-10,60)>=.55,'AO do terreno tem piso (sem buraco preto)');
assert.ok(vertexAO(0,0)<vertexAO(2.2,0)&&vertexAO(2.2,0)<=1,'base da arvore/pedra mais escura');
assert.ok(vertexAO(3,-1)<vertexAO(3,1),'face virada p/ baixo mais escura');
assert.ok(vertexAO(.58,.8,.5)>vertexAO(0,.8,.5),'capim: base escura, ponta limpa');
assert.ok(contactAO(0).opacity>contactAO(1).opacity&&contactAO(1).opacity>contactAO(3).opacity,
 'contato do dino some pulando');
assert.ok(contactAO(2).spread>contactAO(0).spread,'contato espalha no ar');
ok('AO: decalque de contato + vertice assado, escala por qualidade');

// item 5: ceu HDRI procedural — fim de tarde dourado sem travar o ciclo
const warm=h=>(h>>16&255)-(h&255), lum=h=>((h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11);
const gold=skyEnv(.715,.15,0),noonE=skyEnv(.5,.15,0),nightE=skyEnv(0,.15,0),
dawnE=skyEnv(.27,.15,0),rainE=skyEnv(.5,.9,.8);
assert.ok(warm(gold.hor)>90&&warm(gold.hor)>warm(noonE.hor)+60,'horizonte dourado no fim de tarde');
assert.ok(warm(gold.sun)>warm(noonE.sun)+40,'sol esquenta na hora de ouro');
assert.ok(goldenAt(.715)>.9&&goldenAt(.5)===0&&goldenAt(0)===0,'hora de ouro so no fim/começo do dia');
assert.ok((noonE.zen&255)>(noonE.zen>>16&255)&&lum(noonE.hor)>lum(gold.hor),'meio-dia segue azul e claro');
assert.ok(lum(nightE.zen)>15&&nightE.moon&&nightE.sunI<gold.sunI,'noite legivel com lua, sem sol');
assert.ok(warm(dawnE.hor)>40,'amanhecer tambem esquenta');
assert.ok(lum(rainE.hor)<lum(noonE.hor)&&Math.abs(warm(rainE.hor))<Math.abs(warm(gold.hor)),
 'chuva/nuvem acinzenta e escurece o ceu');
assert.ok(skyEnv(.715,.95,0).golden<gold.golden*.4,'nublado mata o dourado');
const stops=envStops(.715,.15,0);
assert.equal(stops.length,5);assert.equal(stops[0][0],0);assert.equal(stops[4][0],1);
assert.ok(stops.every((s,i)=>i===0||s[0]>stops[i-1][0]),'paradas do gradiente ordenadas');
assert.equal(stops[2][1],gold.hor,'horizonte do envMap = horizonte do ceu');
assert.ok(warm(gold.ground)>warm(noonE.ground),'rebote do chao esquenta no fim de tarde');
assert.ok(ENV_INTENSITY.low<ENV_INTENSITY.med&&ENV_INTENSITY.med<ENV_INTENSITY.high,
 'envMap escala por qualidade');
assert.ok(skyAt(.5).mid&&skyAt(.5).ground,'ceu tem faixa media e chao');
ok('ceu procedural: gradiente dourado + envMap, ciclo/clima respeitados');

// item 6: sombras suaves calibradas por qualidade
assert.equal(SHADOW.low.map,0,'Baixo sem shadow map (contato do item 4 ancora)');
assert.ok(SHADOW.med.map===1024&&SHADOW.high.map===2048,'mapa medio/alto');
assert.ok(shadowTexel(SHADOW.med)<.065&&shadowTexel(SHADOW.high)<.05,
 'texel pequeno: borda suave sem serrilhado');
assert.ok(shadowTexel(SHADOW.high)<shadowTexel(SHADOW.med),'Alto mais fino que Medio');
assert.ok(SHADOW.med.extent>=26&&SHADOW.high.extent>=40,
 'alcance cobre a copa ao redor do jogador');
assert.ok(SHADOW.med.normalBias<.1&&SHADOW.high.normalBias<SHADOW.med.normalBias,
 'normalBias curto: sombra encostada no pe, sem flutuar');
assert.ok(SHADOW.med.bias<0&&SHADOW.med.bias>-.001,'bias pequeno contra acne');
ok('sombras: PCFSoft calibrado, texel/bias por qualidade');
// item 7: reflexo planar barato — ceu real (envMap) + silhueta falsa
assert.ok(waterFresnel(0)>.95&&waterFresnel(1)<.06,'fresnel: rasante espelha, de cima ve o fundo');
assert.ok(waterFresnel(.3)>waterFresnel(.7),'fresnel cai com o angulo de visao');
assert.ok(reflectMix(.08,3,0,'high')>.6,'lago fundo no rasante reflete forte');
assert.ok(reflectMix(.95,3,0,'high')<.1,'olhando de cima o reflexo some');
assert.ok(reflectMix(.08,.12,0,'high')<reflectMix(.08,3,0,'high'),'raso mostra a areia, reflete menos');
assert.ok(reflectMix(.08,3,.9,'high')<reflectMix(.08,3,0,'high')*.5,'pantano turvo abafa o reflexo');
assert.equal(REFLECT.low.streaks,0,'Baixo sem borroes de silhueta (so agua melhorada)');
assert.ok(REFLECT.low.env>0&&REFLECT.low.env<REFLECT.med.env&&REFLECT.med.env<=REFLECT.high.env,
 'reflexo do ceu escala por qualidade');
assert.ok(REFLECT.med.streaks<REFLECT.high.streaks&&REFLECT.med.reach<REFLECT.high.reach,
 'borroes escalam por qualidade');
assert.ok(streakFor('ancient',1.4).len>streakFor('small').len,'arvore grande, borrao maior');
assert.ok(streakFor('tall').strength>streakFor('dead').strength,'copa cheia reflete mais que tronco seco');
for(const k in STREAK_KIND){const a=streakFor(k,1.2);
 assert.ok(a.len>2&&a.wid>0&&a.strength>0&&a.strength<.7,k+' borrao valido')}
ok('reflexo: envMap do ceu + fresnel + borrao de silhueta, escala por qualidade');
// item 8: SSS falso — contraluz acende folha e parte fina, corpo nao
assert.ok(translucency(1,1)===1&&translucency(0,1)===0&&translucency(-.5,1)===0,
 'SSS so no contraluz (sol atras da camera nao acende)');
assert.ok(translucency(.9,1)>translucency(.5,1)*3,'SSS concentra perto do eixo do sol');
assert.ok(translucency(1,.2)<translucency(1,1),'parte grossa transluz menos');
assert.ok(sssFor(1,'accent')===1,'crista do para e a que mais transluz');
assert.ok(sssFor(4,'accent')>.9,'placas do stego transluzem');
assert.ok(sssFor(2,'accent')<sssFor(1,'accent'),'chifre do trike transluz menos que crista');
for(let k=0;k<6;k++){assert.equal(sssFor(k,'black'),0,'olho/garra sem SSS');
 assert.ok(sssFor(k,'body')<.25&&sssFor(k,'body')>0,'corpo so um respiro, sem virar lampada');
 assert.ok(sssFor(k,'light')>sssFor(k,'body'),'garganta/barriga fina transluz mais que o corpo')}
assert.ok(SSS_ACCENT.length===6&&SSS_ACCENT.every(v=>v>0&&v<=1),'destaque por especie valido');
assert.ok(SSS.low.leaf<SSS.med.leaf&&SSS.med.leaf<SSS.high.leaf,'SSS da folha escala por qualidade');
assert.ok(SSS.low.dino>0&&SSS.low.dino<SSS.high.dino,'SSS do dino presente ate no Baixo, menor');
ok('SSS: folha/crista/placas no contraluz, corpo contido, escala por qualidade');
// item 9: particulas — pisada com peso, lama, polen e folhas
assert.equal(stepSurface({depth:.3,biome:'river'}),'splash','agua rasa respinga');
assert.equal(stepSurface({depth:.03,biome:'plain'}),'mud','margem rasa espirra lama');
assert.equal(stepSurface({biome:'swamp'}),'mud','pantano e lama');
assert.equal(stepSurface({biome:'plain',wet:.8}),'mud','chuva transforma terra em lama leve');
assert.equal(stepSurface({biome:'plain',wet:.1}),'dust','planicie seca levanta poeira');
const chick=stepBurst({len:2.2,growth:.45,speed:2});
const giant=stepBurst({len:16,growth:1,speed:7,run:true});
assert.ok(giant.count>chick.count*2&&giant.scale>chick.scale,'gigante correndo levanta muito mais que filhote');
assert.ok(giant.count<=16&&chick.count>=2,'rajada com teto, sem tapar o dino');
assert.ok(stepBurst({len:6,growth:.8,speed:6,run:true}).count>
 stepBurst({len:6,growth:.8,speed:2}).count,'correr levanta mais que andar');
assert.equal(stepBurst({surface:'mud'}).type,'mud','tipo da rajada segue a superficie');
assert.ok(PARTICLES.low.cap<PARTICLES.med.cap&&PARTICLES.med.cap<PARTICLES.high.cap,
 'pool escala por qualidade');
assert.ok(PARTICLES.low.rate<PARTICLES.high.rate,'taxa escala por qualidade');
assert.ok(ambientRates({biome:'forest',day:.9,nearTree:true},'high').pollen>
 ambientRates({biome:'forest',day:.9,nearTree:true},'low').pollen,'polen escala por qualidade');
assert.equal(ambientRates({biome:'forest',day:.05,nearTree:true}).pollen,0,'sem polen a noite');
assert.equal(ambientRates({biome:'cave',day:.9,nearTree:true}).pollen,0,'sem polen na caverna');
assert.ok(ambientRates({biome:'jungle',day:.8,nearTree:true,wind:.8}).leaf>0,'folha cai perto de arvore');
assert.equal(ambientRates({biome:'jungle',day:.8,nearTree:false}).leaf,0,'sem arvore, sem folha caindo');
assert.ok(ambientRates({biome:'jungle',day:.8,nearTree:true,wind:1}).leaf>
 ambientRates({biome:'jungle',day:.8,nearTree:true,wind:0}).leaf,'vento derruba mais folha');
ok('particulas: pisada com peso, lama na margem, polen na luz, folha na arvore');
// item 10: luz volumetrica falsa — dourado forte, nublado/chuva/noite some
const beamGold=beamStrength({time:.715,cloud:.15,biome:'jungle',quality:'high'});
assert.ok(beamGold>.75,'feixe forte na mata na hora de ouro');
assert.ok(beamGold>beamStrength({time:.5,cloud:.15,biome:'jungle',quality:'high'})*2,
 'meio-dia bem mais fraco que o fim de tarde');
assert.ok(beamStrength({time:.715,cloud:.95,biome:'jungle',quality:'high'})<.03,
 'nublado mata o feixe');
assert.ok(beamStrength({time:.715,cloud:.6,rain:.9,biome:'jungle',quality:'high'})<.03,
 'chuva mata o feixe');
assert.equal(beamStrength({time:0,biome:'jungle',quality:'high'}),0,'sem feixe a noite');
assert.equal(beamStrength({time:.715,biome:'jungle',quality:'low'}),0,'Baixo sem feixes');
assert.equal(beamStrength({time:.715,biome:'cave',quality:'high'}),0,'sem feixe na caverna');
assert.ok(beamStrength({time:.715,cloud:.15,biome:'plain',quality:'high'})<beamGold*.5,
 'clareira/planicie sem copa = feixe fraco');
assert.ok(BEAMS.low.count===0&&BEAMS.med.count<BEAMS.high.count,'feixes escalam por qualidade');
assert.ok(beamAlpha(beamGold)<=.03&&beamAlpha(0)===0,'alfa com teto: nao tapa caminho/dino');
ok('volumetrica falsa: planos aditivos no sol, dourado forte, some no mau tempo');
// item 11: desfoque de movimento barato — some parado, teto por qualidade
assert.equal(motionFactor({speed:0,max:15,run:true,quality:'high'}),0,'parado sem efeito');
assert.ok(motionFactor({speed:14,max:15,run:true,quality:'high'})>.85,'correndo no maximo sente');
assert.ok(motionFactor({speed:14,max:15,run:false,quality:'high'})<=.25,'andar nao borra');
assert.ok(motionFactor({speed:14,max:15,run:true,quality:'low'})<=MOTION.low.cap,
 'Baixo com teto baixo (sem pos pesado)');
assert.ok(MOTION.low.blur===0&&MOTION.med.blur===0&&MOTION.high.blur>0,
 'blur de borda so no Alto');
assert.ok(fovFor(0)===58&&fovFor(1)===63&&fovFor(.5)>58&&fovFor(.5)<63,
 'FOV abre proporcional, mesmo teto de antes');
assert.ok(speedVignette(0)===0&&speedVignette(1)<=.34,'vinheta de velocidade contida');
ok('movimento: particula alongada + FOV + vinheta, sutil e some parado');
// item 12: correcao de cor — exposicao/saturacao/vinheta por horario
const gNoon=gradeAt({time:.5,cloud:.15,quality:'high'}),
gGold=gradeAt({time:.715,cloud:.15,quality:'high'}),
gNight=gradeAt({time:0,quality:'high'}),
gRain=gradeAt({time:.5,cloud:.8,rain:.8,quality:'high'});
assert.ok(gNoon.exposure<gGold.exposure,'meio-dia contido, fim de tarde abre');
assert.ok(gNight.exposure>gGold.exposure+.1,'noite levantada p/ continuar legivel');
assert.ok(gGold.saturation>gNoon.saturation&&gNoon.saturation>1,'dourado satura mais, sem lavar');
assert.ok(gRain.saturation<gNoon.saturation,'chuva dessatura um pouco');
assert.ok(gNight.vignette<gNoon.vignette&&gGold.vignette>gNoon.vignette,
 'vinheta abre a noite e fecha no dourado');
assert.equal(gradeAt({time:.715,quality:'low'}).saturation,gradeAt({time:.715,quality:'med'}).saturation,'cor igual p/ todos');
assert.equal(gradeAt({time:.715,quality:'high'}).saturation,gradeAt({time:.715,quality:'med'}).saturation,'2.5.4 Alto com a mesma cor');
assert.equal(gradeAt({time:.715,quality:'high'}).contrast,gradeAt({time:.715,quality:'med'}).contrast,'2.5.4 Alto com o mesmo contraste');
assert.ok(GRADE.low.sat===GRADE.med.sat&&GRADE.high.sat===GRADE.med.sat,'2.5.4 saturacao igual nas tres qualidades');
assert.ok(gGold.warm>.8&&gNoon.warm===0&&gNight.warm===0,'calor so na hora de ouro');
for(const g of[gNoon,gGold,gNight,gRain])
 assert.ok(g.exposure>.9&&g.exposure<1.45&&g.vignette>=0&&g.vignette<.5,'grade em faixa segura');
ok('cor: ACES dinamico + saturacao/vinheta calibradas, noite legivel');
// tarefa 1 legibilidade: crepusculo e o vale de luz; exposicao compensa
assert.ok(twilightAt(.74)>.4&&twilightAt(.5)===0&&twilightAt(0)===0,
 'crepusculo so com sol rasante');
const gDusk=gradeAt({time:.74,cloud:.15,quality:'high'}),
gStorm=gradeAt({time:.5,cloud:1,rain:1,quality:'high'});
assert.ok(gDusk.exposure>gGold.exposure&&gDusk.exposure<1.45,
 'entardecer abre mais que a hora de ouro, sem estourar');
assert.ok(gStorm.exposure>gNoon.exposure+.1&&gStorm.exposure<1.45,
 'tempestade abre exposicao p/ continuar legivel');
assert.ok(lum(skyEnv(0,.15,0).hor)>55&&(skyEnv(0,.15,0).hor&255)>(skyEnv(0,.15,0).hor>>16&255),
 'noite clara o bastante e azulada');
ok('legibilidade: crepusculo/noite/tempestade compensados na exposicao');
console.log('cinema ok —',n,'verificações');
