import a from 'node:assert/strict';
import {decide,hit,line,viable,ecosystem,youngScale,isYoung,safeRestSpot,grazeSource} from '../js/ai.js';
import {P,action} from '../js/rules.js';
const world={biome:()=>'plain',depth:()=>0,maxDepth:()=>2,nearby:()=>[],bushes:[[0,0]],move:(p,x,z)=>{p.x=x;p.z=z;return true}};
const mk=(k,o)=>({k,x:0,z:0,r:0,h:[40,40,100,150,90,200][k],m:80,act:0,ac:0,hu:0,th:0,st:100,s:'Idle',...o});
const W={time:.5,fog:0,b:[100],p:[],a:[]},go=(x,...o)=>{decide(W,world,x,[x,...o],()=>.5);return x.s};
let rex=mk(3,{hu:80}),para=mk(1,{z:6,r:Math.PI});
a.equal(go(rex,para),'Attacking');a.equal(go(para,rex),'Fleeing');
a.equal(go(mk(3,{hu:80}),mk(1,{z:30})),'Stalking');
a(!viable(mk(0),mk(5),1));
a.equal(go(mk(2,{}),mk(0,{z:6})),'Attacking');a.equal(go(mk(2,{h:20}),mk(0,{z:6})),'Fleeing');
a.equal(go(mk(1,{x:5}),mk(1,{s:'Fleeing',dir:1})),'Fleeing');
a.equal(go(mk(4,{st:5})),'Recovering');a.equal(go(mk(4,{hu:80})),'Grazing');
const wet={...world,depth:()=>.5},d=mk(4,{th:80});decide(W,wet,d,[d]);a.equal(d.s,'Drinking');
const tree={...world,nearby:()=>[{x:0,z:5,r:1}]};a(!line(tree,{x:0,z:0},{x:0,z:10}));
const p=mk(1,{z:5});hit(rex,p,()=>0);a(p.h<40&&p.bl>0);hit(rex,p,()=>0);a.equal(p.h,0);
a.equal(go(rex,p),'Feeding');W.a=[rex,p];const m=p.m;for(let i=0;i<20;i++)ecosystem(W,world,.1,()=>.5);a(p.m<m-3);a.equal(p.s,'Dead');a.equal(W.a.length,2);
const pl=P(0);Object.assign(pl,{g:100,x:0,z:0});const v=mk(1,{z:4}),E={bush:[],clear:()=>false},V={a:[v],p:[pl]};action(V,pl,'atk',E);a.equal(v.h,40);pl.cd=0;action(V,pl,'atk',{bush:[]});a(v.h<40);
for(let k=0;k<6;k++)go(mk(k),mk((k+1)%6,{z:8}));

// sequências completas
const step=(W,w,n)=>{for(let i=0;i<n;i++)ecosystem(W,w,.1,()=>.5)},far=()=>({...P(0),x:200});
{const r=mk(3,{hu:90}),q=mk(1,{z:12,r:0}),S={time:.5,fog:0,b:[],p:[far()],a:[r,q]},seen=new Set();
for(let i=0;i<600&&q.h>0;i++){step(S,world,1);seen.add(r.s);seen.add(q.s)}
a.equal(q.h,0);for(const s of['Chasing','Attacking','Fleeing'])a(seen.has(s),s);const m=q.m,h=r.hu;step(S,world,100);a(q.m<m&&r.hu<h)}
{const q=mk(4,{hu:80}),w={...world,bushes:[[0,0],[30,0]]},S={time:.5,fog:0,b:[6,100],p:[far()],a:[q]};
step(S,w,40);a(S.b[0]<=0.5);a(Math.abs(80-q.hu-6)<3);step(S,w,300);a(S.b[1]<100&&q.x>20)}
{const q=mk(4,{hu:80}),S={time:.5,fog:0,b:[0],p:[far()],a:[q]};step(S,world,100);a(q.hu<80,'etapa5: sem arbusto, pasta o capim local')}
{const r=mk(3,{hu:90}),pl={...P(0),x:0,z:25,g:0},S={time:.5,fog:0,b:[],p:[far(),pl],a:[r]};step(S,world,10);a.equal(r.tg,'p1');
S.p=[S.p[0],null];step(S,world,10);a.equal(r.tg,null);S.p=[S.p[0],pl];pl.z=r.z+10;r.r=0;step(S,world,10);a.equal(r.tg,'p1')}
{const r=mk(3,{hu:90}),q=mk(1,{z:30}),S={time:.5,fog:0,b:[],p:[far()],a:[r,q]};for(let i=0;i<400;i++){step(S,world,1);q.z=r.z+30;q.x=r.x;q.h=40}a(r.cool>0||r.chase<=10.2)}
console.log('ecossistema ok')

// --- etapa5 ecossistema vivo ---
a.equal(youngScale(2,1),.58);a.equal(youngScale(2,3),1);a(isYoung({sc:.58})&&!isYoung({}));
// manada protege filhote: adulto para entre ameaca e jovem, chama
{const adult=mk(1,{x:0,z:0}),young=mk(1,{x:0,z:10,sc:.58,h:20}),rex=mk(3,{x:0,z:22,hu:90});
decide(W,world,adult,[adult,young,rex],()=>.5);
a(adult.s=='Wander'||adult.s=='Attacking','adulto protege filhote: '+adult.s);
a(adult.call>0,'alarme da manada chama')}
// territorio: aviso antes do ataque (trike, intruso a 15 m)
{const tri=mk(2,{x:0,z:0}),intr=mk(0,{x:0,z:15});
decide(W,world,tri,[tri,intr],()=>.5);
a.equal(tri.s,'Alert');a.equal(tri.kind,'call');a(tri.call>0,'aviso territorial chama')}
// predador so caca com fome
{const r=mk(3,{hu:20}),q=mk(1,{z:20});a(go(r,q)!='Chasing'&&go(r,q)!='Stalking','sem fome nao caca')}
// investigar som: chamado ouvido vira investigacao
{const q=mk(4,{x:0,z:0}),caller=mk(1,{x:0,z:25,loud:2});
decide(W,world,q,[q,caller],()=>.5);a.equal(q.s,'Investigating')}
// descanso seguro: cobertura atrai, agua funda repele
{const cover={...world,nearby:(x,z)=>Math.hypot(x-13,z)<6?[{x:13,z:0,r:2}]:[]};
const spot=safeRestSpot(cover,mk(4,{}),[]);a(spot.x>8,'descansa perto de cobertura');
a.equal(grazeSource(world,mk(4,{})),'grass');
const treeW={...world,nearby:()=>[{x:3,z:0,r:1,kind:'tall'}]};
a.equal(grazeSource(treeW,mk(5,{})),'browse')}
// arbusto esgotado nao prende: pasta capim e sai do loop
{const q=mk(2,{hu:70}),S={time:.5,fog:0,b:[.03],p:[far()],a:[q]};
step(S,world,80);a(q.hu<70,'saiu do arbusto vazio e comeu')}
console.log('etapa5 ok')
