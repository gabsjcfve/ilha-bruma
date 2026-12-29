// Observacao longa headless da Etapa 5: 10 min simulados do ecossistema
// real (mundo+sim), metricas de preso/parado-sem-motivo/rotinas.
import {createWorld} from '../js/world.js';
import {newW,sim} from '../js/sim.js';
let seed=20261229;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const world=createWorld(+(process.env.SEED||20261)),W=newW(world,0,rnd);
W.p[0].x=0;W.p[0].z=-850;W.p[0].off=1; // observador longe: fauna vive sem jogador
const DT=.25,STEPS=600/DT,states={},trans={},routines={Grazing:0,Feeding:0,Drinking:0,Resting:0,Wander:0,Fleeing:0,Chasing:0,Alert:0};
let stuckEvents=0,stillLong=0,maxStill=0,deaths=0;
const track=W.a.map(a=>({x:a.x,z:a.z,t:0,s:a.s,still:0,wasAlive:a.h>0,moving:0,path:0,px:a.x,pz:a.z}));
for(let i=0;i<STEPS;i++){sim(W,world,DT,false,rnd);
 W.a.forEach((a,j)=>{const tr=track[j];states[a.s]=(states[a.s]||0)+DT;
  if(a.s!==tr.s){trans[tr.s+'>'+a.s]=(trans[tr.s+'>'+a.s]||0)+1;
   if(routines[a.s]!==undefined)routines[a.s]++;tr.s=a.s}
  if(tr.wasAlive&&a.h<=0)deaths++;tr.wasAlive=a.h>0;
  // parado sem motivo: Idle/Alert continuo >20 s (Resting tem motivo)
  if((a.s=='Idle'&&!['pastar','farejar','cocar','olhar'].includes(a.beh))||(a.s=='Alert'&&!a.nestEv)){tr.still+=DT;maxStill=Math.max(maxStill,tr.still);
   if(tr.still>20&&tr.still-DT<=20)stillLong++}else tr.still=0;
  // preso: querendo andar (Wander/Chasing/Fleeing/Investigating) e
  // deslocando <2 m em janela de 30 s
  tr.path+=Math.hypot(a.x-tr.px,a.z-tr.pz);tr.px=a.x;tr.pz=a.z;
  tr.t+=DT;if(['Wander','Chasing','Fleeing','Investigating'].includes(a.s))tr.moving+=DT;
  if(tr.t>=30){const moved=Math.hypot(a.x-tr.x,a.z-tr.z);
   if(tr.path<2&&tr.moving>25&&a.h>0)stuckEvents++;
   tr.x=a.x;tr.z=a.z;tr.t=0;tr.moving=0;tr.path=0}})}
const alive=W.a.filter(a=>a.h>0).length;
console.log(JSON.stringify({minutos:10,animais:W.a.length,vivos:alive,mortes:deaths,
 presos30s:stuckEvents,paradoSemMotivo20s:stillLong,maxParadoS:+maxStill.toFixed(1),
 rotinas:routines,tempoPorEstado:Object.fromEntries(Object.entries(states).map(([k,v])=>[k,Math.round(v)]))},null,1));
if(stuckEvents>0||stillLong>0)process.exitCode=1;
