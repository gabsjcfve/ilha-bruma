import a from 'node:assert/strict';
import {needs,wound,stage,canRun,fill} from '../js/survival.js';
import {P,action} from '../js/rules.js';
const env={time:.5},run=(p,s)=>{for(let i=0;i<s;i++)needs(p,1,env)};
let p=P(0);run(p,600);a(p.h>90&&p.f>30&&p.w>15);
p=P(0);p.f=p.w=100;run(p,400);a(p.g>10&&p.g<25);a.equal(stage(25),1);
p=P(0);wound(p,20,()=>0);a(!canRun(p));const h=p.h;run(p,10);a(p.h<h);p.rest=1;run(p,200);a(canRun(p)&&p.bl==0);
p=P(0);p.f=p.w=0;run(p,300);a.equal(p.h,0);
p=P(0);p.w=20;action({a:[],p:[p],b:[]},p,'use',{drink:()=>'rio',bush:[]});a.equal(p.w,45);
const W={a:[{k:1,x:0,z:0,h:0,m:30}],p:[P(0),P(0)],b:[]},e={bush:[]};for(const q of W.p){Object.assign(q,{x:1,z:0,f:10});action(W,q,'use',e)}
a.equal(W.a[0].m,0);a(W.p[0].f>W.p[1].f&&W.p[1].f>10);
const old=fill(JSON.parse('{"h":50}'));a.equal(old.en,100);
console.log('sobrevivência ok')
