// Bússola, coordenadas e mapa com névoa de exploração.
import {HALF,LANDMARKS,BIOMES,clamp} from './world.js';
// cores do mapa na paleta da Fase 2 (js/palette.js)
const COL={sea:'#2f7fd0',beach:'#f2d492',swamp:'#5d7a3a',river:'#5da24a',mountain:'#8d8fa3',rocky:'#b08968',plain:'#74b843',jungle:'#3f7a34',forest:'#4f9438',clearing:'#63b03c',cave:'#5a5148'};
const G=30,CELLM=HALF*2/G,R=300;
export function createMap(world,canvas,compass,key){
const base=document.createElement('canvas');base.width=base.height=R;{const g=base.getContext('2d');
for(let j=0;j<R;j+=2)for(let i=0;i<R;i+=2){const x=(i+1)/R*HALF*2-HALF,z=(j+1)/R*HALF*2-HALF,wl=world.level(x,z),h=world.H(x,z);
g.fillStyle=wl>h?(wl===0?COL.sea:'#3e8fb0'):COL[world.biome(x,z)];g.fillRect(i,j,2,2);
const s=clamp((world.H(x+6,z+6)-h)*.07,-.35,.35);if(wl<=h&&Math.abs(s)>.02){g.fillStyle=s>0?`rgba(255,250,220,${s*.7})`:`rgba(0,0,0,${-s})`;g.fillRect(i,j,2,2)}}}
const seen=new Uint8Array(G*G),found=new Set();
try{const v=JSON.parse(localStorage[key]||'null');if(v){v.c.forEach(k=>seen[k]=1);v.f.forEach(n=>found.add(n))}}catch{}
let dirty=false;const save=()=>{if(!dirty)return;dirty=false;try{localStorage[key]=JSON.stringify({c:[...seen.keys()].filter(k=>seen[k]),f:[...found]})}catch{}};
// descobre em volta de um ponto; devolve o nome de um marco recém-encontrado
function explore(x,z){const ci=Math.floor((x+HALF)/CELLM),cj=Math.floor((z+HALF)/CELLM);
for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++)if(i>=0&&j>=0&&i<G&&j<G&&(i-ci)**2+(j-cj)**2<=5&&!seen[j*G+i]){seen[j*G+i]=1;dirty=true}
for(const l of LANDMARKS)if(!found.has(l.n)&&Math.hypot(l.x-x,l.z-z)<55){found.add(l.n);dirty=true;return l.n}return null}
const toMap=(x,z,s)=>[(x+HALF)/(HALF*2)*s,(z+HALF)/(HALF*2)*s];
function arrow(g,x,y,dir,color,r){g.save();g.translate(x,y);g.rotate(dir);g.fillStyle=color;g.strokeStyle='#000';g.beginPath();g.moveTo(0,-r);g.lineTo(r*.7,r*.8);g.lineTo(0,r*.4);g.lineTo(-r*.7,r*.8);g.closePath();g.fill();g.stroke();g.restore()}
// r = ângulo do personagem (0 = +z = sul); no mapa o norte fica em cima
function draw(me,other,otherName){const s=Math.floor(Math.min(innerWidth,innerHeight)*.9),d=Math.min(2,devicePixelRatio);if(canvas.width!==s*d){canvas.width=canvas.height=s*d;canvas.style.width=canvas.style.height=s+'px'}
const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#10201d';g.fillRect(0,0,s,s);const c=s/G,cr=R/G;
for(let j=0;j<G;j++)for(let i=0;i<G;i++)if(seen[j*G+i])g.drawImage(base,i*cr,j*cr,cr,cr,i*c,j*c,c+.6,c+.6);
g.font='11px system-ui,sans-serif';g.textAlign='center';for(const l of LANDMARKS)if(found.has(l.n)){const[x,y]=toMap(l.x,l.z,s);g.fillStyle='#f3e6b8';g.beginPath();g.arc(x,y,3,0,7);g.fill();g.lineWidth=3;g.strokeStyle='#000b';g.strokeText(l.n,x,y-6);g.fillText(l.n,x,y-6)}
g.lineWidth=1.5;if(other){const[x,y]=toMap(other.x,other.z,s);arrow(g,x,y,Math.PI-other.r,'#6fd0ff',8);g.fillStyle='#bfeaff';g.fillText(otherName,x,y+18)}
{const[x,y]=toMap(me.x,me.z,s);arrow(g,x,y,Math.PI-me.r,'#ffd23a',9)}
g.fillStyle='#fff';g.font='bold 15px system-ui,sans-serif';g.fillText('N',s/2,16);g.font='12px system-ui,sans-serif';g.textAlign='left';g.fillText(`X ${Math.round(me.x)}  Z ${Math.round(me.z)}`,8,s-8);g.textAlign='right';g.fillText(`explorado ${Math.round(seen.reduce((a,b)=>a+b,0)/(G*G)*100)}% · toque para fechar`,s-8,s-8)}
// bússola: azimute da câmera (0 = norte = -z)
function drawCompass(yaw,me,other){const w=Math.max(120,Math.round(compass.clientWidth||260)),h=28;if(compass.width!==w*2){compass.width=w*2;compass.height=h*2}const g=compass.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);g.fillStyle='rgba(11,26,23,.72)';g.beginPath();g.roundRect?.(0,0,w,h,14);g.fill();
const head=((Math.atan2(Math.sin(yaw),-Math.cos(yaw))*180/Math.PI)+360)%360,px=a=>w/2+((a-head+540)%360-180)*1.6;
g.textAlign='center';g.font='bold 13px system-ui,sans-serif';for(let a=0;a<360;a+=15){const x=px(a);if(x<8||x>w-8)continue;g.fillStyle='#e8e2cf';const n={0:'N',45:'NE',90:'L',135:'SE',180:'S',225:'SO',270:'O',315:'NO'}[a];if(n)g.fillText(n,x,19);else g.fillRect(x,12,1,6)}
if(other){const a=(Math.atan2(other.x-me.x,-(other.z-me.z))*180/Math.PI+360)%360,x=clamp(px(a),6,w-6);g.fillStyle='#6fd0ff';g.beginPath();g.moveTo(x,20);g.lineTo(x-5,29);g.lineTo(x+5,29);g.fill()}
g.fillStyle='#ffd23a';g.fillRect(w/2-1,0,2,7)}
return{explore,draw,drawCompass,save,found,seen,name:b=>BIOMES[b]}}
