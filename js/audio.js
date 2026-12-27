// Sistema central de áudio do Ilha Bruma — 100% sintetizado (WebAudio), sem arquivos.
// Buses: master → compressor → saída; ambiente / dinossauros / efeitos / interface.
// Posicional com PannerNode (HRTF), oclusão simplificada por linha de visão (ai.line).
import {cfg} from './ui.js';
import {line} from './ai.js';

// Perfil vocal por espécie: [freq base, formante, tipo de onda, duração base, rugosidade]
export const VOICE=[
 {f:520,form:1800,wave:'sawtooth',dur:.55,rough:.5},   // Velociraptor: agudo, áspero
 {f:210,form:900,wave:'triangle',dur:1.4,rough:.15},   // Parassauro: trombeta oca
 {f:110,form:520,wave:'sawtooth',dur:1.0,rough:.35},   // Tricerátopo: mugido grave
 {f:65,form:340,wave:'sawtooth',dur:1.6,rough:.7},     // T-Rex: rugido subgrave
 {f:140,form:640,wave:'triangle',dur:.9,rough:.25},    // Estegossauro: sopro grave
 {f:48,form:260,wave:'sine',dur:2.2,rough:.1}];        // Apatossauro: infrassom longo
export const surfaceFor=(biome,depth,slope=0)=>
 depth>.12?'agua':biome=='cave'?'caverna':biome=='beach'?'areia':biome=='swamp'?'lama':
 biome=='jungle'||biome=='forest'?'vegetacao':slope>.55?'pedra':'terra';
// mistura ambiente alvo (0..1 por camada) — pura, testável
export function ambientMix({biome='clearing',day=1,rain=0,wind=.25,cave=0,waterNear=0,falls=0}={}){
 const wooded=biome=='jungle'||biome=='forest'||biome=='river',open=1-cave;
 return{
  vento:(.12+wind*.75)*open*(wooded?1:.7),
  folhas:wooded?(.25+wind*.6)*open*(1-rain*.6):0,
  chuva:rain*open, trovao:0,
  agua:Math.max(waterNear,biome=='river'?.55:biome=='swamp'?.3:0)*open,
  cachoeira:falls*open,
  caverna:cave, insetos:(day<.15&&(wooded||biome=='swamp')?.7:day>.5&&wooded?.25:0)*(1-rain)*open,
  passaros:day>.4&&wooded?(1-rain)*.8:0, sapos:biome=='swamp'&&day<.4?.8:0}}

let au,bus={},noiseBuf,loops={},reverb,seen=new Map(),chirpT=0,callT=6,breathT=0,lastBolt=null,worldRef=null,voices=0;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export function setVolumes(){if(!au)return;const sq=v=>Math.max(0,Math.min(1,v??0))**2;
 bus.master.gain.value=sq(cfg.vol);bus.amb.gain.value=sq(cfg.volAmb);bus.dino.gain.value=sq(cfg.volDino);
 bus.fx.gain.value=sq(cfg.volFx);bus.ui.gain.value=sq(cfg.volUi)}
export const volume=setVolumes; // compatível com o ui.js antigo
export function initAudio(ctx){if(au)return;au=ctx;
 const comp=au.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=8;comp.connect(au.destination);
 bus.master=au.createGain();bus.master.connect(comp);
 for(const n of['amb','dino','fx','ui']){bus[n]=au.createGain();bus[n].connect(bus.master)}
 setVolumes();
 noiseBuf=au.createBuffer(1,au.sampleRate*2,au.sampleRate);const d=noiseBuf.getChannelData(0);
 let last=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;d[i]=w;last=w}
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
 // LFO do vento nas copas
 const lfo=au.createOscillator(),lg=au.createGain();lfo.frequency.value=.07;lg.gain.value=140;
 lfo.connect(lg).connect(loops.vento.fl.frequency);lfo.start()}
function out(busName,pos,me,occluded=false){ // destino posicional ou direto
 if(!pos||!me)return bus[busName];
 const p=au.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';
 p.refDistance=9;p.maxDistance=260;p.rolloffFactor=1;
 p.positionX.value=pos.x;p.positionY.value=(worldRef?.H(pos.x,pos.z)??0)+2;p.positionZ.value=pos.z;
 if(occluded){const f=au.createBiquadFilter();f.type='lowpass';f.frequency.value=650;p.connect(f).connect(bus[busName])}
 else p.connect(bus[busName]);
 return p}
const occluded=(me,pos)=>!!(worldRef&&me&&pos&&Math.hypot(pos.x-me.x,pos.z-me.z)>12&&!line(worldRef,me,pos));
function env(g,t,peak,dur,attack=.03){g.gain.setValueAtTime(.0001,t);
 g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
function noiseHit({f=800,type='lowpass',q=.7,dur=.15,peak=.3,busName='fx',pos=null,me=null,delay=0,verb=0}){
 if(!au||peak<.004)return;const t=au.currentTime+delay,s=au.createBufferSource(),fl=au.createBiquadFilter(),g=au.createGain();
 s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.value=f*rnd(.9,1.1);fl.Q.value=q;
 env(g,t,peak*rnd(.85,1.1),dur,.012);s.connect(fl).connect(g);
 const dest=out(busName,pos,me,occluded(me,pos));g.connect(dest);
 if(verb){const vg=au.createGain();vg.gain.value=verb;g.connect(vg).connect(reverb)}
 s.start(t,rnd(1.5));s.stop(t+dur+.05)}
function tone({f0,f1=f0,dur=.3,peak=.1,type='sine',busName='amb',pos=null,me=null,delay=0,verb=0}){
 if(!au||peak<.003)return;const t=au.currentTime+delay,o=au.createOscillator(),g=au.createGain();
 o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 env(g,t,peak,dur,dur*.25);o.connect(g);g.connect(out(busName,pos,me,occluded(me,pos)));
 if(verb){const vg=au.createGain();vg.gain.value=verb;g.connect(vg).connect(reverb)}
 o.start(t);o.stop(t+dur+.05)}
// vocalização por espécie e intenção — formantes + rugosidade, nunca o mesmo som p/ todos
export function voice(k,kind,pos=null,me=null,peak=.5){
 if(!au||au.state!='running'||voices>=8)return;voices++;setTimeout(()=>voices--,1800);const v=VOICE[k]||VOICE[0],t=au.currentTime;
 const P={curta:[1,.8,.6],longa:[.95,.75,1.7],alerta:[1.35,1.1,.5],dor:[1.5,.7,.45],
  ameaca:[.8,.6,1.2],chamada:[1,.85,1.5],respiracao:[.6,.5,.9],comer:[.7,.55,.35],descanso:[.55,.45,1.3]}[kind]||[1,.8,.8];
 const dur=v.dur*P[2]*rnd(.9,1.12),f0=v.f*P[0]*rnd(.94,1.06);
 const dest=out('dino',pos,me,occluded(me,pos)),g=au.createGain();
 env(g,t,peak,dur,Math.min(.25,dur*.3));g.connect(dest);
 if(pos&&worldRef?.caveAt(pos.x,pos.z)){const vg=au.createGain();vg.gain.value=.45;g.connect(vg).connect(reverb)}
 for(const[mult,amp]of[[1,1],[2,.45],[3.01,.2]]){const o=au.createOscillator(),og=au.createGain(),fl=au.createBiquadFilter();
  o.type=v.wave;o.frequency.setValueAtTime(f0*mult,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(24,f0*P[1]*mult),t+dur);
  fl.type='bandpass';fl.frequency.value=v.form*(kind=='alerta'||kind=='dor'?1.35:1);fl.Q.value=1.1;
  og.gain.value=amp;o.connect(fl).connect(og).connect(g);o.start(t);o.stop(t+dur+.05)}
 // sopro/rugosidade da garganta
 noiseHit({f:v.form*1.6,type:'bandpass',q:.6,dur,peak:peak*v.rough*.8,busName:'dino',pos,me});
 if(kind=='ameaca'||kind=='chamada')tone({f0:f0/2,f1:f0/2*P[1],dur,peak:peak*.9,type:'sine',busName:'dino',pos,me})}
export const call=(k,pos,me)=>voice(k,'chamada',pos,me,.55);
export function uiSound(kind='click'){if(!au)return;
 tone({f0:kind=='ok'?880:620,f1:kind=='ok'?1170:520,dur:.09,peak:.12,type:'triangle',busName:'ui'})}
function thunder(near=1){if(!au)return;const t=au.currentTime+.35+rnd(1.1);
 noiseHit({f:520,type:'lowpass',dur:3.4,peak:.75*near,busName:'amb',delay:t-au.currentTime});
 noiseHit({f:180,type:'lowpass',dur:2.2,peak:.5*near,busName:'amb',delay:t-au.currentTime+.25})}
function footstep(surface,len,speed,pos,me){
 const heavy=Math.min(1,len/11),run=speed>6?1.25:1,peak=(.12+heavy*.4)*run;
 const S={agua:[1100,'bandpass',.22],lama:[320,'lowpass',.2],areia:[2400,'highpass',.13],
  vegetacao:[1700,'bandpass',.14],caverna:[700,'bandpass',.12],pedra:[900,'bandpass',.1],terra:[420,'lowpass',.14]}[surface]||[420,'lowpass',.14];
 noiseHit({f:S[0]*(1.15-heavy*.5),type:S[1],dur:S[2],peak,busName:'fx',pos,me,verb:surface=='caverna'?.6:0});
 if(heavy>.55)noiseHit({f:70,type:'lowpass',dur:.22,peak:peak*.8,busName:'fx',pos,me})}
function ambienceEvents(mix,biome,dt){
 if((chirpT-=dt)>0)return;chirpT=rnd(1.2,4.5);
 if(mix.passaros>0&&Math.random()<mix.passaros){const f=rnd(1600,3400),n=2+(Math.random()*3|0);
  for(let i=0;i<n;i++)tone({f0:f,f1:f*rnd(1.15,1.5),dur:.1,peak:.035,delay:i*.15})}
 if(mix.insetos>0&&Math.random()<mix.insetos)for(let i=0;i<5;i++)
  tone({f0:4300,f1:4150,dur:.05,peak:.016,delay:i*.08});
 if(mix.sapos>0&&Math.random()<mix.sapos)for(let i=0;i<3;i++)
  tone({f0:185,f1:118,dur:.13,peak:.07,type:'square',delay:i*.19});
 if(mix.caverna>.4&&Math.random()<.7)tone({f0:rnd(1300,2000),f1:520,dur:.16,peak:.05,verb:.8});
 if(biome=='beach'&&Math.random()<.6)noiseHit({f:600,type:'bandpass',dur:1.4,peak:.05,busName:'amb'})}
// chamada a cada quadro pelo game.js; env={biome,time,rain,wind,bolt,cave}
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
 // eventos das entidades (jogadores + animais), por diferença de estado sincronizado
 for(const[id,e,len]of list){const s=seen.get(id)||{x:e.x,z:e.z,walk:0,eat:0,ac:e.ac,h:e.h,call:e.call||0,st:e.s,restT:rnd(4,9)};
  seen.set(id,s);const d=Math.hypot(e.x-me.x,e.z-me.z),m=Math.hypot(e.x-s.x,e.z-s.z),speed=dt>0?m/dt:0;
  if(m<8&&e.h>0&&(s.walk+=m)>len*.42){s.walk=0;
   if(d<90)footstep(surfaceFor(world.biome(e.x,e.z),world.depth(e.x,e.z),world.slope?.(e.x,e.z)),len,speed,e,me)}
  if(e.ac!==s.ac&&d<110){noiseHit({f:950,type:'bandpass',dur:.13,peak:.4,busName:'fx',pos:e,me}); // mordida
   noiseHit({f:240,type:'lowpass',dur:.2,peak:.35,busName:'fx',pos:e,me}); // impacto
   if(Math.random()<.6)voice(e.k,'ameaca',e,me,.4)}
  if(e.h<s.h-3&&e.h>0&&d<130)voice(e.k,'dor',e,me,.45);
  if(s.h>0&&e.h<=0&&d<160){voice(e.k,'dor',e,me,.6); // queda e morte
   noiseHit({f:80,type:'lowpass',dur:.7,peak:.6,busName:'fx',pos:e,me})}
  if((e.call||0)>s.call&&d<220)voice(e.k,'chamada',e,me,.55);
  if(e.s&&e.s!==s.st&&d<150){if(e.s=='Alert')voice(e.k,'alerta',e,me,.4);
   else if(e.s=='Chasing'||e.s=='Attacking')voice(e.k,'ameaca',e,me,.45);
   else if(e.s=='Fleeing'&&Math.random()<.5)voice(e.k,'alerta',e,me,.35)}
  if(e.act>0&&(e.kind=='eat'||e.kind=='drink')&&(s.eat-=dt)<=0){s.eat=rnd(.35,.55);
   if(d<70){noiseHit({f:e.kind=='drink'?520:1500,type:'bandpass',dur:.1,peak:.22,busName:'fx',pos:e,me});
    if(Math.random()<.3)voice(e.k,'comer',e,me,.18)}}
  if((e.rest||e.s=='Resting')&&e.h>0&&d<60&&(s.restT-=dt)<=0){s.restT=rnd(5,10);voice(e.k,'descanso',e,me,.16)}
  s.x=e.x;s.z=e.z;s.ac=e.ac;s.h=e.h;s.call=e.call||0;s.st=e.s}
 // comunicação distante: um animal por vez, sem spam
 if((callT-=dt)<=0){callT=rnd(7,16);const far=list.filter(([,e])=>e.h>0&&e.g===undefined&&
   Math.hypot(e.x-me.x,e.z-me.z)>35&&Math.hypot(e.x-me.x,e.z-me.z)<190);
  if(far.length){const[,e]=far[Math.random()*far.length|0];voice(e.k,Math.random()<.5?'curta':'longa',e,me,.4)}}
 // respiração do jogador cansado
 if(stamina<30&&(breathT-=dt)<=0){breathT=1.1;noiseHit({f:560,type:'bandpass',q:.5,dur:.45,peak:.09,busName:'fx'})}}
