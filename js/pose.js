export const SPECIES=['Velociraptor','Parasaurolophus','Triceratops','Trex','Stegosaurus','Apatosaurus','Spinosaurus','Pterodactyl','Plesiosaur'];
export const CLIPS=['Idle','Walk','Run','Attack','Death','Jump'];
export const clipFor=(names,s)=>names.find(n=>n.endsWith('_'+s));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// duração do crossfade por par de estados (s): ataque/pulo entram rápido,
// parar correndo derrapa suave, morrer é o mais lento; locomover sem corte
export function fadeTime(from,to,k){
if(from==to)return 0;
if(k==7&&from=='Jump')return .45; // decolagem -> voo sem chicote de asa
if(k==7&&to=='Idle'&&(from=='Walk'||from=='Run'))return .5; // pouso dobra devagar
if(to=='Death')return .55;
if(to=='Attack'||to=='Attack2')return .12;
if(to=='Jump')return .16;
if(from=='Attack'||from=='Attack2')return .2;
if(from=='Jump')return .18;
if(from=='Run'&&to=='Idle')return .45;
if(to=='Idle')return .34;
if(from=='Idle'&&to=='Run')return .26;
if(from=='Idle')return .3;
return .3} // Walk<->Run
// Pés sem deslizar, medido nos FBX (melhorias-2 item 4): distância que o
// corpo anda por ciclo completo do clipe, como fração do comprimento visual.
// Medição: velocidade horizontal do pé traseiro na fase de apoio (mediana,
// 240 amostras/clipe) × duração do clipe, no tamanho adulto de cada espécie.
//   espécie        Walk dist/ciclo  Run dist/ciclo   (m, adulto)
//   Velociraptor        4,12             3,48
//   Parassauro          3,52             5,85
//   Tricerátopo         4,37             5,46
//   T-Rex               6,79            11,20
//   Estegossauro        4,26             5,33
//   Apatossauro         7,17             8,62
// O fator genérico antigo (1,15/1,9 × comprimento) era 1,3–3,2× maior que o
// real: a perna girava devagar demais e o pé deslizava para a frente.
export const STRIDE=[{w:.92,r:.77},{w:.50,r:.84},{w:.58,r:.73},{w:.62,r:1.02},{w:.53,r:.67},{w:.36,r:.43},{w:.27,r:.57},{w:.5,r:.7},{w:.45,r:.65}]; // novos: passada/batida/remada autorais
export const strideFactor=(k,clip)=>STRIDE[k]?.[clip=='Run'?'r':'w']??(clip=='Run'?.8:.6);
// timeScale = velocidade real / velocidade autoral do clipe na escala atual.
// Tetos altos o bastante para não saturar no filhote (rápido p/ o tamanho),
// baixos o bastante para a perna não virar borrão.
export function strideScale(speed,visualLen,clip,duration,k){
if(!(speed>0&&visualLen>0&&duration>0))return 1;
const stride=visualLen*strideFactor(k,clip);
return clamp(speed*duration/stride,.5,clip=='Run'?3.2:3)}
// Marcha pela velocidade real, não só pela bandeira "correr": a velocidade de
// andar do jogo é 2–5× a velocidade autoral do Walk, então sem trocar de
// marcha o pé desliza ou a perna gira frenética. Troca quando o Walk passaria
// de ~2,2× a velocidade autoral; histerese p/ não oscilar na fronteira.
export function gaitFor(speed,visualLen,k,walkDur,prev,runFlag){
if(!(speed>0&&visualLen>0&&walkDur>0))return prev=='Run'?'Run':'Walk';
const authWalk=visualLen*strideFactor(k,'Walk')/walkDur; // m/s autoral do Walk
// com a bandeira "correr" (jogador/IA) a troca vem antes: o T-Rex autoral já
// anda rápido e sem isso ele "correria" no clipe Walk acelerado
const up=authWalk*(runFlag?1.35:2.2),down=authWalk*(runFlag?1.15:1.7);
return prev=='Run'?(speed<down?'Walk':'Run'):(speed>up?'Run':'Walk')}
// inclinação na curva: proporcional ao giro e à velocidade, teto por tamanho
// (gigante inclina pouco e devagar; filhote inclina mais)
export const bankAngle=(angVel,speed,visualLen=5,factor=1)=>(clamp(-angVel*Math.min(speed,14)*.03,-.28,.28)*clamp(7/Math.max(visualLen,2),.4,1)*factor||0);
// pulo: arco visual (a posição no chão segue a simulação; não atravessa
// terreno). Seno elevado: sai e pousa devagar (antecipação/pouso), pico igual.
export const jumpDuration=len=>clamp(.62+len*.035,.68,1.05);
export const jumpHeight=(len,scale=1)=>clamp(len*scale*.34,.35,2.4);
export const jumpPhase=(remaining,len)=>clamp(1-remaining/jumpDuration(len),0,1);
// quanto da elevacao anti-penetracao aplicar: no Idle/Ataque ela levanta o
// corpo inteiro e os pes flutuam (medido: ate 0,5 m no ataque dos bipedes);
// locomocao/morte/pulo mantem integral p/ nao enterrar no chao
// 2.0: nos clipes de voo/nado a "penetração" medida é a ponta da asa/
// nadadeira abaixo do plano do corpo — levantar o bicho inteiro por isso
// fazia o pterodáctilo pousado flutuar/balançar metros (Walk/Run dele são
// clipes de VOO) e o plesiossauro bobear na água. Sem chão, sem lift.
export const liftScaleFor=(n,k)=>k==7?(n=='Idle'?.5:n=='Death'?.6:n=='Attack'||n=='Attack2'?.18:0)
:k==8?(n=='Death'?.4:0)
:n=='Idle'?.55:n=='Attack'||n=='Attack2'?.65:1;
export function jumpArc(remaining,len,scale=1){
if(!(remaining>0))return 0;
return Math.pow(Math.sin(Math.PI*jumpPhase(remaining,len)),1.25)*jumpHeight(len,scale)}
// agachamento do pulo: comprime no arranque (primeiros 14%) e no pouso
// (últimos 12% + resíduo pós-pouso tratado em models.js); 1 = sem compressão
export function jumpSquash(phase){
if(phase<=0||phase>=1)return 1;
const crouch=phase<.14?Math.sin(phase/.14*Math.PI)*.09:0;
const land=phase>.88?Math.sin((phase-.88)/.12*Math.PI)*.07:0;
return 1-crouch-land}
// impacto da mordida/dano: hitstop só visual e local (congela o mixer do
// bicho por milissegundos; simulação, rede e input não param). Bicho grande
// segura um pouco mais; teto curto p/ nunca parecer travamento.
export const hitstopFor=(visualLen,hit)=>hit?clamp(.045+visualLen*.006,.05,.1):0;
// recuo ao apanhar: fração do comprimento visual, pequeno apanha mais
export const recoilFor=visualLen=>clamp(.16/Math.max(visualLen,1.5),.035,.11);
// clip = animação do pacote; fx = efeito feito por código
export function pose(e,moving){
if(e.h<=0)return{clip:'Death',once:true};
if(e.jump>0)return{clip:'Jump',once:true,key:e.jc||0};
if(e.act>0&&e.kind=='atk')return{clip:'Attack',once:true,key:e.ac};
const fx=e.hurt>0?'hurt':e.act>0&&e.kind=='eat'?'eat':e.act>0&&e.kind=='drink'?'drink':e.rest?'lie':'';
// CAUSA do "pterodáctilo bate asas no chão" (2.0): os clipes Walk/Run dele
// foram autorados como VOO (Walk=cruzeiro batida+glide, Run=voo rápido;
// ver tools/ajustes-novos-dinos.py) e a pose mandava Walk/Run também
// pousado. Correção na causa: pousado a base é o Idle (asas dobradas junto
// ao corpo) e as pernas andam por camada procedural (posture.js); no ar,
// Walk=cruzeiro/planagem e Run=batida rápida. Sem clipe de voo no chão.
if(e.k==7)return{clip:e.air?(e.run?'Run':'Walk'):'Idle',fx};
return{clip:moving&&!e.rest?(e.run?'Run':'Walk'):'Idle',fx}}
// velocidade pelo ALVO (e não pelo resíduo da interpolação): pacotes de rede
// chegam a cada ~80 ms e faziam a passada acelerar e frear entre eles
export function trackSpeed(s,x,z,dt){
if(s.x===undefined){s.x=x;s.z=z;s.age=0;s.v=0;return 0}
s.age+=dt;const d=Math.hypot(x-s.x,z-s.z);
if(d>1e-4){s.v=d>8?0:d/Math.max(s.age,1e-3);s.x=x;s.z=z;s.age=0}else if(s.age>.2)s.v=0;
return s.v}
// fase do clipe seguidor que casa com a do líder (mesma pata no mesmo ponto)
export const syncPhase=(phase,from,to)=>(((phase-from+to)%1)+1)%1;

// ------------------------------------------------------------------ 2.0
// Estados contínuos de animação (puros, testáveis no Node): cada função
// devolve ALVOS 0..1 e models.js aproxima os valores atuais dos alvos com
// approach() — transição é blend com taxa limitada, nunca corte de pose.
// A camada que gira os ossos vive em posture.js (createAnimLayer).
export const smooth01=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// aproximação exponencial: |Δ| por quadro <= rate*dt (sem salto de pose)
export const approach=(x,target,rate,dt)=>dt>0?x+(target-x)*(1-Math.exp(-rate*dt)):x;
// personalidade por espécie: timing/amplitude contidos, sem exagero.
// bob/head/roll/sway em radianos; breath em Hz; lean/bank fatores;
// vRate/tsRate = quão rápido velocidade e timeScale respondem (peso).
export const PERSONALITY=[
// raptor ágil, parassauro, triceratops firme, trex, estegossauro,
// apatossauro lento pesado, espinossauro, pterodáctilo, plesiossauro
{bob:.050,head:.035,roll:.030,breath:.55,sway:.020,lean:1.30,bank:1.15,vRate:1.25,tsRate:1.3},
{bob:.030,head:.040,roll:.022,breath:.40,sway:.016,lean:1.00,bank:.95,vRate:1.0,tsRate:1.0},
{bob:.018,head:.020,roll:.012,breath:.32,sway:.010,lean:.70,bank:.70,vRate:.8,tsRate:.8},
{bob:.024,head:.028,roll:.016,breath:.34,sway:.012,lean:.85,bank:.80,vRate:.85,tsRate:.85},
{bob:.013,head:.016,roll:.010,breath:.28,sway:.008,lean:.60,bank:.60,vRate:.7,tsRate:.7},
{bob:.007,head:.022,roll:.006,breath:.22,sway:.014,lean:.45,bank:.45,vRate:.55,tsRate:.55},
{bob:.020,head:.030,roll:.020,breath:.30,sway:.012,lean:.80,bank:.75,vRate:.8,tsRate:.85},
{bob:.010,head:.035,roll:.015,breath:.50,sway:.022,lean:1.10,bank:1.20,vRate:1.15,tsRate:1.2},
{bob:.012,head:.025,roll:.020,breath:.26,sway:.016,lean:.70,bank:.90,vRate:.75,tsRate:.8}];
export const personalityFor=k=>PERSONALITY[k]??PERSONALITY[1];
// amplitude efetiva da asa: recolhida (fold) ou planando (glide) a batida
// some; voando batendo é 1. Andando no chão fold=1 => amplitude ~0.
export const wingAmpFactor=(fold,glide)=>clamp(1-fold,0,1)*clamp(1-glide*.9,0,1);
// marcha terrestre do pterodáctilo (pernas curtas p/ o comprimento visual,
// que é a envergadura): frequência casada com a velocidade p/ o pé em
// apoio andar para trás na mesma velocidade do corpo (sem deslizar):
// velocidade média do pé no apoio = 4*swing*legLen*freq = speed.
export function groundGait(speed,visual,run){
const legLen=Math.max(.25,visual*.08),swing=run?.85:.62; // raio efetivo medido no rig (ponta do pé)
const freq=speed>0?clamp(speed/(4*swing*legLen),0,2.4):0;
return{legLen,swing,freq,knee:run?.95:.7,bob:run?.035:.02,
stride:freq>0?speed/freq:0,run:!!run}}
// alvos do pterodáctilo por estado. agl = altura sobre o solo (m),
// jp = fase do pulo/decolagem 0..1 (jumpPhase), moving = andando.
export function pteroTargets({air=0,vy=0,speed=0,run=0,jp=0,attack=0,dead=0,rest=0,agl=99,moving=0}={}){
if(dead)return{mode:'dead',fold:agl<2?.85:.25,glide:0,flare:0,flap:0,prep:0,legAmp:0};
if(attack)return{mode:air?'attack-air':'attack-ground',fold:air?.15:.9,glide:0,flare:0,flap:air?.7:0,prep:0,legAmp:0};
if(jp>0&&jp<1){ // decolagem: agacha de asas dobradas, desdobra e bate
const unfold=smooth01((jp-.14)/.34);
return{mode:jp<.14?'takeoff-prep':'takeoff',fold:1-unfold,glide:0,flare:0,
flap:unfold,prep:1-smooth01(jp/.2),legAmp:0}}
if(!air)return{mode:rest?'ground-rest':moving?(run||speed>4.2?'ground-run':'ground-walk'):'ground-idle',
fold:1,glide:0,flare:0,flap:0,prep:0,legAmp:moving?1:0};
// no ar: pouso com flare (asas abertas freando, pernas p/ baixo) vem
// antes da planagem; subindo/correndo/lento bate; cruzeiro desce planando
const flare=clamp((7-agl)/7,0,1)*clamp((-vy-1)/3.5,0,1);
if(flare>.45)return{mode:'landing-flare',fold:0,glide:0,flare,flap:.85,prep:0,legAmp:0};
const glide=(!run&&vy<.9&&vy>-2.6&&speed>3.2)?clamp(1-Math.abs(vy+.7)/2.2,0,1):0;
return{mode:glide>.5?'glide':'flap',fold:0,glide,flare,flap:1-glide*.88,prep:0,legAmp:0}}
// fases das nadadeiras do plesiossauro: pares sincronizados (não alterna
// como caminhada) e traseiras defasadas das dianteiras (remada).
export const FLIPPER_BACK_LAG=1.9; // rad de defasagem dianteira->traseira
export const flipperPhase=(pair,phase)=>phase-(pair=='back'?FLIPPER_BACK_LAG:0);
// alvos do plesiossauro: amplitude/frequência pela velocidade (lento
// remada curta e espaçada; rápido remada ampla), pescoço acompanha a
// virada (turn = velocidade angular) e o mergulho/emergir (vy).
export function plesioTargets({speed=0,run=0,vy=0,attack=0,dead=0,rest=0,turn=0,visual=10}={}){
const sp=clamp(speed/9,0,1),sizeK=clamp(10/Math.max(visual,2),.6,1.6);
if(dead)return{mode:'dead',amp:.05,freq:.2,neckYaw:0,neckPitch:.3,bodyPitch:0};
if(attack)return{mode:'attack',amp:.5,freq:.8*sizeK,neckYaw:clamp(turn*.2,-.3,.3),neckPitch:0,bodyPitch:.1};
const amp=rest?.13:.19+.37*sp,freq=(rest?.32:.5+.62*sp)*sizeK;
return{mode:rest?'float':run||speed>5?'swim-fast':speed>.6?'swim-slow':'float',
amp,freq,neckYaw:clamp(turn*.38,-.45,.45),
neckPitch:clamp(-vy*.09,-.4,.4),bodyPitch:clamp(-vy*.07,-.35,.35)}}
// golpe do pescoço (ataque aquático/terrestre): enrola, dispara, recolhe.
// t = fase do clipe de ataque 0..1; devolve -0.5..1.
export function strikeEnv(t){
if(t<=0||t>=1)return 0;
if(t<.24)return-.5*smooth01(t/.24);
if(t<.44)return-.5+1.5*smooth01((t-.24)/.2);
if(t<.6)return 1;
return 1-smooth01((t-.6)/.4)}
// alvos do espinossauro: terra pesada x natação. depth = profundidade da
// água (m); sem depth (null) usa wet como aproximação. swim é alvo 0..1
// aproximado devagar em models.js => transição terra-água suave.
export function spinoTargets({speed=0,run=0,wet=0,depth=null,dead=0,moving=0,visual=13}={}){
const water=depth==null?clamp(wet,0,1):clamp(depth/1.4,0,1);
const swim=dead?0:water*(moving?1:.55),sp=clamp(speed/8.5,0,1);
return{mode:dead?'dead':swim>.6?'swim':swim>.15?'wade':moving?(run?'run':'walk'):'idle',
swim,amp:.15+.2*sp,freq:(.42+.5*sp)*clamp(13/Math.max(visual,3),.6,1.5),
sink:.045*swim,headUp:.2*swim}}
