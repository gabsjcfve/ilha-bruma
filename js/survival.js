// Sobrevivência (Etapa D), sem DOM. Só o anfitrião altera estes valores.
import {growthBonus} from './legacy.js';
import {stageScale,stagePower,stageResist} from './growth.js';
export {stageScale,stagePower,stageResist};
export const STAGES=['Filhote','Jovem','Adulto','Ancião'];
export const stageProgress=g=>{const st=stage(g);return st>=3?1:Math.min(1,Math.max(0,(g-st*25)/25))};
export const stage=g=>Math.min(3,g/25|0);
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
// completa partidas salvas na V4
export const fill=p=>{p.en??=100;p.tc??=37;p.inj??={leg:0,body:0,head:0};p.bl??=0;p.ec??=0;p.dc??=0;return p};
export const legs=p=>1-(p.inj?.leg||0)*.006;
export const canRun=p=>(p.inj?.leg||0)<50&&p.e>1;
export const power=p=>1-(p.inj?.head||0)*.005;
export const meatOf=hp=>40+hp;
export function wound(p,dmg,rnd=Math.random){fill(p);
const prot=stageResist(p.g)*((p.shieldT||0)>0?.5:1)*(p.buddy&&stage(p.g)==0?.6:1);
dmg*=prot;const r=rnd(),k=r<.45?'leg':r<.8?'body':'head';
p.inj[k]=cl(p.inj[k]+dmg*3);p.bl=cl(p.bl+dmg*2);return dmg}
export function target({time,wet,cave,water,run,rest}){
const sun=Math.sin((time-.25)*Math.PI*2);
return 37+(cave?0:sun*2)-(wet?1.5:0)-(water?1.5:0)+(run?1.5:0)+(rest&&sun<0?1:0)}
export function needs(p,dt,env){fill(p);p.ec-=dt;p.dc-=dt;
p.tc+=(target({...env,run:p.run,rest:p.rest})-p.tc)*Math.min(1,dt*.02);
const big=1+p.g*.002,hot=p.tc>38.8,cold=p.tc<35.2; // adulto gasta +20%, nao +40%
// 2.0 ritmo p/ dia de 60 min: fome ~90-108/dia e sede ~122-147/dia parados
// (antes 216/306: esvaziava em 16-22 min e punia). Um dia pede ~2
// refeicoes e ~3 idas a agua; correr gasta mais, descansar menos.
const exert=(p.run?1.35:p.rest?.7:1)*(env.buddy&&stage(p.g)==0?.8:1); // filhote junto do companheiro gasta menos
p.f=cl(p.f-dt*.025*big*([1.1,1,.95][p.k]??1)*(cold?1.4:1)*exert);
p.w=cl(p.w-dt*.034*big*(hot?1.25:1)*exert);
p.en=cl(p.en+dt*(p.rest?1.5:p.run?-.35:0));
if(p.run&&!canRun(p))p.run=false;
const max=40+p.en*.6;
p.e=cl(p.e+dt*(p.run?-9+p.g*.03:p.rest?14*(1.25-stage(p.g)*.08):p.f?4*(1-p.inj.body*.006)*(1.2-stage(p.g)*.07):1),0,max); // jovem recupera folego mais rapido
const fed=p.f>40&&p.w>40;
if(p.bl>0){p.h-=dt*p.bl*.012*((p.shieldT||0)>0?.5:1);p.bl=cl(p.bl-dt*(p.rest?1.6:.35))} // etapa6: sangramento estanca sem virar obrigacao
if(fed){const heal=dt*(p.rest?.85:.14)*(env.buddy?1.4:1);for(const k in p.inj)p.inj[k]=cl(p.inj[k]-heal)} // descanso cura de verdade, sem punir quem nao descansa
if(!p.f||!p.w)p.h-=dt*(!p.f&&!p.w?1.2:.6);
else if(fed&&!p.bl){p.h=cl(p.h+dt*(p.rest?2.6:.3));if(p.h>50)p.g=cl(p.g+dt*.042*growthBonus(p)*(env.buddy&&stage(p.g)<2?1.35:1))} // filhote/jovem cresce mais rapido junto do companheiro
p.h=Math.max(0,p.h)}
export function alerts(p){const a=[];
if(p.h<30)a.push('Vida crítica');if(p.f<20)a.push('Fome');if(p.w<20)a.push('Sede');if(p.en<20)a.push('Exausto: descanse');
if(p.bl>5)a.push('Sangrando');if(p.inj?.leg>=50)a.push('Perna ferida: não corre');else if(p.inj&&Math.max(...Object.values(p.inj))>20)a.push('Ferido');
if(p.tc>38.8)a.push('Calor');if(p.tc<35.2)a.push('Frio');return a}
