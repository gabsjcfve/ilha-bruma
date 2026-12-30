// Bússola, coordenadas e mapa com névoa de exploração.
// Tarefa 7: zoom na área explorada + contorno apagado da ilha (só a forma da
// costa, sem bioma nem marco não descoberto) p/ o mapa servir desde o começo.
import {HALF,LANDMARKS,BIOMES,clamp} from './world.js';
import {MYSTERIES,MYS_TOTAL} from './mysteries.js';
// cores do mapa na paleta da Fase 2 (js/palette.js)
const COL={sea:'#2f7fd0',beach:'#f2d492',swamp:'#5d7a3a',river:'#5da24a',mountain:'#8d8fa3',rocky:'#b08968',plain:'#74b843',jungle:'#3f7a34',forest:'#4f9438',clearing:'#63b03c',cave:'#5a5148',canyon:'#b45a38',fernwood:'#2e7a3e',reef:'#e8d9a0'};
const G=36,CELLM=HALF*2/G,R=340;
export function createMap(world,canvas,compass,key){
const base=document.createElement('canvas');base.width=base.height=R;const outline=document.createElement('canvas');outline.width=outline.height=R;
{const g=base.getContext('2d'),o=outline.getContext('2d');
const sea=(x,z)=>world.level(x,z)===0; // só o mar desenha a costa; rio/lago não vaza
for(let j=0;j<R;j+=2)for(let i=0;i<R;i+=2){const x=(i+1)/R*HALF*2-HALF,z=(j+1)/R*HALF*2-HALF,wl=world.level(x,z),h=world.H(x,z);
g.fillStyle=wl>h?(wl===0?COL.sea:'#3e8fb0'):COL[world.biome(x,z)];g.fillRect(i,j,2,2);
const s=clamp((world.H(x+6,z+6)-h)*.07,-.35,.35);if(wl<=h&&Math.abs(s)>.02){g.fillStyle=s>0?`rgba(255,250,220,${s*.7})`:`rgba(0,0,0,${-s})`;g.fillRect(i,j,2,2)}
// contorno: terra como vulto apagado, costa um pouco mais marcada; nada de bioma
if(wl!==0){o.fillStyle='rgba(168,205,175,.13)';o.fillRect(i,j,2,2);
if(sea(x+8,z)||sea(x-8,z)||sea(x,z+8)||sea(x,z-8)){o.fillStyle='rgba(190,225,200,.34)';o.fillRect(i,j,2,2)}}}}
const seen=new Uint8Array(G*G),found=new Set();
try{const v=JSON.parse(localStorage[key]||'null');if(v){v.c.forEach(k=>seen[k]=1);v.f.forEach(n=>found.add(n))}}catch{}
let dirty=false;const save=()=>{if(!dirty)return;dirty=false;try{localStorage[key]=JSON.stringify({c:[...seen.keys()].filter(k=>seen[k]),f:[...found]})}catch{}};
// descobre em volta de um ponto; devolve o nome de um marco recém-encontrado
function explore(x,z){const ci=Math.floor((x+HALF)/CELLM),cj=Math.floor((z+HALF)/CELLM);
for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++)if(i>=0&&j>=0&&i<G&&j<G&&(i-ci)**2+(j-cj)**2<=5&&!seen[j*G+i]){seen[j*G+i]=1;dirty=true}
for(const l of LANDMARKS)if(!found.has(l.n)&&Math.hypot(l.x-x,l.z-z)<55){found.add(l.n);dirty=true;return l.n}return null}
// janela do mapa (centro em metros do mundo + lado em metros), suavizada
let view=null;
// 2.5.1: companheiros = lista [{p,name,slot}] (aceita o objeto unico antigo)
const asList=(other,otherName)=>Array.isArray(other)?other:other?[{p:other,name:otherName,slot:1}]:[];
const PCOL={0:'#ffd23a',1:'#6fd0ff',2:'#ff9de2'};
function targetView(me,others){let x0=me.x,x1=me.x,z0=me.z,z1=me.z;
for(let j=0;j<G;j++)for(let i=0;i<G;i++)if(seen[j*G+i]){
  x0=Math.min(x0,i*CELLM-HALF);x1=Math.max(x1,(i+1)*CELLM-HALF);
  z0=Math.min(z0,j*CELLM-HALF);z1=Math.max(z1,(j+1)*CELLM-HALF)}
for(const o of others){x0=Math.min(x0,o.p.x);x1=Math.max(x1,o.p.x);z0=Math.min(z0,o.p.z);z1=Math.max(z1,o.p.z)}
const span=clamp(Math.max(x1-x0,z1-z0)*1.35,420,HALF*2);
const cx=clamp((x0+x1)/2,-HALF+span/2,HALF-span/2),cz=clamp((z0+z1)/2,-HALF+span/2,HALF-span/2);
return{cx,cz,span}}
function arrow(g,x,y,dir,color,r){g.save();g.translate(x,y);g.rotate(dir);g.fillStyle=color;g.strokeStyle='#000';g.beginPath();g.moveTo(0,-r);g.lineTo(r*.7,r*.8);g.lineTo(0,r*.4);g.lineTo(-r*.7,r*.8);g.closePath();g.fill();g.stroke();g.restore()}
// r = ângulo do personagem (0 = +z = sul); no mapa o norte fica em cima
function draw(me,other,otherName,mysFound=[]){const s=Math.floor(Math.min(innerWidth,innerHeight)*.9),d=Math.min(2,devicePixelRatio);if(canvas.width!==s*d){canvas.width=canvas.height=s*d;canvas.style.width=canvas.style.height=s+'px'}
const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#10201d';g.fillRect(0,0,s,s);
const others=asList(other,otherName),tv=targetView(me,others);
if(!view||Math.abs(view.span-tv.span)>HALF)view=tv;
else{const k=.18;view={cx:view.cx+(tv.cx-view.cx)*k,cz:view.cz+(tv.cz-view.cz)*k,span:view.span+(tv.span-view.span)*k}}
const{span}=view,ppm=s/span; // pixels por metro
const toMap=(x,z)=>[(x-(view.cx-span/2))*ppm,(z-(view.cz-span/2))*ppm];
const src=(img,x0,z0,x1,z1)=>{ // recorta img (ilha inteira) p/ a janela atual
  const u0=(x0+HALF)/(HALF*2)*R,v0=(z0+HALF)/(HALF*2)*R,u1=(x1+HALF)/(HALF*2)*R,v1=(z1+HALF)/(HALF*2)*R;
  const[dx,dy]=toMap(x0,z0);g.drawImage(img,u0,v0,u1-u0,v1-v0,dx,dy,(x1-x0)*ppm,(z1-z0)*ppm)};
// contorno apagado da ilha inteira (forma da costa, sem revelar o interior)
src(outline,view.cx-span/2,view.cz-span/2,view.cx+span/2,view.cz+span/2);
// grade de 100 m p/ dar noção de distância
g.strokeStyle='rgba(220,240,225,.07)';g.lineWidth=1;g.beginPath();
for(let m=Math.ceil((view.cx-span/2)/100)*100;m<view.cx+span/2;m+=100){const[x]=toMap(m,0);g.moveTo(x,0);g.lineTo(x,s)}
for(let m=Math.ceil((view.cz-span/2)/100)*100;m<view.cz+span/2;m+=100){const[,y]=toMap(0,m);g.moveTo(0,y);g.lineTo(s,y)}
g.stroke();
// área explorada em cor cheia, com borda suave
for(let j=0;j<G;j++)for(let i=0;i<G;i++)if(seen[j*G+i])
  src(base,i*CELLM-HALF,j*CELLM-HALF,(i+1)*CELLM-HALF,(j+1)*CELLM-HALF);
g.strokeStyle='rgba(243,230,184,.25)';g.lineWidth=1.5;g.beginPath();
for(let j=0;j<G;j++)for(let i=0;i<G;i++){if(!seen[j*G+i])continue;
  const x0=i*CELLM-HALF,z0=j*CELLM-HALF,x1=x0+CELLM,z1=z0+CELLM;
  if(i==0||!seen[j*G+i-1]){const[a,b]=toMap(x0,z0),[c,e]=toMap(x0,z1);g.moveTo(a,b);g.lineTo(c,e)}
  if(i==G-1||!seen[j*G+i+1]){const[a,b]=toMap(x1,z0),[c,e]=toMap(x1,z1);g.moveTo(a,b);g.lineTo(c,e)}
  if(j==0||!seen[(j-1)*G+i]){const[a,b]=toMap(x0,z0),[c,e]=toMap(x1,z0);g.moveTo(a,b);g.lineTo(c,e)}
  if(j==G-1||!seen[(j+1)*G+i]){const[a,b]=toMap(x0,z1),[c,e]=toMap(x1,z1);g.moveTo(a,b);g.lineTo(c,e)}}
g.stroke();
g.font='11px system-ui,sans-serif';g.textAlign='center';
for(const l of LANDMARKS)if(found.has(l.n)){const[x,y]=toMap(l.x,l.z);
  if(x<-20||y<-20||x>s+20||y>s+20)continue;
  g.fillStyle='#f3e6b8';g.beginPath();g.arc(x,y,3,0,7);g.fill();
  g.lineWidth=3;g.strokeStyle='#000b';
  const tx=clamp(x,44,s-44),ty=clamp(y-6,12,s-20);
  g.strokeText(l.n,tx,ty);g.fillText(l.n,tx,ty)}
// mistérios: só aparecem no mapa depois de descobertos (✦ dourado)
for(const m of MYSTERIES)if(mysFound.includes(m.id)){const[x,y]=toMap(m.x,m.z);
  if(x<-20||y<-20||x>s+20||y>s+20)continue;
  g.fillStyle='#ffd23a';g.font='bold 15px system-ui,sans-serif';
  g.lineWidth=3;g.strokeStyle='#000b';g.strokeText('✦',x,y+5);g.fillText('✦',x,y+5);
  g.font='11px system-ui,sans-serif';g.fillStyle='#ffe9a8';
  const tx=clamp(x,44,s-44),ty=clamp(y+18,12,s-20);
  g.strokeText(m.n,tx,ty);g.fillText(m.n,tx,ty)}
g.lineWidth=1.5;
const marker=(p,dir,color,r,name)=>{let[x,y]=toMap(p.x,p.z);
  const fora=x<14||y<14||x>s-14||y>s-14;
  x=clamp(x,14,s-14);y=clamp(y,14,s-14);
  arrow(g,x,y,dir,color,r);
  if(name){g.fillStyle='#bfeaff';g.lineWidth=3;g.strokeStyle='#000b';
    const ty=clamp(y+18,12,s-20);g.strokeText(name,x,ty);g.fillText(name,x,ty)}
  return fora};
for(const o of others)marker(o.p,Math.PI-o.p.r,o.p.off?'#9aa39a':PCOL[o.slot]||'#6fd0ff',8,
 (o.name||'Jogador')+(o.p.off?' (fora)':''));
marker(me,Math.PI-me.r,'#ffd23a',9,null);
// norte, escala e rodapé
g.fillStyle='#fff';g.font='bold 15px system-ui,sans-serif';g.textAlign='center';g.fillText('N',s/2,16);
g.beginPath();g.moveTo(s/2,20);g.lineTo(s/2-4,28);g.lineTo(s/2+4,28);g.closePath();g.fill();
const esc=span>900?200:span>550?100:50,bw=esc*ppm;
g.fillStyle='rgba(255,255,255,.85)';g.fillRect(8,s-26,bw,3);
g.font='11px system-ui,sans-serif';g.textAlign='left';g.fillText(esc+' m',8,s-30);
g.font='12px system-ui,sans-serif';g.fillText(`X ${Math.round(me.x)}  Z ${Math.round(me.z)} · explorado ${Math.round(seen.reduce((a,b)=>a+b,0)/(G*G)*100)}%`,8,s-8);
g.textAlign='right';g.fillText(`✦ mistérios ${mysFound.length}/${MYS_TOTAL} · toque p/ fechar`,s-8,s-8)}
// bússola: azimute da câmera (0 = norte = -z)
function drawCompass(yaw,me,other){const others=asList(other);const w=Math.max(120,Math.round(compass.clientWidth||260)),h=28;if(compass.width!==w*2){compass.width=w*2;compass.height=h*2}const g=compass.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);g.fillStyle='rgba(11,26,23,.72)';g.beginPath();g.roundRect?.(0,0,w,h,14);g.fill();
const head=((Math.atan2(Math.sin(yaw),-Math.cos(yaw))*180/Math.PI)+360)%360,px=a=>w/2+((a-head+540)%360-180)*1.6;
g.textAlign='center';g.font='bold 13px system-ui,sans-serif';for(let a=0;a<360;a+=15){const x=px(a);if(x<8||x>w-8)continue;g.fillStyle='#e8e2cf';const n={0:'N',45:'NE',90:'L',135:'SE',180:'S',225:'SO',270:'O',315:'NO'}[a];if(n)g.fillText(n,x,19);else g.fillRect(x,12,1,6)}
for(const o of others){if(o.p.off)continue;const a=(Math.atan2(o.p.x-me.x,-(o.p.z-me.z))*180/Math.PI+360)%360,x=clamp(px(a),6,w-6);g.fillStyle=PCOL[o.slot]||'#6fd0ff';g.beginPath();g.moveTo(x,20);g.lineTo(x-5,29);g.lineTo(x+5,29);g.fill()}
g.fillStyle='#ffd23a';g.fillRect(w/2-1,0,2,7)}
return{explore,draw,drawCompass,save,found,seen,name:b=>BIOMES[b]}}
