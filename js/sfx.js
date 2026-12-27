// sons sintetizados no aparelho (sem arquivos nem licenças)
import {cfg} from './ui.js';
let au,master,noise,water,wt=0,bt=0;const seen=new Map();
export const volume=()=>{if(master)master.gain.value=cfg.vol};
export function initAudio(ctx){au=ctx;master=au.createGain();master.connect(au.destination);Object.defineProperty(au,'destination',{value:master});volume();
noise=au.createBuffer(1,au.sampleRate,au.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
water=au.createGain();water.gain.value=0;play('bandpass',650,water).loop=true}
function play(type,f,out){const s=au.createBufferSource(),fl=au.createBiquadFilter();s.buffer=noise;fl.type=type;fl.frequency.value=f;s.connect(fl).connect(out).connect(master);s.start();return s}
function burst(f,dur,vol,pan=0,type='lowpass'){if(vol<.01)return;const g=au.createGain(),t=au.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
let out=g;if(au.createStereoPanner){const p=au.createStereoPanner();p.pan.value=pan;g.connect(p);const s=au.createBufferSource(),fl=au.createBiquadFilter();s.buffer=noise;fl.type=type;fl.frequency.value=f;s.connect(fl).connect(g);p.connect(master);s.start(t,Math.random()*.5,dur);return}
play(type,f,out).stop(t+dur)}
export function sfx(dt,list,me,yaw,world,stamina){if(!au||au.state!='running')return;
for(const[id,e,len]of list){const s=seen.get(id)||{x:e.x,z:e.z,walk:0,eat:0,ac:e.ac,h:e.h};seen.set(id,s);
const dx=e.x-me.x,dz=e.z-me.z,d=Math.hypot(dx,dz),near=Math.max(0,1-d/60),pan=d>1?(dz*Math.sin(yaw)-dx*Math.cos(yaw))/d:0,m=Math.hypot(e.x-s.x,e.z-s.z);
if(m<8&&e.h>0&&(s.walk+=m)>len*.45){s.walk=0;burst(world.depth(e.x,e.z)>.1?1200:90+600/len,.14,near*near*Math.min(.6,len*.04),pan)}
if(e.ac!==s.ac)burst(900,.16,near*.4,pan,'bandpass');
if(e.h<s.h-3)burst(260,.25,near*.6,pan);
if(e.act>0&&(e.kind=='eat'||e.kind=='drink')&&(s.eat-=dt)<=0){s.eat=.4;burst(e.kind=='drink'?500:1500,.09,near*.25,pan,'bandpass')}
s.x=e.x;s.z=e.z;s.ac=e.ac;s.h=e.h}
if(stamina<30&&(bt-=dt)<=0){bt=1.1;burst(550,.5,.07,0,'bandpass')}
if((wt-=dt)<=0){wt=.5;let v=0;for(const r of[3,9,18])for(let a=0;a<6.28;a+=1.57)if(world.depth(me.x+Math.sin(a)*r,me.z+Math.cos(a)*r)>.05)v=Math.max(v,.09*(1-r/24));water.gain.setTargetAtTime(v,au.currentTime,.4)}}
