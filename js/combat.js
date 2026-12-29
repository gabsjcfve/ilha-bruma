// Resposta do combate: barra de vida no alvo, números de dano e recarga no
// botão de atacar. Só desenha: o dano vem do estado oficial (p.hn/p.ht).
import {SP,reach,ATK_CD,hitRange} from './rules.js';
import {line} from './ai.js';
// Alvo: o que estou enfrentando fica preso (6 s vivo, 3 s derrotado); senão o
// melhor à frente do personagem e da câmera, sem obstáculo no meio.
const dist=(a,p)=>Math.hypot(a.x-p.x,a.z-p.z),off=(a,p,dir)=>1-Math.cos(Math.atan2(a.x-p.x,a.z-p.z)-dir);
export function pickTarget(W,p,last,now,{yaw,clear}={}){
const l=last&&W.a[last.i];
if(l&&now-last.at<(l.h>0?6:3)&&dist(l,p)<40&&!(Number.isFinite(l.y)&&Number.isFinite(p.y)&&Math.abs(l.y-p.y)>12))return last.i;
let best=-1,score=1e9;W.a.forEach((a,i)=>{if(a.h<=0)return;const d=dist(a,p);
if(d>hitRange(p,a)+3||off(a,p,p.r)>.7)return; // barra aparece 3 m antes do alcance
if(Number.isFinite(a.y)&&Number.isFinite(p.y)&&Math.abs(a.y-p.y)>Math.min(3.5,reach(p)*.5)+3)return; // etapa2: sem barra p/ quem voa alto
const q=d+off(a,p,p.r)*6+(yaw===undefined?0:off(a,p,yaw)*3);
if(q<score&&(!clear||clear(p,a))){best=i;score=q}});return best}
// golpe que pega vários: mantém o alvo atual; senão o mais centrado
export function primary(W,p,hits,cur){const ids=hits.map(h=>h[0]).filter(i=>W.a[i]);
if(ids.includes(cur))return cur;
const q=i=>dist(W.a[i],p)+off(W.a[i],p,p.r)*6;return ids.sort((a,b)=>q(a)-q(b))[0]??-1}
// posição da barra (âncora embaixo, no centro), sem cobrir o painel do jogador
export function placeBar(s,box,w,h){const m=84,top=110,bottom=h*.62;
let x=w/2,y=top;if(s){x=Math.max(m,Math.min(w-m,s[0]));y=Math.max(top,Math.min(bottom,s[1]))}
if(box&&y-44<box.bottom&&x-75<box.right&&x+75>(box.left||0)){
if(box.right+154<=w)x=box.right+78;else y=box.bottom+48}
return[x,y]}
export const hpColor=f=>f>.55?'#58c466':f>.25?'#e8a33d':'#e0503a';
export const cooldownLeft=(until,now)=>Math.max(0,Math.min(1,(until-now)/ATK_CD));
export function createCombat({hud,button,V}){
const layer=document.createElement('div');layer.id='combat';layer.setAttribute('aria-hidden','true');
layer.innerHTML='<div id="tbar" hidden><span></span><i><s></s><b></b></i><em></em></div>';hud.prepend(layer);
const bar=layer.firstChild,[name,track,hpText]=bar.children,[ghost,fill]=track.children,v=V();
let hn=null,myH=null,last=null,until=0,shown=-1,barI=-1,fishN=null;const floats=[];
// posição 3D -> tela; null atrás da câmera
function project(C,x,y,z){v.set(x,y,z).project(C);if(v.z>1)return null;return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}
function float(text,cls,x,y,z,delay=0){const el=document.createElement('div');el.className='dmg '+cls;el.textContent=text;layer.appendChild(el);
el.style.display='none';floats.push({el,x,y,z,t:-delay,off:(floats.length%3-1)*18});while(floats.length>12)floats.shift().el.remove()}
const api={
// chamada ao apertar atacar (o convidado não tem p.cd em tempo real)
pressed(stamina,now){if(stamina>10&&now>=until)until=now+ATK_CD},
reset(){hn=myH=last=null;until=0;barI=-1;fishN=null;bar.hidden=true;floats.splice(0).forEach(f=>f.el.remove())},
update(dt,{W,p,C,mine,meshes,H,now,host,world}){
const height=(a,i)=>{const o=meshes[i]?.o;return{x:o?o.position.x:a.x,z:o?o.position.z:a.z,y:(o?o.position.y:H(a.x,a.z))+SP[a.k].len*(a.alfa?1.28:1)*.36}};
if(hn===null||(p.hn||0)<hn)hn=p.hn||0;
else if((p.hn||0)>hn){hn=p.hn;const main=primary(W,p,p.ht||[],last?.i);if(main>=0)last={i:main,at:now};
for(const[i,d,strong]of p.ht||[]){const a=W.a[i];if(!a)continue;const at=height(a,i);
float('-'+d,a.h<=0?'kill':strong?'strong':'out',at.x,at.y,at.z,.3)}}
// pescou: número flutuante de fome ganha
if(fishN===null||(p.fishN||0)<fishN)fishN=p.fishN||0;
else if((p.fishN||0)>fishN){fishN=p.fishN;const at=mine?mine.position:p;
float('Peixe +'+(p.fishGain||0),'kill',p.fishX??at.x,(mine?mine.position.y:H(p.x,p.z))+SP[p.k].len*.3,p.fishZ??at.z)}
// dano recebido
if(myH!==null&&p.hurt>0&&myH-p.h>=1&&mine)float('-'+Math.round(myH-p.h),'in',mine.position.x,mine.position.y+SP[p.k].len*.3,mine.position.z);
myH=p.h;
for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;const s=project(C,f.x,f.y+f.t*1.6,f.z);
if(f.t>1.1){f.el.remove();floats.splice(i,1);continue}
f.el.style.display=s&&f.t>=0?'':'none';if(s){f.el.style.transform=`translate(${s[0]+f.off}px,${s[1]-f.t*34}px) translate(-50%,-50%)`;f.el.style.opacity=Math.min(1,(1.1-f.t)*2.5)}}
// quem continua me atacando de perto não perde a barra
const foe=last&&W.a[last.i];if(foe&&foe.h>0&&foe.s=='Attacking'&&Math.hypot(foe.x-p.x,foe.z-p.z)<reach(p)+SP[foe.k].len)last.at=now;
const i=p.h>0?pickTarget(W,p,last,now,{yaw:C&&Math.atan2(p.x-C.position.x,p.z-C.position.z),clear:world&&((a,b)=>line(world,a,b))}):-1,a=W.a[i];
const at=a&&height(a,i),s=at&&project(C,at.x,at.y+SP[a.k].len*.08,at.z);
// alvo travado continua visível mesmo fora da câmera
const show=!!a&&(!!s||last?.i===i);bar.hidden=!show;if(show){const max=SP[a.k].hp,f=Math.max(0,Math.min(1,a.h/max));
name.textContent=(a.alfa?'Alfa · ':'')+SP[a.k].n;hpText.textContent=a.h<=0?'Derrotado':Math.ceil(a.h)+'/'+max;
// troca de alvo: sem animar a partir da vida do animal anterior
if(i!==barI){barI=i;fill.style.transition=ghost.style.transition='none';fill.style.width=ghost.style.width=f*100+'%';void bar.offsetWidth;fill.style.transition=ghost.style.transition=''}
fill.style.width=ghost.style.width=f*100+'%';fill.style.background=hpColor(f);
bar.classList.toggle('dead',a.h<=0);bar.classList.toggle('locked',last?.i===i);
const[x,y]=placeBar(s,hud.querySelector('#panel')?.getBoundingClientRect(),innerWidth,innerHeight);
bar.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`}
// recarga no botão: anel que esvazia; apagado sem fôlego
const left=host?Math.max(0,Math.min(1,p.cd/ATK_CD)):cooldownLeft(until,now);
if(Math.abs(left-shown)>.01){shown=left;button.style.setProperty('--cd',left.toFixed(2));button.classList.toggle('cooling',left>0)}
button.classList.toggle('nofo',p.h>0&&p.e<=10)}};
return api}
