// Sistema central de áudio do Ilha Bruma — 100% sintetizado (WebAudio), sem arquivos.
// Buses: master → compressor → saída; ambiente / dinossauros / efeitos / interface / música.
// Posicional com PannerNode (HRTF), oclusão simplificada e abafamento por distância.
// Fase 5: vozes com vibrato e formantes móveis, passos em camadas por superfície,
// ambiente mais rico, impactos com peso e música procedural que tensiona no perigo.
import {cfg} from './ui.js';
import {line} from './ai.js';

// Perfil vocal por espécie: [freq base, formante, onda, duração, rugosidade, teto de brilho]
export const VOICE=[
 {f:520,form:1800,wave:'sawtooth',dur:.55,rough:.5,ceil:4200},  // Velociraptor: agudo, áspero
 {f:210,form:900,wave:'triangle',dur:1.4,rough:.15,ceil:2400},  // Parassauro: trombeta oca
 {f:110,form:520,wave:'sawtooth',dur:1.0,rough:.35,ceil:1600},  // Tricerátopo: mugido grave
 {f:65,form:340,wave:'sawtooth',dur:1.6,rough:.7,ceil:1100},    // T-Rex: rugido subgrave
 {f:140,form:640,wave:'triangle',dur:.9,rough:.25,ceil:1800},   // Estegossauro: sopro grave
 {f:48,form:260,wave:'sine',dur:2.2,rough:.1,ceil:800}];       // Apatossauro: infrassom longo
export const surfaceFor=(biome,depth,slope=0)=>
 depth>.12?'agua':biome=='cave'?'caverna':biome=='beach'?'areia':biome=='swamp'?'lama':
 biome=='jungle'||biome=='forest'?'vegetacao':slope>.55?'pedra':'terra';
// perfil puro do passo (testável): cada superfície tem assinatura própria;
// animal maior = som mais grave, longo e pesado; correndo = mais forte e curto
export function footstepProfile(surface,len=4,speed=2){
 const heavy=Math.max(0,Math.min(1,len/11)),run=speed>6;
 const S={agua:[1150,'bandpass',.24],lama:[300,'lowpass',.22],areia:[2600,'highpass',.14],
  vegetacao:[1750,'bandpass',.15],caverna:[720,'bandpass',.13],pedra:[950,'bandpass',.1],
  terra:[430,'lowpass',.15]}[surface]||[430,'lowpass',.15];
 return{f:S[0]*(1.18-heavy*.55),type:S[1],dur:S[2]*(run?.85:1)*(1+heavy*.5),
  peak:(.1+heavy*.42)*(run?1.3:1),heavy,thump:heavy>.4?.35+heavy*.55:0,
  verb:surface=='caverna'?.65:0,splash:surface=='agua'||surface=='lama'}}
// mistura ambiente alvo (0..1 por camada) — pura, testável
export function ambientMix({biome='clearing',day=1,rain=0,wind=.25,cave=0,waterNear=0,falls=0}={}){
 const wooded=biome=='jungle'||biome=='forest'||biome=='river',open=1-cave;
 const dawn=day>.15&&day<.55?1.25:1; // amanhecer/entardecer: coro de pássaros
 return{
  vento:(.12+wind*.75)*open*(wooded?1:.7),
  folhas:wooded?(.25+wind*.6)*open*(1-rain*.6):0,
  chuva:rain*open, trovao:0,
  agua:Math.max(waterNear,biome=='river'?.55:biome=='swamp'?.3:0)*open,
  cachoeira:falls*open,
  caverna:cave, insetos:(day<.15&&(wooded||biome=='swamp')?.7:day>.5&&wooded?.25:0)*(1-rain)*open,
  passaros:day>.35&&wooded?Math.min(1,(1-rain)*.8*dawn):0,
  sapos:biome=='swamp'&&day<.45?.85:0,
  corujas:day<.18&&wooded?(1-rain)*.6:0}}
// perigo para a música (0..1) — puro, testável: predador caçando/atacando perto
// de mim (ou mirando em mim) tensiona; longe ou pastando, não.
export function dangerLevel(list,me){
 let d=0;if(!me)return 0;
 for(const[,e]of list||[]){if(!e||e.h<=0||!e.s)continue;
  const w={Attacking:1,Chasing:.85,Stalking:.6,Alert:.3}[e.s]||0;if(!w)continue;
  const pred=e.k==0||e.k==3;if(!pred&&e.s!='Attacking')continue; // herbívoro só atacando
  const dist=Math.hypot(e.x-me.x,e.z-me.z);
  let v=w*Math.max(0,1-dist/75);
  if(e.to&&Math.hypot(e.to.x-me.x,e.to.z-me.z)<8)v=Math.max(v,w*.9); // alvo sou eu
  d=Math.max(d,v)}
 return Math.min(1,d)}
// música: pentatônica de Ré maior (calma) + progressão de acordes suaves
export const MUSIC={scale:[293.66,329.63,369.99,440,493.88,587.33,659.25],
 chords:[146.83,123.47,98,110], // Ré, Si menor, Sol, Lá (fundamentais)
 pulse:d=>1.15-.6*Math.max(0,Math.min(1,d))}; // intervalo do pulso de tensão

let au,bus={},noiseBuf,loops={},reverb,seen=new Map(),chirpT=0,callT=6,breathT=0,lastBolt=null,worldRef=null,voices=0;
let danger=0,noteT=3,padT=1,pulseT=0,noteIdx=3,chordIdx=0;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export function setVolumes(){if(!au)return;const sq=v=>Math.max(0,Math.min(1,v??0))**2;
 bus.master.gain.value=sq(cfg.vol);bus.amb.gain.value=sq(cfg.volAmb);bus.dino.gain.value=sq(cfg.volDino);
 bus.fx.gain.value=sq(cfg.volFx);bus.ui.gain.value=sq(cfg.volUi);
 if(bus.music)bus.music.gain.value=sq(cfg.volMusic??.55)}
export const volume=setVolumes; // compatível com o ui.js antigo
export function initAudio(ctx){if(au)return;au=ctx;
 const comp=au.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=8;
 comp.attack.value=.004;comp.release.value=.24;comp.connect(au.destination);
 bus.master=au.createGain();bus.master.connect(comp);
 for(const n of['amb','dino','fx','ui','music']){bus[n]=au.createGain();bus[n].connect(bus.master)}
 setVolumes();
 noiseBuf=au.createBuffer(1,au.sampleRate*2,au.sampleRate);const d=noiseBuf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 // reverberação de caverna: impulso gerado (ruído decaindo)
 reverb=au.createConvolver();const ir=au.createBuffer(2,au.sampleRate*1.8,au.sampleRate);
 for(let c=0;c<2;c++){const ch=ir.getChannelData(c);for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/ch.length,2.6)}
 reverb.buffer=ir;const rg=au.createGain();rg.gain.value=.5;reverb.connect(rg).connect(bus.amb);
 const loop=(type,f,q=0.7)=>{const s=au.createBufferSource(),fl=au.createBiquadFilter(),g=au.createGain();
  s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;
  s.connect(fl).connect(g).connect(bus.amb);s.start();return{g,fl}};
 loops.vento=loop('lowpass',420);loops.folhas=loop('bandpass',2600,.4);loops.chuva=loop('highpass',1600);
 loops.agua=loop('bandpass',750,.5);loops.cachoeira=loop('lowpass',900);
 loops.caverna=loop('lowpass',220);loops.caverna.g.connect(reverb);
 // LFO do vento nas copas + rajadas lentas no volume das folhas
 const lfo=au.createOscillator(),lg=au.createGain();lfo.frequency.value=.07;lg.gain.value=140;
 lfo.connect(lg).connect(loops.vento.fl.frequency);lfo.start();
 const lfo2=au.createOscillator(),lg2=au.createGain();lfo2.frequency.value=.045;lg2.gain.value=.012;
 lfo2.connect(lg2).connect(loops.folhas.g.gain);lfo2.start();
 // iPhone: retomar o contexto ao voltar para o app (o gesto continua valendo)
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',
  ()=>{if(!document.hidden&&au.state=='suspended')au.resume().catch(()=>{})})}
function out(busName,pos,me,occluded=false){ // destino posicional ou direto
 if(!pos||!me)return bus[busName];
 const p=au.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';
 p.refDistance=9;p.maxDistance=260;p.rolloffFactor=1;
 p.positionX.value=pos.x;p.positionY.value=(worldRef?.H(pos.x,pos.z)??0)+2;p.positionZ.value=pos.z;
 // abafamento: longe perde o agudo; atrás de tronco/morro, mais ainda
 const dist=Math.hypot(pos.x-me.x,pos.z-me.z);
 const cut=occluded?520:dist>25?Math.max(700,5200-dist*22):0;
 if(cut){const f=au.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;
  p.connect(f).connect(bus[busName])}
 else p.connect(bus[busName]);
 return p}
const occluded=(me,pos)=>!!(worldRef&&me&&pos&&Math.hypot(pos.x-me.x,pos.z-me.z)>12&&!line(worldRef,me,pos));
function env(g,t,peak,dur,attack=.03){g.gain.setValueAtTime(.0001,t);
 g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
function noiseHit({f=800,type='lowpass',q=.7,dur=.15,peak=.3,busName='fx',pos=null,me=null,delay=0,verb=0,f1=null}){
 if(!au||peak<.004)return;const t=au.currentTime+delay,s=au.createBufferSource(),fl=au.createBiquadFilter(),g=au.createGain();
 s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f*rnd(.9,1.1),t);
 if(f1)fl.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);
 fl.Q.value=q;
 env(g,t,peak*rnd(.85,1.1),dur,.012);s.connect(fl).connect(g);
 const dest=out(busName,pos,me,occluded(me,pos));g.connect(dest);
 if(verb){const vg=au.createGain();vg.gain.value=verb;g.connect(vg).connect(reverb)}
 s.start(t,rnd(1.5));s.stop(t+dur+.05)}
function tone({f0,f1=f0,dur=.3,peak=.1,type='sine',busName='amb',pos=null,me=null,delay=0,verb=0,attack=null}){
 if(!au||peak<.003)return;const t=au.currentTime+delay,o=au.createOscillator(),g=au.createGain();
 o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 env(g,t,peak,dur,attack??dur*.25);o.connect(g);g.connect(out(busName,pos,me,occluded(me,pos)));
 if(verb){const vg=au.createGain();vg.gain.value=verb;g.connect(vg).connect(reverb)}
 o.start(t);o.stop(t+dur+.05)}
// vocalização por espécie e intenção — formantes móveis + vibrato + sopro,
// variação a cada chamada, teto de brilho por espécie (sem estridência no celular)
export function voice(k,kind,pos=null,me=null,peak=.5){
 if(!au||au.state!='running'||voices>=8)return;voices++;setTimeout(()=>voices--,1800);
 const v=VOICE[k]||VOICE[0],t=au.currentTime;
 const P={curta:[1,.8,.6],longa:[.95,.75,1.7],alerta:[1.35,1.1,.5],dor:[1.5,.7,.45],
  ameaca:[.8,.6,1.2],chamada:[1,.85,1.5],respiracao:[.6,.5,.9],comer:[.7,.55,.35],
  descanso:[.55,.45,1.3]}[kind]||[1,.8,.8];
 const dur=v.dur*P[2]*rnd(.88,1.15),f0=v.f*P[0]*rnd(.93,1.07);
 const dest=out('dino',pos,me,occluded(me,pos)),g=au.createGain(),ceil=au.createBiquadFilter();
 ceil.type='lowpass';ceil.frequency.value=v.ceil*(kind=='alerta'||kind=='dor'?1.3:1);
 env(g,t,peak,dur,Math.min(.28,dur*.32));g.connect(ceil).connect(dest);
 if(pos&&worldRef?.caveAt(pos.x,pos.z)){const vg=au.createGain();vg.gain.value=.45;g.connect(vg).connect(reverb)}
 // vibrato da garganta (mais forte no rugido/chamada, quase nada no sopro)
 const vib=au.createOscillator(),vg2=au.createGain();
 vib.frequency.value=rnd(4.5,6.5);vg2.gain.value=f0*(kind=='ameaca'||kind=='chamada'?.05:.02);
 vib.connect(vg2);vib.start(t);vib.stop(t+dur+.05);
 for(const[mult,amp]of[[1,1],[2,.42],[3.01,.18],[4.02,.07]]){
  const o=au.createOscillator(),og=au.createGain(),fl=au.createBiquadFilter();
  o.type=v.wave;o.frequency.setValueAtTime(f0*mult,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(24,f0*P[1]*mult),t+dur);
  vg2.connect(o.frequency);
  fl.type='bandpass';fl.Q.value=1.05;
  const fm=v.form*(kind=='alerta'||kind=='dor'?1.35:1)*rnd(.94,1.06);
  fl.frequency.setValueAtTime(fm*1.15,t);
  fl.frequency.exponentialRampToValueAtTime(fm*.8,t+dur); // formante "fecha" no fim
  og.gain.value=amp;o.connect(fl).connect(og).connect(g);o.start(t);o.stop(t+dur+.05)}
 // sopro/rugosidade da garganta, com entrada e saída próprias
 noiseHit({f:v.form*1.6,type:'bandpass',q:.6,dur,peak:peak*v.rough*.75,busName:'dino',pos,me});
 if(kind=='ameaca'||kind=='chamada'||kind=='longa')
  tone({f0:f0/2,f1:f0/2*P[1],dur,peak:peak*.95,type:'sine',busName:'dino',pos,me});
 if(kind=='respiracao'||kind=='descanso')
  noiseHit({f:420,type:'bandpass',q:.5,dur:dur*.8,peak:peak*.5,busName:'dino',pos,me,delay:dur*.15})}
export const call=(k,pos,me)=>voice(k,'chamada',pos,me,.55);
export function uiSound(kind='click'){if(!au)return;
if(kind=='win'){[587.33,739.99,880,1174.66].forEach((f,i)=>tone({f0:f,f1:f,dur:.34,peak:.14,type:'triangle',busName:'ui',delay:i*.11}));return}
 tone({f0:kind=='ok'?880:620,f1:kind=='ok'?1170:520,dur:.09,peak:.12,type:'triangle',busName:'ui'})}
function thunder(near=1){if(!au)return;const t=au.currentTime+.35+rnd(1.1);
 noiseHit({f:520,type:'lowpass',dur:3.4,peak:.75*near,busName:'amb',delay:t-au.currentTime});
 noiseHit({f:180,type:'lowpass',dur:2.2,peak:.5*near,busName:'amb',delay:t-au.currentTime+.25});
 noiseHit({f:2400,type:'highpass',dur:.5,peak:.18*near,busName:'amb',delay:t-au.currentTime})}
function footstep(surface,len,speed,pos,me){
 const p=footstepProfile(surface,len,speed);
 noiseHit({f:p.f,type:p.type,dur:p.dur,peak:p.peak,busName:'fx',pos,me,verb:p.verb});
 if(p.thump)noiseHit({f:64,type:'lowpass',dur:.24,peak:p.peak*p.thump,busName:'fx',pos,me});
 if(p.splash)noiseHit({f:1500,type:'bandpass',q:.5,dur:.16,peak:p.peak*.55,busName:'fx',pos,me,delay:.03});
 if(surface=='vegetacao')noiseHit({f:3200,type:'highpass',dur:.09,peak:p.peak*.4,busName:'fx',pos,me,delay:.02});
 if(surface=='pedra')noiseHit({f:2100,type:'bandpass',q:2.2,dur:.06,peak:p.peak*.5,busName:'fx',pos,me,delay:.015})}
function ambienceEvents(mix,biome,dt){
 if((chirpT-=dt)>0)return;chirpT=rnd(1.1,4.2);
 if(mix.passaros>0&&Math.random()<mix.passaros){ // três "espécies" de canto
  const kind=Math.random(),f=rnd(1700,3300);
  if(kind<.45){const n=2+(Math.random()*3|0); // trinados curtos subindo
   for(let i=0;i<n;i++)tone({f0:f,f1:f*rnd(1.15,1.5),dur:.1,peak:.032,delay:i*.15})}
  else if(kind<.8){for(let i=0;i<3;i++) // assobio de duas notas
   tone({f0:f*.8,f1:f*1.05,dur:.16,peak:.03,delay:i*.34,attack:.05})}
  else tone({f0:f*1.2,f1:f*.7,dur:.4,peak:.028,attack:.08})} // chamado longo descendo
 if(mix.corujas>0&&Math.random()<mix.corujas*.5){ // coruja: dois pios graves
  tone({f0:390,f1:340,dur:.28,peak:.05,attack:.07});
  tone({f0:365,f1:315,dur:.4,peak:.055,delay:.45,attack:.07})}
 if(mix.insetos>0&&Math.random()<mix.insetos)for(let i=0;i<6;i++)
  tone({f0:rnd(4100,4600),f1:4050,dur:.045,peak:.013,delay:i*.075});
 if(mix.sapos>0&&Math.random()<mix.sapos)for(let i=0;i<3;i++)
  tone({f0:185,f1:118,dur:.13,peak:.065,type:'square',delay:i*.19});
 if(mix.caverna>.4&&Math.random()<.7)tone({f0:rnd(1300,2000),f1:520,dur:.16,peak:.05,verb:.8});
 if(biome=='beach'&&Math.random()<.6)noiseHit({f:600,type:'bandpass',dur:1.5,peak:.05,busName:'amb',f1:380});
 if(mix.folhas>.45&&Math.random()<.35) // rajada nas copas
  noiseHit({f:2400,type:'bandpass',q:.4,dur:1.1,peak:.03,busName:'amb',f1:1500})}
// música procedural: notas espaçadas + colchão de acordes; no perigo, pulso
// grave e corda tensa entram e a melodia recua. Só agenda notas (CPU mínima).
function pluck(f,peak,dur=2.6){if(!au)return;const t=au.currentTime;
 for(const[mult,amp,type]of[[1,1,'triangle'],[2,.28,'sine']]){
  const o=au.createOscillator(),g=au.createGain(),fl=au.createBiquadFilter();
  o.type=type;o.frequency.value=f*mult;fl.type='lowpass';fl.frequency.value=1900;
  env(g,t,peak*amp,dur,.015);o.connect(fl).connect(g).connect(bus.music);
  o.start(t);o.stop(t+dur+.05)}}
function pad(root,peak){if(!au)return;const t=au.currentTime,dur=9;
 for(const mult of[1,1.5,2]){const o=au.createOscillator(),g=au.createGain(),fl=au.createBiquadFilter();
  o.type='triangle';o.frequency.value=root*mult*rnd(.998,1.002);
  fl.type='lowpass';fl.frequency.value=850;
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*(mult==1?1:.55)),t+2.2);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(fl).connect(g).connect(bus.music);o.start(t);o.stop(t+dur+.05)}}
function music(dt){
 // perigo suavizado: sobe rápido, relaxa devagar (sem piscar a cada quadro)
 danger+=(dangerTarget-danger)*(dangerTarget>danger?Math.min(1,dt*2.2):Math.min(1,dt*.35));
 if((padT-=dt)<=0){padT=rnd(8.5,12);pad(MUSIC.chords[chordIdx++%4],.02*(1-danger*.55))}
 if((noteT-=dt)<=0){noteT=rnd(2.1,4.6)*(1+danger*1.6);
  if(danger<.62&&Math.random()<.88){ // passeio aleatório pela escala, sem loop
   noteIdx=Math.max(0,Math.min(MUSIC.scale.length-1,noteIdx+[-2,-1,-1,1,1,2][Math.random()*6|0]));
   pluck(MUSIC.scale[noteIdx],.045*(1-danger*.65))}}
 if(danger>.22&&(pulseT-=dt)<=0){pulseT=MUSIC.pulse(danger);
  tone({f0:60,f1:41,dur:.34,peak:.13*danger,type:'sine',busName:'music',attack:.012});
  if(danger>.5&&Math.random()<.6) // corda tensa: segunda menor tremulando
   tone({f0:Math.random()<.5?220:233.08,f1:218,dur:.85,peak:.016*danger,type:'sawtooth',busName:'music',attack:.3})}}
let dangerTarget=0;
// chamada a cada quadro pelo game.js; env={biome,time,rain,wind,bolt,cave,meId}
export function sfx(dt,list,me,yaw,world,stamina,env={}){
 if(!au||au.state!='running')return;worldRef=world;
 const L=au.listener,fx=Math.sin(yaw),fz=Math.cos(yaw),my=world.H(me.x,me.z)+2;
 if(L.positionX){L.positionX.value=me.x;L.positionY.value=my;L.positionZ.value=me.z;
  L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}
 const day=env.day??.8,cave=env.cave??(world.caveAt(me.x,me.z)?1:0);
 let waterNear=0;for(const r of[3,9,18])for(let a=0;a<6.28;a+=1.57)
  if(world.depth(me.x+Math.sin(a)*r,me.z+Math.cos(a)*r)>.05)waterNear=Math.max(waterNear,1-r/24);
 const falls=Math.max(0,1-Math.hypot(me.x+140,me.z+120)/170);
 const mix=ambientMix({biome:env.biome,day,rain:env.rain||0,wind:env.wind??.25,cave,waterNear,falls});
 const t=au.currentTime,gain=(loop,v)=>loop.g.gain.setTargetAtTime(v,t,.6);
 gain(loops.vento,mix.vento*.16);gain(loops.folhas,mix.folhas*.05);gain(loops.chuva,mix.chuva*.14);
 gain(loops.agua,mix.agua*.11);gain(loops.cachoeira,mix.cachoeira*.3);gain(loops.caverna,mix.caverna*.1);
 ambienceEvents(mix,env.biome,dt);
 if(env.bolt!==undefined){if(lastBolt!==null&&env.bolt>lastBolt)thunder(1-cave*.7);lastBolt=env.bolt}
 dangerTarget=dangerLevel(list,me);music(dt);
 // eventos das entidades (jogadores + animais), por diferença de estado sincronizado
 for(const[id,e,len]of list){const s=seen.get(id)||{x:e.x,z:e.z,walk:0,eat:0,ac:e.ac,h:e.h,call:e.call||0,st:e.s,restT:rnd(4,9),jc:e.jc||0,jump:e.jump||0};
  seen.set(id,s);const d=Math.hypot(e.x-me.x,e.z-me.z),m=Math.hypot(e.x-s.x,e.z-s.z),speed=dt>0?m/dt:0;
  const surf=()=>surfaceFor(world.biome(e.x,e.z),world.depth(e.x,e.z),world.slope?.(e.x,e.z));
  if(m<8&&e.h>0&&(s.walk+=m)>len*.42){s.walk=0;
   if(d<90&&!(e.jump>0))footstep(surf(),len,speed,e,me)}
  // pulo: impulso (sopro) e pouso (peso por tamanho, respingo se molhado)
  if((e.jc||0)!==s.jc&&d<80)noiseHit({f:900,type:'bandpass',q:.6,dur:.22,peak:.1,busName:'fx',pos:e,me,f1:1600});
  if(s.jump>0&&!(e.jump>0)&&e.h>0&&d<90){const heavy=Math.min(1,len/11),sf=surf();
   noiseHit({f:sf=='agua'||sf=='lama'?1100:340,type:'lowpass',dur:.26,peak:.16+heavy*.4,busName:'fx',pos:e,me,verb:sf=='caverna'?.6:0});
   if(sf=='agua'||sf=='lama')noiseHit({f:1600,type:'bandpass',dur:.2,peak:.2,busName:'fx',pos:e,me,delay:.03})}
  if(e.ac!==s.ac&&d<110){ // mordida: estalo + impacto + rasgo
   noiseHit({f:1500,type:'bandpass',q:1.4,dur:.09,peak:.42,busName:'fx',pos:e,me,f1:600});
   noiseHit({f:220,type:'lowpass',dur:.22,peak:.38,busName:'fx',pos:e,me});
   noiseHit({f:2600,type:'highpass',dur:.16,peak:.14,busName:'fx',pos:e,me,delay:.05});
   if(Math.random()<.6)voice(e.k,'ameaca',e,me,.4)}
  if(e.h<s.h-3&&e.h>0&&d<130){voice(e.k,'dor',e,me,.45);
   if(id===env.meId)noiseHit({f:130,type:'lowpass',dur:.3,peak:.35,busName:'fx'})} // dano em mim: baque
  if(s.h>0&&e.h<=0&&d<160){voice(e.k,'dor',e,me,.6); // queda e morte
   noiseHit({f:74,type:'lowpass',dur:.8,peak:.62,busName:'fx',pos:e,me});
   noiseHit({f:500,type:'bandpass',dur:.4,peak:.2,busName:'fx',pos:e,me,delay:.08})}
  if((e.call||0)>s.call&&d<220)voice(e.k,'chamada',e,me,.55);
  if(e.s&&e.s!==s.st&&d<150){if(e.s=='Alert')voice(e.k,'alerta',e,me,.4);
   else if(e.s=='Chasing'||e.s=='Attacking')voice(e.k,'ameaca',e,me,.45);
   else if(e.s=='Fleeing'&&Math.random()<.5)voice(e.k,'alerta',e,me,.35)}
  if(e.act>0&&(e.kind=='eat'||e.kind=='drink')&&(s.eat-=dt)<=0){s.eat=rnd(.35,.55);
   if(d<70){if(e.kind=='drink'){ // gole: bolha descendo + respingo
     tone({f0:640,f1:240,dur:.16,peak:.09,busName:'fx',pos:e,me,attack:.02});
     noiseHit({f:1400,type:'bandpass',dur:.1,peak:.1,busName:'fx',pos:e,me,delay:.04})}
    else{ // mastigar/rasgar carcaça ou arbusto
     noiseHit({f:1250,type:'bandpass',q:.8,dur:.11,peak:.22,busName:'fx',pos:e,me,f1:700});
     if(Math.random()<.4)noiseHit({f:280,type:'lowpass',dur:.14,peak:.16,busName:'fx',pos:e,me,delay:.05})}
    if(Math.random()<.3)voice(e.k,'comer',e,me,.18)}}
  if((e.rest||e.s=='Resting')&&e.h>0&&d<60&&(s.restT-=dt)<=0){s.restT=rnd(5,10);voice(e.k,'descanso',e,me,.16)}
  s.x=e.x;s.z=e.z;s.ac=e.ac;s.h=e.h;s.call=e.call||0;s.st=e.s;s.jc=e.jc||0;s.jump=e.jump||0}
 // comunicação distante: um animal por vez, sem spam
 if((callT-=dt)<=0){callT=rnd(7,16);const far=list.filter(([,e])=>e.h>0&&e.g===undefined&&
   Math.hypot(e.x-me.x,e.z-me.z)>35&&Math.hypot(e.x-me.x,e.z-me.z)<190);
  if(far.length){const[,e]=far[Math.random()*far.length|0];voice(e.k,Math.random()<.5?'curta':'longa',e,me,.4)}}
 // respiração do jogador cansado
 if(stamina<30&&(breathT-=dt)<=0){breathT=1.1;noiseHit({f:560,type:'bandpass',q:.5,dur:.45,peak:.09,busName:'fx'})}}
