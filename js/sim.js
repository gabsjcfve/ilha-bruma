// Estado oficial do mundo e simulação do anfitrião (sem DOM, testável no Node).
import {SP,reach,P} from './rules.js';
import {needs,wound,legs,meatOf} from './survival.js';
import {ecosystem,line} from './ai.js';
import {spot} from './world.js';
import {NEST_RANGE} from './legacy.js';
import {newWeather,stepWeather,WEATHER} from './weather.js';
import {stepQuests,fillEvent} from './quests.js';
export const VERSION=9,LIMIT=800,DAY_SECONDS=600;
// espécie, região de origem
export const FAUNA=[[3,['jungle','forest'],220],[4,['plain','clearing','forest']],[4,['forest','river']],[5,['plain']],[5,['plain','river']],[1,['river','forest']],[1,['river','swamp']],
[3,['rocky','forest'],280],[0,['jungle'],120],[0,['rocky','forest'],120],[0,['swamp','jungle'],120],[2,['plain','clearing'],80],[2,['forest','plain'],80],[1,['river','clearing'],60],[1,['beach','forest'],60],
[1,['clearing','forest','river'],430],[5,['plain','clearing','forest'],420],[2,['clearing','forest'],430],[4,['forest','jungle'],420],[0,['jungle','mountain','forest'],450]];
export const newW=(world,k,rnd=Math.random)=>({v:VERSION,seed:world.seed,time:.3,...newWeather(),ev:{k:'',t:0,next:150,id:0,x:0,z:0},p:[P(k),null],
a:FAUNA.map(([k,b,away])=>{const[x,z]=spot(world,rnd,b,away);return{k,b,away,x,z,r:rnd()*6.28,h:SP[k].hp,m:meatOf(SP[k].hp),age:0,act:0,rest:0,run:0,kind:'',ac:0,hurt:0,jump:0,jc:0}}),
b:world.bushes.map(()=>100)});
export const maxSpeed=p=>SP[p.k].v*(.7+p.g*.003)*1.7*legs(p);
export const env=world=>({drink:p=>world.drink(p.x,p.z,SP[p.k].len*.7+1.5),bush:world.bushes,clear:(a,b)=>line(world,a,b),
nest:p=>nestsOf(world).some(n=>Math.hypot(n.x-p.x,n.z-p.z)<NEST_RANGE),ok:(x,z)=>world.passable(x,z,4)&&world.depth(x,z)<.3});
export const nestsOf=world=>(world.props||[]).filter(o=>o.kind=='nest'&&!o.hidden);
export function sim(W,world,dt,online,rnd=Math.random){W.time=(W.time+dt/DAY_SECONDS)%1;stepWeather(W,dt,rnd);W.v=VERSION;
// arbustos se recuperam devagar
for(let i=0;i<W.b.length;i++)if(W.b[i]<100)W.b[i]=Math.min(100,Math.round((Math.max(0,W.b[i])+dt*.12)*1000)/1000);
for(const p of W.p)if(p){p.act-=dt;p.cd-=dt;p.hurt-=dt;p.jump=Math.max(0,(p.jump||0)-dt);p.off=p!==W.p[0]&&!online;if(p.off||p.h<=0)continue;needs(p,dt,{time:W.time,wet:W.wx!==undefined&&/chuva|tempest/i.test(WEATHER[W.wx].n),cave:!!world.caveAt(p.x,p.z),water:world.depth(p.x,p.z)>.3})}
ecosystem(W,world,dt,rnd);fillEvent(W);stepQuests(W,world,dt,rnd)}
