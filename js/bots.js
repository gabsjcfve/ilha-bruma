// companheiro bot do modo solo: segue você e defende
import {SP,P,reach,action,modeOf} from './rules.js';
import {ensureMotion,stepFly,stepSwim} from './motion.js';
export function bot(W,world,dt,env){const me=W.p[0];let b=W.p[1]??=Object.assign(P(me.k),{x:me.x+6,z:me.z});b.bot=1;
if(b.k!==me.k){Object.assign(b,P(me.k),{x:me.x+6,z:me.z,bot:1,down:0});}
if(b.h<=0){if((b.down=(b.down||0)+dt)>15)Object.assign(b,P(me.k),{x:me.x+6,z:me.z,down:0});return}
b.f=b.w=b.en=100;b.g=me.g;
const foe=W.a.find(a=>a.h>0&&a.tg==='p0'&&/Chasing|Attacking|Stalking/.test(a.s)&&Math.hypot(a.x-b.x,a.z-b.z)<25)
||W.a.find(a=>a.h>0&&a.mk&&a.bl>0&&Math.hypot(a.x-me.x,a.z-me.z)<15);
const t=foe||me,d=Math.hypot(t.x-b.x,t.z-b.z),len=Math.min(9,SP[b.k].len);b.r=Math.atan2(t.x-b.x,t.z-b.z);b.run=d>20?1:0;
if(d>120){b.x=me.x+4;b.z=me.z+4}
else if(d>(foe?reach(b):5+len)){const ox=b.x,oz=b.z,v=SP[b.k].v*(b.run?1.7:.9)*dt;for(const o of[0,.8,-.8,1.6,-1.6])if(world.move(b,b.x+Math.sin(b.r+o)*v,b.z+Math.cos(b.r+o)*v,len,modeOf(b.k))){b.r+=o;break}
// preso em pedra, árvore ou água: reaparece junto de você
b.stuck=Math.hypot(b.x-ox,b.z-oz)<v*.3?(b.stuck||0)+dt:0;if(b.stuck>3){b.x=me.x;b.z=me.z;b.stuck=0}}
else if(foe)action(W,b,'atk',env)
// companheiro acompanha no voo/nado (altitude do jogador)
ensureMotion(b,world,modeOf(b.k));
if(SP[b.k].fly){const vert=!b.air?(me.air?1:0):Math.max(-1,Math.min(1,((me.y??b.y)-b.y)/7));
stepFly(b,world,dt,{vert,forward:1,stamina:100})}
if(SP[b.k].swim)stepSwim(b,world,dt,{vert:Math.max(-1,Math.min(1,((me.y??b.y)-b.y)/2.5))})}
