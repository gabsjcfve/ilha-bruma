// Geometrias e texturas procedurais próprias da Ilha Bruma (nenhum arquivo externo).
import * as T from 'three';
import {hash} from './world.js';
import {FOLIAGE,VEG,FLOWER_COLORS,GRASS_COLORS} from './palette.js';

// atlas 3×2: casca, folhas, cor sólida / fronde, capim, gradiente (lâminas e pétalas modeladas)
export function atlas(){const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d');let n=0;const r=()=>hash(n++,7,3);
// casca (0,0): opaca, com veios
g.fillStyle='#d8d8d8';g.fillRect(0,0,256,256);for(let i=0;i<420;i++){const v=110+r()*145|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(r()*256,r()*256,1+r()*5,6+r()*44)}
const leaf=(x,y,a,l,w,v)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${v*.93|0},${v},${v*.85|0})`;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.5,-w,l,0);g.quadraticCurveTo(l*.5,w,0,0);g.fill();
g.strokeStyle='rgba(60,60,40,.35)';g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()};
// folhas (1,0): cacho arredondado
for(let i=0;i<230;i++){const a=r()*6.283,d=Math.sqrt(r())*100;leaf(384+Math.cos(a)*d,128+Math.sin(a)*d,a+(r()-.5)*2,20+r()*20,7+r()*5,120+r()*135|0)}
// fronde (0,1): base embaixo, ponta em cima
g.strokeStyle='#9a9a70';g.lineWidth=5;g.beginPath();g.moveTo(128,510);g.lineTo(128,268);g.stroke();
for(let i=0;i<19;i++){const y=500-i*12,l=112*(1-Math.pow(i/20,2))*(.45+Math.min(1,i/4)*.55);for(const s of[-1,1])leaf(128,y,s<0?Math.PI+.5:-.5,l,10,150+r()*105|0)}
// capim (1,1)
for(let i=0;i<70;i++){const x=290+r()*190,bx=x+(r()-.5)*90,h=90+r()*160,v=130+r()*125|0;g.fillStyle=`rgb(${v*.95|0},${v},${v*.8|0})`;g.beginPath();g.moveTo(x-5,512);g.quadraticCurveTo(x,512-h*.6,bx,512-h);g.quadraticCurveTo(x+3,512-h*.6,x+5,512);g.fill()}
// cor sólida (2,0): branco puro p/ pétalas, caules e centros (a cor vem do vértice)
g.fillStyle='#fff';g.fillRect(512,0,256,256);
// gradiente (2,1): base escura → ponta clara, p/ lâminas de capim e folhas modeladas
const gr=g.createLinearGradient(0,256,0,512);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#8a8a8a');
g.fillStyle=gr;g.fillRect(512,256,256,256);
const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t}
const UV={bark:[0,.5],leaf:[1/3,.5],frond:[0,0],grass:[1/3,0]},SOLID=[5/6,.75],TW=1/3;

// shrink: fração da altura mantida colado no jogador (shader em scenery.js); 1 = sólido/árvore
function builder(shrink=1){const P=[],Nn=[],U=[],C=[],W=[],S=[],I=[],col=new T.Color(),v=new T.Vector3();
const vert=(p,n,u,c,w)=>{P.push(p.x,p.y,p.z);Nn.push(n.x,n.y,n.z);U.push(u[0],u[1]);col.set(c);C.push(col.r,col.g,col.b);W.push(w);S.push(shrink);return P.length/3-1};
const B={
// tronco/galho: lista de pontos e raios
tube(pts,radii,sides,color,sway=0,tile='bark'){const rings=[];for(let i=0;i<pts.length;i++){const d=new T.Vector3().subVectors(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]).normalize(),a=new T.Vector3(1,0,0);if(Math.abs(d.x)>.9)a.set(0,0,1);const x=a.cross(d).normalize(),z=new T.Vector3().crossVectors(d,x);const ring=[];
for(let s=0;s<=sides;s++){const t=s/sides*6.283,n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z,Math.sin(t)),wob=1+(hash(i,s%sides,5)-.5)*.25;
ring.push(vert(pts[i].clone().addScaledVector(n,radii[i]*wob),n,tile=='solid'?SOLID:[UV.bark[0]+.01+.31*s/sides,UV.bark[1]+.02+.46*(i%2)],color,sway*i/pts.length))}rings.push(ring)}
for(let i=1;i<rings.length;i++)for(let s=0;s<sides;s++){const a=rings[i-1][s],b=rings[i-1][s+1],c=rings[i][s],d=rings[i][s+1];I.push(a,c,b,b,c,d)}},
// placa texturizada: base, vetor largura, vetor altura
card(base,right,up,tile,color,sway,normal,baseSway=sway){const[u,w]=UV[tile],n=normal||new T.Vector3().crossVectors(right,up).normalize();
const q=[[-.5,0,u+.004,w+.01],[.5,0,u+TW-.004,w+.01],[.5,1,u+TW-.004,w+.49],[-.5,1,u+.004,w+.49]].map(([a,b,s,t])=>vert(v.copy(base).addScaledVector(right,a).addScaledVector(up,b),n,[s,t],color,b?sway:baseSway));I.push(q[0],q[1],q[2],q[0],q[2],q[3])},
// copa: 3 placas cruzadas em volta de um centro, normais voltadas para fora
clump(x,y,z,r,color,sway,seed=0){const c=new T.Vector3(x,y,z),n=new T.Vector3(x*.25,1,z*.25).normalize();
for(let i=0;i<3;i++){const a=i*1.047+hash(seed,i,1)*.8,tilt=(hash(seed,i,2)-.5)*1.1,right=new T.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(r*2),up=new T.Vector3(-Math.sin(a)*Math.sin(tilt),Math.cos(tilt),Math.cos(a)*Math.sin(tilt)).multiplyScalar(r*2);
B.card(c.clone().addScaledVector(up,-.5),right,up,'leaf',color,sway,n)}
B.card(new T.Vector3(x,y,z-r),new T.Vector3(r*2,0,0),new T.Vector3(0,.15*r,r*2),'leaf',new T.Color(color).offsetHSL(-.015,.08,.09),sway,n)},
// folha comprida arqueada (palmeira, samambaia)
frond(x,y,z,a,len,wid,rise,color,sway,segs=3){const dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),side=new T.Vector3(-dir.z,0,dir.x).multiplyScalar(wid/2),up=new T.Vector3(0,1,0),[u,w]=UV.frond;let prev;
for(let i=0;i<=segs;i++){const t=i/segs,p=new T.Vector3(x,y,z).addScaledVector(dir,len*t).addScaledVector(up,len*rise*(t*1.8-t*t*2.1));
const a0=vert(v.copy(p).sub(side),up,[u+.004,w+.01+.48*t],color,sway*t),a1=vert(v.copy(p).add(side),up,[u+TW-.004,w+.01+.48*t],color,sway*t);if(prev)I.push(prev[0],prev[1],a1,prev[0],a1,a0);prev=[a0,a1]}},
// pedra irregular
rock(x,y,z,rx,ry,rz,color,seed,detail=1){const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,start=P.length/3,[u,w]=UV.bark;
const verts=[];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=.72+hash(Math.round(v.x*50),Math.round(v.y*50)*7+Math.round(v.z*50),seed)*.55;verts.push(new T.Vector3(x+v.x*rx*k,y+v.y*ry*k,z+v.z*rz*k))}
for(let i=0;i<verts.length;i+=3){const n=new T.Vector3().subVectors(verts[i+1],verts[i]).cross(new T.Vector3().subVectors(verts[i+2],verts[i])).normalize(),base=new T.Color(color);if(n.y>.65)base.lerp(new T.Color(MOSS),.55);
for(let k=0;k<3;k++)I.push(vert(verts[i+k],n,[u+.02+.28*(k==1),w+.05+.4*(k==2)],base,0))}g.dispose();return start},
// fita arqueada por fileiras [distância, altura, meia-largura]: lâmina/folha com volume e curvatura
ribbon(x,y,z,a,rows,color,sway){const dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),side=new T.Vector3(-dir.z,0,dir.x),
n=new T.Vector3(-dir.x*.35,1,-dir.z*.35).normalize();let prev;
rows.forEach(([d,h,w],i)=>{const t=i/(rows.length-1),c=new T.Vector3(x,y+h,z).addScaledVector(dir,d);
const a0=vert(v.copy(c).addScaledVector(side,-w),n,[5/6,.02+t*.46],color,sway*t),
a1=vert(v.copy(c).addScaledVector(side,w),n,[5/6,.02+t*.46],color,sway*t);
if(prev)I.push(prev[0],prev[1],a1,prev[0],a1,a0);prev=[a0,a1]})},
// lâmina de capim: base larga, ponta fina e caída para fora
blade(x,z,a,h,w,lean,color,sway=.4,y0=-.04){B.ribbon(x,y0,z,a,
[[0,0,w],[lean*.45,h*.62,w*.66],[lean*1.35,h*.92,0]],color,sway)},
// folha larga arqueada (broad): abre no meio e a ponta desce
leafBlade(x,z,a,len,h,w,color,sway=.3){B.ribbon(x,-.03,z,a,
[[0,0,w*.22],[len*.35,h*.55,w],[len*.75,h*.85,w*.78],[len,h*.6,w*.06]],color,sway)},
// pétala modelada: losango com a ponta levantada
petal(cx,cy,cz,a,r,color,lift=.04,sway=.3){const dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),side=new T.Vector3(-dir.z,0,dir.x),
n=new T.Vector3(-dir.x*.3,1,-dir.z*.3).normalize(),c=new T.Vector3(cx,cy,cz);
const b=vert(c,n,SOLID,color,sway),
l=vert(v.copy(c).addScaledVector(dir,r*.55).addScaledVector(side,r*.44).add(new T.Vector3(0,lift*.45,0)),n,SOLID,color,sway),
t=vert(v.copy(c).addScaledVector(dir,r).add(new T.Vector3(0,lift,0)),n,SOLID,color,sway),
rr=vert(v.copy(c).addScaledVector(dir,r*.55).addScaledVector(side,-r*.44).add(new T.Vector3(0,lift*.45,0)),n,SOLID,color,sway);
I.push(b,l,t,b,t,rr)},
// disco com cúpula: centro da flor, folha de vitória-régia
disc(cx,cy,cz,r,color,dome=.03,n=6,sway=.25){const up=new T.Vector3(0,1,0),c=vert(new T.Vector3(cx,cy+dome,cz),up,SOLID,color,sway),ring=[];
for(let i=0;i<n;i++){const a=i/n*6.283;ring.push(vert(new T.Vector3(cx+Math.cos(a)*r,cy,cz+Math.sin(a)*r),up,SOLID,color,sway))}
for(let i=0;i<n;i++)I.push(c,ring[i],ring[(i+1)%n])},
// baga/botão octaédrico facetado
berry(x,y,z,rx,ry,rz,color,sway=.25){const pts=[[0,ry,0],[rx,0,0],[0,0,rz],[-rx,0,0],[0,0,-rz],[0,-ry,0]].map(q=>new T.Vector3(x+q[0],y+q[1],z+q[2]));
for(const f of[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]]){
const n=new T.Vector3().subVectors(pts[f[1]],pts[f[0]]).cross(new T.Vector3().subVectors(pts[f[2]],pts[f[0]])).normalize();
for(const k of f)I.push(vert(pts[k],n,SOLID,color,sway))}},
// caule fino modelado (flor, taboa)
stem(x,z,h,lean,color,y0=-.04){B.tube([new T.Vector3(x,y0,z),new T.Vector3(x+lean*.4,y0+h*.55,z+lean*.2),
new T.Vector3(x+lean,y0+h,z+lean*.3)],[.034,.027,.019],3,color,.3,'solid')},
done(){const g=new T.BufferGeometry();for(const[n,a,s]of[['position',P,3],['normal',Nn,3],['uv',U,2],['color',C,3],['sway',W,1],['shrink',S,1]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));g.setIndex(I);g.computeBoundingSphere();return g}};return B}

const V=(x,y,z)=>new T.Vector3(x,y,z);
const{bark:BARK,bark2:BARK2,dark:DARK,leaf:LEAF,leaf2:LEAF2,leaf3:LEAF3,dry:DRY,stone:STONE,moss:MOSS}=FOLIAGE;
function buttress(B,r,h,col,n=5){for(let i=0;i<n;i++){const a=i*6.283/n+.3,c=Math.cos(a),s=Math.sin(a);B.tube([V(c*r*2.6,-.2,s*r*2.6),V(c*r*1.3,h*.35,s*r*1.3),V(c*r*.6,h,s*r*.6)],[r*.12,r*.3,r*.22],4,col)}}
function branches(B,y,n,len,rise,rad,col,leafR,leaf,seed){for(let i=0;i<n;i++){const a=i*2.4+hash(seed,i,3),c=Math.cos(a),s=Math.sin(a),l=len*(.7+hash(seed,i,4)*.6),yy=y+(i/n-.5)*len*.7,e=V(c*l,yy+rise,s*l);
B.tube([V(0,yy-1,0),V(c*l*.5,yy+rise*.8,s*l*.5),e],[rad,rad*.6,rad*.3],4,col,.15);B.clump(e.x,e.y+.4,e.z,leafR*(.8+hash(seed,i,5)*.5),leaf,.5,seed+i)}}
function vines(B,n,r,top,low,seed){for(let i=0;i<n;i++){const a=i*2.1+seed,d=r*(.5+hash(seed,i,6)*.7),h=(top-low)*(.5+hash(seed,i,7)*.5);B.card(V(Math.cos(a)*d,top-h,Math.sin(a)*d),V(.7,0,.5),V(0,h,0),'grass',0x6d8a44,.05,null,1)}}

// cada espécie: versão completa (perto) e simplificada (longe)
export function solidGeometry(kind,far){const B=builder(),q=far?4:7;
const stem=(h,r,col,lean=0)=>B.tube([V(0,-.6,0),V(lean*.3,h*.4,0),V(lean*.6,h*.72,lean*.3),V(lean,h,lean*.2)],[r*1.35,r*.85,r*.65,r*.3],q,col);
if(kind=='tall'){stem(19,.55,BARK,.8);if(far){B.clump(.8,19,0,6.2,LEAF2,.3,1)}else{buttress(B,.55,2.6,BARK);branches(B,17,7,4.4,2,.22,BARK,2.5,LEAF2,11);B.clump(.8,21,0,3.4,LEAF,.6,2);vines(B,4,3,17,6,1)}}
else if(kind=='tall2'){stem(15,.6,BARK2,-.7);if(far){B.clump(-.7,14.5,0,5.6,LEAF,.3,3);B.clump(.5,11,0,3.6,LEAF2,.2,4)}else{branches(B,12.5,8,4,1.4,.24,BARK2,2.3,LEAF,23);B.clump(-.7,16,0,3.2,LEAF3,.6,5);branches(B,8,3,2.6,.6,.14,BARK2,1.5,LEAF2,31)}}
else if(kind=='ancient'){stem(14,1.9,DARK,.5);if(far){B.clump(0,17,0,9,LEAF2,.2,6);B.clump(4,13,1,4.5,LEAF,.2,7)}else{buttress(B,1.9,5,DARK,7);branches(B,13,11,8,3,.6,DARK,3.4,LEAF2,41);B.clump(0,18,0,5,LEAF,.4,8);vines(B,9,6.5,14,2,2)}}
else if(kind=='small'){stem(6,.25,BARK2,.5);B.clump(.5,6.4,0,far?2.6:2,LEAF3,.6,9);if(!far){B.clump(-.9,5,.6,1.3,LEAF,.6,10);B.clump(1.2,4.6,-.7,1.2,LEAF2,.6,11)}}
else if(kind=='palm'){stem(9,.35,0x8a7456,2.2);for(let i=0;i<(far?5:9);i++)B.frond(2.2,9,.44,i*6.283/(far?5:9)+(i%2)*.2,5,far?2:1.6,.35+(i%3)*.18,0x6fae3e,.7,far?2:4)}
else if(kind=='araucaria'){stem(13,.45,DARK,0);if(far){for(let i=0;i<3;i++)B.clump(0,8+i*3,0,3-i*.7,0x3a7048,.2,i)}else for(let k=0;k<5;k++){const y=6+k*1.75,l=3.8-k*.55;for(let i=0;i<6;i++)B.frond(0,y,0,i*1.047+k*.5,l,1.3,.25,0x47855a,.25,2)}}
else if(kind=='swamp'){B.tube([V(0,-.8,0),V(.9,2,.3),V(-.5,4.4,-.4),V(.7,6.8,.2),V(.2,8.6,0)],[1,.62,.5,.34,.15],q,DARK);
if(far){B.clump(.3,8,0,3.8,0x6d8a44,.2,13)}else{buttress(B,.7,1.8,DARK,6);branches(B,6.6,5,3.2,.8,.2,DARK,1.6,0x6d8a44,51);for(let i=0;i<7;i++){const a=i*2.4;B.card(V(Math.cos(a)*(1.5+i%3),3.5+(i%2),Math.sin(a)*(1.5+i%3)),V(1.1,0,.6),V(0,3.6,0),'grass',0xa8bc84,.05,null,.8)}}}
else if(kind=='dead'){stem(9,.45,0x8d8474,.7);if(!far)for(let i=0;i<4;i++){const a=i*2.3;B.tube([V(.3,4+i*1.2,0),V(Math.cos(a)*1.7,5.4+i*1.3,Math.sin(a)*1.7),V(Math.cos(a)*2.4,7+i*1.1,Math.sin(a)*2.4)],[.18,.1,.03],4,0x8d8474)}}
else if(kind=='fallen'){B.tube([V(-4.5,.5,0),V(-1.5,.75,.2),V(1.5,.7,-.2),V(4.5,.45,0)],[.8,.72,.66,.5],q,0x5d4a35);if(!far){B.tube([V(1,.9,0),V(1.8,2.2,1),V(2,2.9,1.7)],[.2,.13,.05],4,0x5d4a35);for(let i=0;i<5;i++)B.clump(-3.5+i*1.7,1.25,.1,.45,0x5da244,0,i)}}
else if(kind=='cycad'){stem(3,.35,0x6a5636,0);for(let i=0;i<(far?5:11);i++)B.frond(0,3,0,i*6.283/(far?5:11),3,far?1.5:1.1,.5+(i%3)*.15,0x5da84c,.5,far?2:4)}
else if(kind=='rock'){B.rock(0,.55,0,1.7,1.35,1.55,STONE,3,far?0:1);if(!far)B.rock(1.5,.15,.8,.7,.55,.65,STONE,4,0)}
else if(kind=='rock2'){B.rock(0,.25,0,.95,.7,.85,0x8d877a,8,far?0:1)}
else if(kind=='spire'){B.rock(0,2.4,0,2.1,4.6,1.9,0xa08a72,12,far?0:1);if(!far)B.rock(1.6,.8,-.9,1.3,1.7,1.2,0xa08a72,13,1)}
return B.done()}

export function plantGeometry(kind){const B=builder(VEG[kind]?.shrink??1);
// samambaia cheia: camada externa arqueada + camada interna ereta + brotos no centro
if(kind=='fern'){for(let i=0;i<9;i++)B.frond(0,.08,0,i*.698+(i%2)*.25,1.4+(i%3)*.2,.74,.6+(i%2)*.14,i%3?0x5da83e:0x86c93f,.35,3);
for(let i=0;i<6;i++)B.frond(0,.1,0,i*1.047+.5,.9+(i%2)*.14,.56,.95,i%2?0x9ccf4a:0x74bc44,.4,3);
for(let i=0;i<4;i++){const a=i*1.57+.4;B.blade(Math.cos(a)*.1,Math.sin(a)*.1,a,.42,.07,.16,0x9ccf4a,.45)}}
// capim em tufo: lâminas agrupadas com curvatura e variação de cor (sem palitos/placas)
else if(kind=='grass'){for(let i=0;i<VEG.grass.blades;i++){const a=i*2.4+.3,d=.05+(i%4)*.15,
h=.44+((i*37)%10)/10*.16;B.blade(Math.cos(a)*d,Math.sin(a)*d,a,h,.13,.2+((i*53)%10)/10*.3,GRASS_COLORS[i%5],.42)}
for(let i=0;i<3;i++){const a=i*2.1+1;B.blade(Math.cos(a)*.24,Math.sin(a)*.24,a,.36,.095,.36,0xd8c96e,.5)}}
// arbusto cheio: volumes facetados em camadas (base escura → topo claro) + florzinhas
else if(kind=='bush'){B.rock(0,.3,0,.95,.35,.88,0x558c36,3,0);B.rock(.65,.24,.3,.62,.29,.56,0x65a83e,4,0);
B.rock(-.65,.22,-.24,.56,.27,.54,0x6cb84a,5,0);B.rock(.08,.5,-.08,.62,.29,.56,0x7cc24a,6,0);B.rock(-.32,.44,.4,.48,.25,.46,0x93d44e,7,0);
for(let i=0;i<4;i++){const a=i*2.4+.6,x=Math.cos(a)*.6,z=Math.sin(a)*.55,y=.56+(i%3)*.1;
for(let k=0;k<4;k++)B.petal(x,y,z,k*1.57+a,.075,i%2?0xffd23e:0xff8fb0,.03,.2);
B.disc(x,y+.015,z,.028,0xffb52e,.02,5,.2)}}
// folha larga modelada em roseta arqueada
else if(kind=='broad')for(let i=0;i<VEG.broad.leaves;i++){const a=i*.898+.3;
B.leafBlade(Math.cos(a)*.08,Math.sin(a)*.08,a,.95+(i%3)*.14,.78+(i%2)*.16,.37,i%2?0x4c9a3e:0x6cb84a,.3)}
// taboa/junco da margem: lâminas altas com espiga marrom
else if(kind=='reeds'){for(let i=0;i<7;i++){const a=i*.9+.4,x=(i%3-1)*.3,z=((i/3|0)-1)*.3;
B.blade(x,z,a,1.5+((i*41)%10)/10*.42,.085,.14+(i%3)*.06,i%3?0x7aa84a:0xb2bc66,.38,-.55)}
for(let i=0;i<3;i++){const x=(i-1)*.34,z=(i%2-.5)*.4;B.stem(x,z,1.62,.08,0x6d9a44,-.55);
B.berry(x+.08,1.12,z+.02,.065,.17,.065,0x7a4a26,.3)}}
// capim seco da praia em tufo baixo
else if(kind=='shore')for(let i=0;i<9;i++){const a=i*.7+.2,d=.05+(i%3)*.1;
B.blade(Math.cos(a)*d,Math.sin(a)*d,a,.3+((i*31)%10)/10*.18,.085,.24,i%2?0xd0cc84:0xbdbb6e,.45)}
// vitória-régia: discos modelados + flor de pétalas
else if(kind=='lily'){for(let i=0;i<4;i++){const a=i*1.7,x=Math.cos(a)*.68*(i>0),z=Math.sin(a)*.68*(i>0);
B.disc(x,0,z,.34+(i%2)*.08,i%2?0x5da84c:0x74bc44,-.025,7,0)}
for(let k=0;k<VEG.flower.petals;k++)B.petal(.14,.05,.1,k*1.047,.13,0xffa8c8,.07,0);
B.disc(.14,.075,.1,.045,0xffd23e,.03,6,0)}
else if(kind=='roots')for(let i=0;i<4;i++){const a=i*1.6+.4,c=Math.cos(a),s=Math.sin(a);B.tube([V(0,.05,0),V(c*.9+s*.3,.35,s*.9-c*.3),V(c*2,-.15,s*2)],[.2,.13,.04],4,0x55412e)}
else if(kind=='litter')for(let i=0;i<9;i++){const a=i*2.4,d=.2+(i%4)*.35;B.card(V(Math.cos(a)*d,.03+i*.004,Math.sin(a)*d),V(Math.sin(a)*.4,0,Math.cos(a)*.4),V(Math.cos(a)*.45,.02,-Math.sin(a)*.45),'leaf',i%2?0xc49a4a:DRY,0,V(0,1,0))}
else if(kind=='twigs')for(let i=0;i<4;i++){const a=i*1.9;B.tube([V(Math.cos(a)*.2,.06,Math.sin(a)*.2),V(Math.cos(a+.3)*.9,.1+i*.03,Math.sin(a+.3)*.9),V(Math.cos(a)*1.4,.05,Math.sin(a)*1.4)],[.06,.045,.02],3,0x6e5a42)}
else if(kind=='pebbles')for(let i=0;i<5;i++){const a=i*2.3;B.rock(Math.cos(a)*(i*.22),.07,Math.sin(a)*(i*.22),.3-(i*.03),.2,.26,0x8b877c,20+i,0)}
// flores modeladas: caule + centro + pétalas em cores vivas, folhas na base e um botão
else if(kind=='flower'){for(let i=0;i<VEG.flower.heads;i++){const a=i*2.4+.5,d=.16+(i%3)*.17,
x=Math.cos(a)*d,z=Math.sin(a)*d,h=.5+((i*43)%10)/10*.18,lean=.07;
B.stem(x,z,h,lean,0x4f9e38);const hx=x+lean,hz=z+lean*.3,hy=h-.02;
for(let k=0;k<VEG.flower.petals;k++)B.petal(hx,hy,hz,k*1.047+i,.14,FLOWER_COLORS[i%5],.045,.32);
B.disc(hx,hy+.012,hz,.055,0xffb52e,.038,6,.32)}
B.stem(-.3,.22,.36,.05,0x4f9e38);B.berry(-.25,.36,.24,.055,.075,.055,0xff5f9e,.3);
for(let i=0;i<4;i++){const a=i*1.57+.8;B.blade(Math.cos(a)*.18,Math.sin(a)*.18,a,.3,.09,.22,0x5da83e,.4)}}
// arbusto comestível cheio em camadas, com frutas facetadas bem visíveis
else if(kind=='food'){B.rock(0,.46,0,.95,.44,.88,0x6da83a,7,0);B.rock(.72,.36,.3,.62,.34,.56,0x7cb844,8,0);
B.rock(-.7,.34,-.34,.58,.32,.54,0x84b83e,9,0);B.rock(.05,.7,-.05,.6,.33,.55,0x93c244,10,0);B.rock(-.34,.62,.42,.46,.28,.44,0xaad654,11,0);
for(let i=0;i<12;i++){const a=i*2.4,d=.55+(i%3)*.28;
B.berry(Math.cos(a)*d,.54+(i%5)*.11,Math.sin(a)*d,.1,.1,.1,i%4?0xe04438:0xff7a45,.18)}}
return B.done()}
