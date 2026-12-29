// 2.0: ciclo de 90 min reais (dia 60, noite 30), fase visual intacta.
import {advanceTime,CYCLE,DAY_SECONDS} from '../js/sim.js';
import a from 'node:assert/strict';
let n=0;const ok=s=>console.log('ok',++n,s);
a.equal(CYCLE.total,5400);a.equal(CYCLE.day,3600);a.equal(CYCLE.night,1800);
a.equal(DAY_SECONDS,5400);ok('constantes 90/60/30 min');
// mede duração real de cada metade avançando de 1 em 1 s
function duration(from,to){let t=from,secs=0,travelled=0;
 const target=((to-from)%1+1)%1;
 while(secs<20000){const prev=t;t=advanceTime(t,1);secs++;
  let d=t-prev;if(d<0)d+=1;travelled+=d;
  if(travelled>=target)break}
 return secs}
const day=duration(.25,.75),night=duration(.75,.25);
a.ok(Math.abs(day-3600)<=3,'dia '+day+'s');
a.ok(Math.abs(night-1800)<=3,'noite '+night+'s');
ok(`dia ${day}s (~60min), noite ${night}s (~30min)`);
// avanço contínuo e monótono, sem salto perto do horizonte
let prev=.2,maxJump=0;
for(let i=0;i<5400;i++){const t=advanceTime(prev,1);
 let d=t-prev;if(d<0)d+=1;maxJump=Math.max(maxJump,d);prev=t}
a.ok(maxJump<.001,'salto máx '+maxJump);
a.ok(Math.abs(prev-.2)<.01,'volta ao início após 90min: '+prev);
ok('contínuo, sem salto, fecha o ciclo em 90 min');
// dt grande (aba em segundo plano) não quebra
a.ok(Number.isFinite(advanceTime(.5,3600)));
ok('dt grande finito');
console.log('test-2-0-ciclo: tudo verde');
