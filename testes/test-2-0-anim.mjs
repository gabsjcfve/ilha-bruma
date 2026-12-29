// Ilha Bruma 2.0 — frente ANIMAÇÕES: pterodáctilo terrestre sem bater
// asas, plesiossauro remando, espinossauro terra/água, personalidade das
// demais. Verificações mensuráveis da lógica pura (pose.js/motion.js) +
// contrato estrutural da camada de ossos (posture.js/models.js/gait.js).
// Da raiz: node testes/test-2-0-anim.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pose,liftScaleFor,approach,wingAmpFactor,groundGait,pteroTargets,
plesioTargets,flipperPhase,FLIPPER_BACK_LAG,strikeEnv,spinoTargets,
PERSONALITY,personalityFor,fadeTime} from '../js/pose.js';
import {stepFly} from '../js/motion.js';
let n=0;const ok=m=>console.log('ok',++n,m);
const src=f=>readFileSync(new URL('../js/'+f,import.meta.url),'utf8');

// ---- causa do bug: clipe de voo nunca é escolhido no chão ----
assert.equal(pose({k:7,h:10,air:0,run:0},true).clip,'Idle','ptero andando no chão: base pousada');
assert.equal(pose({k:7,h:10,air:0,run:1},true).clip,'Idle','ptero correndo no chão: base pousada');
assert.equal(pose({k:7,h:10,air:1,run:0},true).clip,'Walk','ptero voando cruzeiro: Walk (batida+glide)');
assert.equal(pose({k:7,h:10,air:1,run:1},true).clip,'Run','ptero voando rápido: Run');
assert.equal(pose({k:7,h:10,air:0},false).clip,'Idle');
assert.equal(pose({k:0,h:10,run:1},true).clip,'Run','terrestre continua Run');
assert.equal(pose({h:10,run:1},true).clip,'Run','sem k (save/teste antigo) continua válido');
ok('clipe: voo só no ar, chão é base de asas dobradas');

// ---- amplitude de asa: andando << voando; planando quase parada ----
const ground=pteroTargets({air:0,speed:3,moving:1});
const groundRun=pteroTargets({air:0,speed:5.5,run:1,moving:1});
const flap=pteroTargets({air:1,vy:3,speed:12,agl:40});
const glide=pteroTargets({air:1,vy:-.7,speed:13,agl:40});
assert.equal(ground.mode,'ground-walk');assert.equal(groundRun.mode,'ground-run');
assert.equal(ground.fold,1);assert.equal(ground.flap,0);
assert.equal(flap.mode,'flap');assert.ok(flap.flap>.95);
assert.equal(glide.mode,'glide');assert.ok(glide.glide>.9&&glide.flap<.2);
const ampGround=wingAmpFactor(ground.fold,ground.glide);
const ampFlap=wingAmpFactor(flap.fold,flap.glide);
const ampGlide=wingAmpFactor(glide.fold,glide.glide);
assert.ok(ampGround<ampFlap*.05,`asa andando ${ampGround} << voando ${ampFlap}`);
assert.ok(ampGlide<ampFlap*.2,`asa planando ${ampGlide} << batendo ${ampFlap}`);
ok(`amplitude de asa chão=${ampGround.toFixed(3)} glide=${ampGlide.toFixed(3)} batida=${ampFlap.toFixed(3)}`);

// ---- decolagem/pouso: preparação, desdobra, flare ----
const prep=pteroTargets({air:1,jp:.05,agl:0,speed:2});
const takeoff=pteroTargets({air:1,jp:.6,agl:2,speed:6});
const flare=pteroTargets({air:1,vy:-4,speed:8,agl:2});
assert.equal(prep.mode,'takeoff-prep');assert.ok(prep.prep>.7&&prep.fold>.9,'agacha de asas dobradas');
assert.equal(takeoff.mode,'takeoff');assert.ok(takeoff.fold<.1&&takeoff.flap>.9,'desdobra e bate');
assert.equal(flare.mode,'landing-flare');assert.ok(flare.flare>.6&&flare.fold==0,'flare de asas abertas');
ok('decolagem com preparação e pouso com flare');

// ---- marcha terrestre sem deslizar: pé em apoio casa com o corpo ----
for(const[sp,run]of[[2,0],[3.5,0],[5.5,1]]){
const g=groundGait(sp,9,run),footSpeed=4*g.swing*g.legLen*g.freq;
assert.ok(Math.abs(footSpeed-sp)/sp<.02,`pé ${footSpeed.toFixed(2)} vs corpo ${sp}`);
assert.ok(g.freq>0&&g.freq<=2.4&&g.swing>=.48)}
assert.ok(groundGait(5.5,9,1).swing>groundGait(3,9,0).swing,'corrida terrestre abre a passada');
ok('marcha terrestre do ptero: frequência casada, sem deslize médio');

// ---- transições sem salto: blend com taxa limitada converge ----
for(const[rate,dt]of[[1.7,1/30],[3.4,1/60],[4.5,1/30]]){
let x=0,maxDelta=0;for(let i=0;i<600;i++){const y=approach(x,1,rate,dt);
maxDelta=Math.max(maxDelta,Math.abs(y-x));x=y}
assert.ok(maxDelta<=rate*dt+1e-9,`Δ/quadro ${maxDelta} <= ${rate*dt}`);
assert.ok(x>.999,'converge p/ o alvo')}
assert.ok(fadeTime('Run','Idle')>=.4&&fadeTime('Idle','Walk')>=.25,'crossfade de clipe sem corte');
ok('transições: blend limitado por quadro, sem salto de pose');

// ---- plesiossauro: remada coordenada, não caminhada ----
assert.ok(FLIPPER_BACK_LAG>1.2&&FLIPPER_BACK_LAG<2.6,'traseiras defasadas das dianteiras');
assert.ok(Math.abs(flipperPhase('front',1)-flipperPhase('back',1)-FLIPPER_BACK_LAG)<1e-9);
const slow=plesioTargets({speed:2,visual:10}),fast=plesioTargets({speed:8,run:1,visual:10});
assert.equal(slow.mode,'swim-slow');assert.equal(fast.mode,'swim-fast');
assert.ok(fast.amp>slow.amp*1.5,`amplitude rápido ${fast.amp.toFixed(2)} > lento ${slow.amp.toFixed(2)}`);
assert.ok(fast.freq>slow.freq*1.4,`frequência rápido ${fast.freq.toFixed(2)} > lento ${slow.freq.toFixed(2)}`);
const dive=plesioTargets({speed:4,vy:-3}),rise=plesioTargets({speed:4,vy:3});
assert.ok(dive.bodyPitch>.15&&rise.bodyPitch<-.15,'mergulho/emergir inclinam o corpo');
assert.ok(dive.neckPitch>.2&&rise.neckPitch<-.2,'pescoço acompanha o mergulho');
const turn=plesioTargets({speed:4,turn:1.2});
assert.ok(turn.neckYaw>.3,'pescoço acompanha a virada');
assert.ok(plesioTargets({speed:2,visual:4.5}).freq>slow.freq,'filhote rema mais rápido p/ o tamanho');
ok('plesiossauro: 4 nadadeiras defasadas, lento x rápido, mergulho, virada');
// ataque aquático: enrola, dispara, recolhe
assert.ok(strikeEnv(.12)<-.2,'enrola antes do golpe');
assert.equal(strikeEnv(.5),1,'dispara no meio do clipe');
assert.ok(strikeEnv(.95)<.2&&strikeEnv(0)==0&&strikeEnv(1)==0,'recolhe no fim');
ok('ataque: pescoço enrola-dispara-recolhe');

// ---- espinossauro: terra pesada x natação, transição suave ----
assert.equal(spinoTargets({speed:2.4,moving:1,depth:0}).mode,'walk');
assert.equal(spinoTargets({speed:8.5,run:1,moving:1,depth:0}).mode,'run');
const swim=spinoTargets({speed:4,moving:1,depth:2.2});
assert.equal(swim.mode,'swim');assert.ok(swim.swim>.9&&swim.sink>0&&swim.headUp>0,
'corpo mais submerso, cabeça erguida');
assert.equal(spinoTargets({speed:2,moving:1,depth:.5}).mode,'wade','meio-termo na margem');
let sw=0;for(let i=0;i<90;i++)sw=approach(sw,swim.swim,1.15,1/30);
assert.ok(sw>.9,'transição terra-água completa em ~3 s sem corte');
ok('espinossauro: walk/run/swim/wade com blend de entrada na água');

// ---- lift: ponta de asa/nadadeira não levanta o corpo inteiro ----
assert.equal(liftScaleFor('Walk',7),0);assert.equal(liftScaleFor('Run',7),0);
assert.equal(liftScaleFor('Jump',7),0);assert.ok(liftScaleFor('Idle',7)>0);
assert.equal(liftScaleFor('Walk',8),0);assert.equal(liftScaleFor('Run',8),0);
assert.equal(liftScaleFor('Walk',3),1,'terrestre mantém anti-penetração');
ok('lift anti-penetração desligado em voo/nado (sem flutuar/bobear)');

// ---- flare no motion: descida final amortece e ainda pousa ----
{const world={H:()=>0,level:()=>-99,depth:()=>0,slope:()=>0,nearby:()=>[]};
const e={x:0,z:0,y:30,vy:0,air:1,h:100};
let vyTouch=0,landed=false;
for(let i=0;i<1200&&e.air;i++){const ev=stepFly(e,world,1/30,{vert:-1,forward:0,stamina:100});
if(e.air)vyTouch=e.vy;if(ev.landed)landed=true}
assert.ok(landed&&e.air==0,'pousou');
assert.ok(vyTouch>-3.6,`descida no toque amortecida pelo flare: vy=${vyTouch.toFixed(2)} (sem flare seria -8.5)`)}
ok('motion: flare amortece a descida final e pousa');

// ---- personalidade das 9: distinta e contida ----
assert.equal(PERSONALITY.length,9);
for(const p of PERSONALITY){assert.ok(p.bob>0&&p.bob<=.06&&p.head>0&&p.head<=.045);
assert.ok(p.roll>0&&p.roll<=.035&&p.breath>=.2&&p.breath<=.6)}
assert.ok(personalityFor(5).bob<personalityFor(0).bob/3,'apatossauro muito mais contido que raptor');
assert.ok(personalityFor(0).vRate>personalityFor(5).vRate*1.8,'raptor responde rápido, apato tem peso');
assert.ok(personalityFor(2).roll<personalityFor(0).roll,'triceratops firme');
assert.ok(personalityFor(6).head>personalityFor(4).head,'espinossauro cabeça contrapeso');
ok('personalidade por espécie: amplitude/timing contidos e distintos');

// ---- contrato estrutural da camada de ossos ----
const posture=src('posture.js'),models=src('models.js'),gait=src('gait.js');
const layer=posture.slice(posture.indexOf('createAnimLayer'));
assert.ok(layer.includes('foldRef')&&layer.includes('glideRef'),'referências asa recolhida/planando dos clipes');
assert.ok(layer.includes('slerp'),'blend de asa por slerp, não corte');
assert.ok(!/Tail\d/.test(layer),'nenhum osso de cauda girado por código (regra 1.8.4)');
assert.ok(!models.includes('TAIL_SWAY')&&!models.includes('tailBones'),'models sem sway de cauda');
assert.ok(layer.includes('reseat'),'pé reassenta no tornozelo na camada procedural');
assert.ok(gait.includes('l.end.getWorldPosition(u)'),'IK assenta o pé no tornozelo (separação 0)');
assert.ok(models.includes('createAnimLayer'),'camada ligada no makeDino');
assert.ok(models.includes("u.k==8||(u.k==7&&!e.air)"),'IK só assenta onde a camada procedural manda');
assert.ok(!models.includes('addEyes')&&!models.includes('bruma-eye'),'sem olhos-bola');
ok('contrato: cauda só do clipe, pé conectado, sem olhos-bola');

console.log('animação 2.0 ok —',n,'verificações');
