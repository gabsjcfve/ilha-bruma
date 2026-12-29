// Seleção de alvo, posição da barra e dano final.
import a from 'node:assert/strict';
import {pickTarget,primary,placeBar} from '../js/combat.js';
import {action,P} from '../js/rules.js';
const foe=(x,z,h=40)=>({k:1,x,z,h});
const p={k:0,x:0,z:0,r:0},W={a:[foe(0,6),foe(0,4)]};
a.equal(pickTarget(W,p,{i:0,at:0},5),0,'mantém quem estou enfrentando');
a.equal(pickTarget(W,p,{i:0,at:0},7),1,'solta depois de 6 s');
a.equal(pickTarget(W,p,null,0,{clear:(_,t)=>t!==W.a[1]}),0,'ignora alvo atrás de obstáculo');
W.a[0].h=0;a.equal(pickTarget(W,p,{i:0,at:0},4),1,'morto some em 3 s');
W.a[0].h=40;a.equal(primary(W,p,[[0,1],[1,1]],0),0);a.equal(primary(W,p,[[0,1],[1,1]],-1),1);
const box={left:8,right:250,bottom:200};
for(const w of[360,800]){const[x,y]=placeBar([60,120],box,w,800);a.ok(x-75>=box.right||y-44>=box.bottom,'não cobre o painel '+w)}
a.deepEqual(placeBar(null,null,400,800),[200,110],'fora da câmera');
const me=P(3);me.x=me.z=0;me.r=0;const t=foe(0,5,1),S={a:[t],p:[me]};
action(S,me,'atk',{});a.equal(t.h,0,'vida nunca negativa');a.equal(me.ht[0][2],0);
console.log('combate ok')
