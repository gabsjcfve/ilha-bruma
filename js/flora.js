// Geometrias e texturas procedurais próprias da Ilha Bruma (nenhum arquivo externo).
import * as T from 'three';
import {hash} from './world.js';
import {FOLIAGE,VEG,FLOWER_COLORS,GRASS_COLORS,vertexAO} from './palette.js';

// atlas 3×2: casca, folhas, cor sólida / fronde, capim, gradiente (lâminas e pétalas modeladas)
export function atlas(){const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d');let n=0;const r=()=>hash(n++,7,3);
// casca (0,0): opaca, com veios; etapa4: fissuras verticais escuras e
// cristas claras ao lado (tronco antigo lê rugoso de perto, sem triângulo novo)
g.fillStyle='#c9c9c9';g.fillRect(0,0,256,256);for(let i=0;i<420;i++){const v=110+r()*145|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(r()*256,r()*256,1+r()*5,6+r()*44)}
for(let i=0;i<90;i++){const x=r()*256,y=r()*200,h=34+r()*90;g.fillStyle='rgba(38,30,22,.55)';g.fillRect(x,y,1.5+r()*2.5,h);
g.fillStyle='rgba(255,250,235,.5)';g.fillRect(x+2.5+r()*2,y+3,1.2,h*.8)}
for(let i=0;i<130;i++){const v=86+r()*60|0;g.fillStyle=`rgba(${v*.8|0},${v},${v*.55|0},.35)`;g.fillRect(r()*256,196+r()*60,2+r()*6,2+r()*5)} // musgo na base do tile
const leaf=(x,y,a,l,w,v)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${v*.93|0},${v},${v*.85|0})`;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.5,-w,l,0);g.quadraticCurveTo(l*.5,w,0,0);g.fill();
g.strokeStyle='rgba(60,60,40,.35)';g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()};
// folhas (1,0): cacho arredondado em camadas (etapa4): miolo escuro de
// sombra, meio tom e pontas claras na borda — copa com volume, não placa
for(let i=0;i<120;i++){const a=r()*6.283,d=Math.sqrt(r())*78;leaf(384+Math.cos(a)*d,128+Math.sin(a)*d,a+(r()-.5)*2,22+r()*20,8+r()*5,74+r()*52|0)}
for(let i=0;i<170;i++){const a=r()*6.283,d=26+Math.sqrt(r())*78;leaf(384+Math.cos(a)*d,128+Math.sin(a)*d,a+(r()-.5)*2,20+r()*20,7+r()*5,128+r()*92|0)}
for(let i=0;i<70;i++){const a=r()*6.283,d=82+r()*30;leaf(384+Math.cos(a)*d,128+Math.sin(a)*d,a+(r()-.5)*1.4,15+r()*14,5+r()*4,205+r()*50|0)}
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

// Cinema item 2: mapa de normais procedural a partir de um desenho de
// altura em canvas (Sobel), sem arquivo externo. draw(g,w,h) pinta cinzas
// (claro = alto) sobre fundo médio; as bordas fecham (tile sem emenda).
export function heightNormal(w,h,draw,strength=2){
const c=document.createElement('canvas');c.width=w;c.height=h;
const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,w,h);draw(g,w,h);
const src=g.getImageData(0,0,w,h).data,out=g.createImageData(w,h);
const H=(x,y)=>src[(((y+h)%h)*w+((x+w)%w))*4]/255;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
const dx=(H(x-1,y)-H(x+1,y))*strength,dy=(H(x,y+1)-H(x,y-1))*strength;
const inv=1/Math.sqrt(dx*dx+dy*dy+1);
out.data[i]=255*(dx*inv*.5+.5);out.data[i+1]=255*(dy*inv*.5+.5);
out.data[i+2]=255*inv;out.data[i+3]=255}
g.putImageData(out,0,0);
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
// normais do atlas da vegetação, no mesmo layout do atlas de cor:
// casca com sulcos/fendas (serve p/ tronco e pedra, que usam o tile da
// casca), folha com relevo leve, fronde/capim quase planos, sólido plano.
export function atlasNormal(){let n=0;const r=()=>hash(n++,11,5);
return heightNormal(768,512,g=>{
for(let i=0;i<260;i++){const v=40+r()*180|0;g.fillStyle=`rgb(${v},${v},${v})`;
g.fillRect(r()*256,r()*80-20,2+r()*7,180+r()*160)}
for(let i=0;i<70;i++){const v=30+r()*60|0;g.fillStyle=`rgb(${v},${v},${v})`;
g.fillRect(r()*256,r()*256,1.5+r()*3,30+r()*90)}
for(let i=0;i<160;i++){const a=r()*6.283,d=Math.sqrt(r())*95,v=105+r()*45|0;
g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();
g.ellipse(384+Math.cos(a)*d,128+Math.sin(a)*d,10+r()*14,4+r()*5,a,0,7);g.fill()}
for(let i=0;i<90;i++){const v=118+r()*22|0;g.fillStyle=`rgb(${v},${v},${v})`;
g.fillRect(r()*512,256+r()*256,2+r()*4,20+r()*60)}},2.2)}

// shrink: fração da altura mantida colado no jogador (shader em scenery.js); 1 = sólido/árvore
function builder(shrink=1,aoH=2.2){const P=[],Nn=[],U=[],C=[],W=[],S=[],I=[],col=new T.Color(),v=new T.Vector3();
const vert=(p,n,u,c,w)=>{P.push(p.x,p.y,p.z);Nn.push(n.x,n.y,n.z);U.push(u[0],u[1]);col.set(c);C.push(col.r,col.g,col.b);W.push(w);S.push(shrink);return P.length/3-1};
const B={
// tronco/galho: lista de pontos e raios
tube(pts,radii,sides,color,sway=0,tile='bark'){const rings=[];for(let i=0;i<pts.length;i++){const d=new T.Vector3().subVectors(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]).normalize(),a=new T.Vector3(1,0,0);if(Math.abs(d.x)>.9)a.set(0,0,1);const x=a.cross(d).normalize(),z=new T.Vector3().crossVectors(d,x);const ring=[];
for(let s=0;s<=sides;s++){const t=s/sides*6.283,n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z,Math.sin(t)),wob=1+(hash(i,s%sides,5)-.5)*.25;
ring.push(vert(pts[i].clone().addScaledVector(n,radii[i]*wob),n,tile=='solid'?[SOLID[0]+(s/sides-.5)*.08,SOLID[1]+(i%2-.5)*.08]:[UV.bark[0]+.01+.31*s/sides,UV.bark[1]+.02+.46*(i%2)],color,sway*i/pts.length))}rings.push(ring)}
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
rock(x,y,z,rx,ry,rz,color,seed,detail=1,moss=true){const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,start=P.length/3,[u,w]=UV.bark;
const verts=[];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=.72+hash(Math.round(v.x*50),Math.round(v.y*50)*7+Math.round(v.z*50),seed)*.55;verts.push(new T.Vector3(x+v.x*rx*k,y+v.y*ry*k,z+v.z*rz*k))}
for(let i=0;i<verts.length;i+=3){const n=new T.Vector3().subVectors(verts[i+1],verts[i]).cross(new T.Vector3().subVectors(verts[i+2],verts[i])).normalize(),base=new T.Color(color);
if(moss){ // 2.0 estratos: faixa clara/escura por altura local (penhasco/cânion leem em camadas)
 const band=Math.floor((verts[i].y-y)/Math.max(.5,ry*.55)+seed)%2;base.offsetHSL(band?.012:-.008,band?.03:-.02,band?.045:-.05)}
if(moss&&n.y>.65)base.lerp(new T.Color(MOSS),.55);
for(let k=0;k<3;k++)I.push(vert(verts[i+k],n,[u+.02+.28*(k==1),w+.05+.4*(k==2)],base,0))}g.dispose();return start},
// fita arqueada por fileiras [distância, altura, meia-largura]: lâmina/folha com volume e curvatura
ribbon(x,y,z,a,rows,color,sway){const dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),side=new T.Vector3(-dir.z,0,dir.x),
n=new T.Vector3(-dir.x*.35,1,-dir.z*.35).normalize();let prev;
rows.forEach(([d,h,w],i)=>{const t=i/(rows.length-1),c=new T.Vector3(x,y+h,z).addScaledVector(dir,d);
const a0=vert(v.copy(c).addScaledVector(side,-w),n,[5/6-.035,.02+t*.46],color,sway*t),
a1=vert(v.copy(c).addScaledVector(side,w),n,[5/6+.035,.02+t*.46],color,sway*t);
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
l=vert(v.copy(c).addScaledVector(dir,r*.55).addScaledVector(side,r*.44).add(new T.Vector3(0,lift*.45,0)),n,[SOLID[0]-.035,SOLID[1]+.02],color,sway),
t=vert(v.copy(c).addScaledVector(dir,r).add(new T.Vector3(0,lift,0)),n,[SOLID[0],SOLID[1]+.045],color,sway),
rr=vert(v.copy(c).addScaledVector(dir,r*.55).addScaledVector(side,-r*.44).add(new T.Vector3(0,lift*.45,0)),n,[SOLID[0]+.035,SOLID[1]+.02],color,sway);
I.push(b,l,t,b,t,rr)},
// disco com cúpula: centro da flor, folha de vitória-régia
disc(cx,cy,cz,r,color,dome=.03,n=6,sway=.25){const up=new T.Vector3(0,1,0),c=vert(new T.Vector3(cx,cy+dome,cz),up,SOLID,color,sway),ring=[];
for(let i=0;i<n;i++){const a=i/n*6.283;ring.push(vert(new T.Vector3(cx+Math.cos(a)*r,cy,cz+Math.sin(a)*r),up,[SOLID[0]+Math.cos(a)*.04,SOLID[1]+Math.sin(a)*.04],color,sway))}
for(let i=0;i<n;i++)I.push(c,ring[i],ring[(i+1)%n])},
// baga/botão octaédrico facetado
berry(x,y,z,rx,ry,rz,color,sway=.25){const pts=[[0,ry,0],[rx,0,0],[0,0,rz],[-rx,0,0],[0,0,-rz],[0,-ry,0]].map(q=>new T.Vector3(x+q[0],y+q[1],z+q[2]));
for(const f of[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]]){
const n=new T.Vector3().subVectors(pts[f[1]],pts[f[0]]).cross(new T.Vector3().subVectors(pts[f[2]],pts[f[0]])).normalize();
for(const k of f)I.push(vert(pts[k],n,[SOLID[0]+(pts[k].x-x)*.12,SOLID[1]+(pts[k].z-z)*.12],color,sway))}},
// caule fino modelado (flor, taboa)
stem(x,z,h,lean,color,y0=-.04){B.tube([new T.Vector3(x,y0,z),new T.Vector3(x+lean*.4,y0+h*.55,z+lean*.2),
new T.Vector3(x+lean,y0+h,z+lean*.3)],[.034,.027,.019],3,color,.3,'solid')},
done(){for(let i=0;i<P.length/3;i++){const f=vertexAO(P[i*3+1],Nn[i*3+1],aoH);C[i*3]*=f;C[i*3+1]*=f;C[i*3+2]*=f}
const g=new T.BufferGeometry();for(const[n,a,s]of[['position',P,3],['normal',Nn,3],['uv',U,2],['color',C,3],['sway',W,1],['shrink',S,1]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));g.setIndex(I);g.computeBoundingSphere();return g}};return B}

const V=(x,y,z)=>new T.Vector3(x,y,z);
const{bark:BARK,bark2:BARK2,dark:DARK,leaf:LEAF,leaf2:LEAF2,leaf3:LEAF3,dry:DRY,stone:STONE,moss:MOSS}=FOLIAGE;
function buttress(B,r,h,col,n=5){for(let i=0;i<n;i++){const a=i*6.283/n+.3,c=Math.cos(a),s=Math.sin(a);B.tube([V(c*r*2.6,-.2,s*r*2.6),V(c*r*1.3,h*.35,s*r*1.3),V(c*r*.6,h,s*r*.6)],[r*.12,r*.3,r*.22],4,col)}}
function branches(B,y,n,len,rise,rad,col,leafR,leaf,seed){for(let i=0;i<n;i++){const a=i*2.4+hash(seed,i,3),c=Math.cos(a),s=Math.sin(a),l=len*(.7+hash(seed,i,4)*.6),yy=y+(i/n-.5)*len*.7,e=V(c*l,yy+rise,s*l);
B.tube([V(0,yy-1,0),V(c*l*.5,yy+rise*.8,s*l*.5),e],[rad,rad*.6,rad*.3],4,col,.15);B.clump(e.x,e.y+.4,e.z,leafR*(.8+hash(seed,i,5)*.5),leaf,.5,seed+i)}}
function vines(B,n,r,top,low,seed){for(let i=0;i<n;i++){const a=i*2.1+seed,d=r*(.5+hash(seed,i,6)*.7),h=(top-low)*(.5+hash(seed,i,7)*.5);B.card(V(Math.cos(a)*d,top-h,Math.sin(a)*d),V(.7,0,.5),V(0,h,0),'grass',0x6d8a44,.05,null,1)}}

// cada espécie: versão completa (perto) e simplificada (longe).
// Item 3: variantes de silhueta (palette SOLID_VARIANTS) escolhidas pelo
// tint da instância — mesma posição/colisão, copa/tronco distintos.
const BONE=0xe9dec4,EGG=0xf4e7c9;
function dots(B,cx,cy,cz,r,n,color,seed,sway=.4,sz=.16){for(let i=0;i<n;i++){const a=i*2.4+seed,
d=r*(.45+hash(seed,i,9)*.55);B.berry(cx+Math.cos(a)*d,cy+(hash(seed,i,10)-.5)*r*.8,
cz+Math.sin(a)*d,sz,sz,sz,i%4?color:0xffd23e,sway)}}
// etapa4 — assinaturas baratas reutilizadas (triângulos contados no teste):
// fungo-prateleira (disco achatado, 5 tri), arco de raiz (tubo 3 lados,
// 12 tri), espigão de galho morto (tubo 4 lados, 16 tri), saia seca de
// palmeira/cycad (frondes caídas de 2 segmentos, 4 tri cada)
function shelves(B,x,y,z,n,seed){for(let i=0;i<n;i++){const a=i*2.2+seed;
B.disc(x+Math.cos(a)*.55,y+i*.34,z+Math.sin(a)*.55,.4-(i%3)*.07,i%2?0xe8dcc0:0xd96a26,.05,5,0)}}
function rootArches(B,n,r,h,col,seed){for(let i=0;i<n;i++){const a=i*6.283/n+seed,c=Math.cos(a),s=Math.sin(a);
B.tube([V(c*r*.4,h,s*r*.4),V(c*r*1.25,h*.55,s*r*1.25),V(c*r*1.9,-.7,s*r*1.9)],[r*.14,r*.11,r*.05],3,col)}}
function deadSpike(B,x,y,z,lean,h,col,sides=4){B.tube([V(x,y,z),V(x+lean*.5,y+h*.55,z+lean*.2),V(x+lean,y+h,z+lean*.35)],[.3,.17,.04],sides,col,0,'solid')}
function drySkirt(B,x,y,z,n,len,col){for(let i=0;i<n;i++)B.frond(x,y,z,i*6.283/n+.4,len,.85,-1.05,col,.35,2)}
function rib(B,x,r,h,tilt,col){const pts=[];for(let i=0;i<=5;i++){const t=i/5*Math.PI;
pts.push(V(x+tilt*Math.sin(t),Math.sin(t)*h,Math.cos(t)*r))}B.tube(pts,pts.map((_,i)=>.13-Math.abs(i-2.5)*.02),4,col,0,'solid')}
function skull(B,x,y,z,s,far){B.rock(x,y+.55*s,z,1.05*s,.72*s,.8*s,BONE,160,far?0:1,false);
B.tube([V(x+.7*s,y+.35*s,z),V(x+1.7*s,y+.22*s,z+.1*s)],[.34*s,.2*s],4,BONE,0,'solid'); // focinho
if(!far){B.berry(x+.45*s,y+.72*s,z+.62*s,.2*s,.24*s,.12*s,0x3a3226,0); // órbita
B.berry(x+.45*s,y+.72*s,z-.62*s,.2*s,.24*s,.12*s,0x3a3226,0);
for(let i=0;i<4;i++)B.berry(x+(1+i*.24)*s,y+.06*s,z+(i%2?.16:-.16)*s,.07*s,.16*s,.07*s,BONE,0)}} // dentes
export function solidGeometry(kind,far,variant=0){const B=builder(),q=far?4:7,v=variant;
const stem=(h,r,col,lean=0)=>B.tube([V(0,-.6,0),V(lean*.3,h*.4,0),V(lean*.6,h*.72,lean*.3),V(lean,h,lean*.2)],[r*1.35,r*.85,r*.65,r*.3],q,col);
if(kind=='tall'){ // mata: guarda-chuva / emergente em camadas / bifurcada inclinada
 if(v==1){stem(23,.5,BARK,.3);if(far){B.clump(.3,22.4,0,5.2,LEAF,.3,21);B.clump(.3,17.6,0,3.8,LEAF2,.25,22)}
  else{buttress(B,.5,2.4,BARK);branches(B,20.5,6,4.5,1.05,.2,BARK,2.3,LEAF,61);B.clump(.3,24.2,0,3.5,LEAF3,.55,23);B.clump(-3,19,1.2,2.1,LEAF2,.5,24);vines(B,5,3,20,7,3)}} // emergente: copa achatada sobre a mata, cortinas de musgo
 else if(v==2){B.tube([V(0,-.6,0),V(.6,7,.2),V(2.4,14,.6),V(3.6,18,.8)],[.85,.6,.42,.24],q,BARK);
  B.tube([V(.4,6.4,.1),V(-1.6,11,-.6),V(-3,15,-1)],[.42,.3,.18],q,BARK);
  if(far){B.clump(3.6,18.6,.8,4.6,LEAF2,.3,25);B.clump(-3,15.6,-1,3.6,LEAF,.3,26)}
  else{buttress(B,.6,2.6,BARK);rootArches(B,2,1.5,1.7,BARK,.8);branches(B,16.5,5,3.4,1.4,.18,BARK,2.1,LEAF2,71);B.clump(3.8,19.6,.8,3,LEAF,.55,27);B.clump(-3.2,16.4,-1,2.6,LEAF3,.55,28);vines(B,6,3.4,16,5,4)}} // bifurcada com raízes em arco e musgo na forquilha
 else{stem(19,.55,BARK,.8);if(far){B.clump(.8,19.4,0,6,LEAF2,.3,1);B.clump(-2.6,16.2,1,3.2,LEAF,.25,14)}else{buttress(B,.55,2.6,BARK);branches(B,17,7,4.7,1.5,.22,BARK,2.5,LEAF2,11);B.clump(.8,21,0,3.3,LEAF,.6,2);B.clump(-3.1,18.4,1.3,2,LEAF3,.5,15);vines(B,6,3.2,17,5.5,1);
  // 2.0 epífitas: bromélias agarradas ao tronco (etapa4: 2 maiores em vez de 3)
  for(let i=0;i<2;i++){const a=i*2.6+.7,y=6+i*4.6,x=Math.cos(a)*.78+.3,z=Math.sin(a)*.78;
   for(let k=0;k<5;k++)B.petal(x,y,z,k*1.257+a,.62,i%2?0x74bc44:0x5da83e,.26,.25);
   B.berry(x,y+.17,z,.16,.2,.16,0xff7a45,.25)}}}}
else if(kind=='tall2'){ // floresta: redonda / florida / troncos múltiplos
 if(v==1){stem(14,.55,BARK2,-.5);if(far){B.clump(-.5,14.2,0,5.4,0x8ac45a,.3,31)} // florida lê mais clara de longe
  else{branches(B,11.5,7,3.8,1.5,.22,BARK2,2.2,LEAF3,81);B.clump(-.5,15.4,0,3,LEAF,.6,32);
  B.clump(2.6,12.8,1.2,1.9,0x7ab84a,.5,39);B.clump(-3,13,-1,1.8,LEAF2,.5,40);
  dots(B,-.5,14.6,0,3.6,10,0xff8fb0,33,.4,.24);dots(B,1.8,12.6,1,2.4,5,0xffd23e,34,.4,.22)}} // etapa4: flores maiores e menos (era 24 bagas)
 else if(v==2){for(const[dx,dz,lean]of[[0,0,.9],[-.9,.5,-1.4],[.8,-.7,1.8]])
   B.tube([V(dx,-.6,dz),V(dx+lean*.4,5,dz),V(dx+lean,10.5,dz+lean*.2)],[.42,.3,.16],q,BARK2);
  if(far)B.clump(0,11.5,0,6,LEAF,.3,35);
  else{rootArches(B,2,1.7,1.5,BARK2,.5);branches(B,10,6,4.4,1.1,.18,BARK2,2.3,LEAF,91);B.clump(0,13,0,3.4,LEAF3,.55,36);B.clump(-3.4,11,1.4,2.2,LEAF2,.5,37);B.clump(3.6,11.4,-1.6,2.2,LEAF,.5,38);vines(B,3,3,10.5,4,6)}}
 else{stem(15,.6,BARK2,-.7);if(far){B.clump(-.7,14.5,0,5.6,LEAF,.3,3);B.clump(.5,11,0,3.6,LEAF2,.2,4)}else{rootArches(B,2,1.7,1.6,BARK2,.9);branches(B,12.5,8,4,1.4,.24,BARK2,2.3,LEAF,23);B.clump(-.7,16,0,3.2,LEAF3,.6,5);branches(B,8,3,2.6,.6,.14,BARK2,1.5,LEAF2,31);vines(B,3,2.8,12,5,7)}}}
else if(kind=='ancient'){ // etapa4: v0 = anciã de dossel com espigão morto; v1 = anciã oca
 if(v==1){ // 2.0: anciã oca — tronco vazado, copa esparsa, fungos na base
  B.tube([V(0,-.6,0),V(.4,5,.2),V(-.3,10,-.2),V(.2,13.5,0)],[2.2,1.8,1.35,.8],q,DARK);
  if(far){B.clump(0,15.5,0,7.5,LEAF2,.2,16);B.clump(-4.5,12.5,-1,4,LEAF,.2,17);deadSpike(B,.2,13.2,0,1.6,4.2,0x8d8474,3)}
  else{buttress(B,2.1,5.5,DARK,7);rootArches(B,3,2.6,2.6,DARK,.4);
   B.berry(.9,3.4,1.55,.95,1.7,.5,0x241a10,0); // boca oca escura
   B.tube([V(-.6,5.1,1.7),V(.9,5.6,1.95),V(2.2,4.9,1.5)],[.3,.36,.28],4,DARK,0,'solid'); // lábio do oco
   deadSpike(B,.2,13,0,1.8,4.6,0x8d8474); // galho morto saindo da copa esparsa
   branches(B,12,8,7,2.6,.5,DARK,3,LEAF2,43);B.clump(0,16.5,0,4.2,LEAF,.4,18);
   B.clump(-5.5,13.5,-2,3,LEAF3,.4,19);vines(B,10,6,12.5,2.5,5);
   shelves(B,1.9,.7,1.2,4,.6);shelves(B,-2.1,1,-.9,3,2.4); // fungos-prateleira no tronco
   for(let i=0;i<5;i++){const a=i*2.5+.6;B.clump(Math.cos(a)*3.8,1,Math.sin(a)*3.8,.85,0x5da244,0,55+i)}}}
 else{stem(14,1.9,DARK,.5);if(far){B.clump(0,17,0,9,LEAF2,.2,6);B.clump(4,13,1,4.5,LEAF,.2,7);deadSpike(B,.5,15.5,0,-2,5,0x8d8474,3)}
 else{buttress(B,1.9,5,DARK,7);rootArches(B,3,2.7,2.4,DARK,1.1);branches(B,13,11,8.4,2.4,.6,DARK,3.4,LEAF2,41);B.clump(0,18.5,0,5,LEAF,.4,8);
 B.clump(-6.4,15,-2,3.6,LEAF3,.4,9);B.clump(6.9,15.5,2,3.6,LEAF,.4,10);vines(B,12,7.4,14,1.8,2);
 deadSpike(B,.5,16,0,-2.2,5.4,0x8d8474);B.berry(-1.5,6.5,1.7,.7,1.05,.42,0x2e2118,0); // nó oco escuro
 dots(B,0,17.5,0,6.8,10,0xffa8c8,42,.3,.26);for(let i=0;i<5;i++){const a=i*2.5; // raízes com musgo
  B.clump(Math.cos(a)*3.6,1,Math.sin(a)*3.6,.85,0x5da244,0,50+i)}}}}
else if(kind=='small'){ // planície/clareira: redonda / cônica em camadas / frutífera larga
 if(v==1){stem(5.4,.22,DARK,.2);for(let i=0;i<(far?2:4);i++)B.clump(.2,3.6+i*1.5,0,2.3-i*.45,i%2?0x3a7048:0x47855a,.5,60+i);
  if(!far)for(let i=0;i<3;i++){const a=i*2.4;B.berry(Math.cos(a)*1.5,4.4+(i%2)*1.4,Math.sin(a)*1.5,.2,.26,.2,0x8a6a3e,.3)}} // conífera de altitude: verde-azulada com pinhas
 else if(v==2){stem(4.6,.3,BARK2,.7);if(far)B.clump(.7,5.4,0,3.2,LEAF,.35,65);
  else{branches(B,4.2,5,3,.7,.14,BARK2,1.7,LEAF,101);B.clump(.7,6.2,0,2.2,LEAF3,.55,66);B.clump(-1.7,5.2,-.8,1.4,LEAF2,.5,68);dots(B,.7,5.6,0,2.8,9,0xff7a45,67,.4,.21)}}
 else{stem(6,.25,BARK2,.5);B.clump(.5,6.4,0,far?2.6:2,LEAF3,.6,9);if(!far){branches(B,4.6,3,2.2,.7,.1,BARK2,1.25,LEAF,103);B.clump(-.9,5,.6,1.3,LEAF,.6,10);B.clump(1.2,4.6,-.7,1.2,LEAF2,.6,11);B.clump(.4,.55,.5,.7,0x5da244,0,12);
  for(let i=0;i<3;i++){const a=i*2.1;B.tube([V(Math.cos(a)*.3,-.15,Math.sin(a)*.3),V(Math.cos(a)*1.15,.12,Math.sin(a)*1.15)],[.11,.04],3,BARK2)}}}} // raízes expostas com musgo
else if(kind=='palm'){ // praia/rio (etapa4): palmeira-real ereta / coqueiro inclinado / touceira
 if(v==2){for(const[dx,dz,h,lean]of[[0,0,8.6,1.6],[-1.1,.7,6.2,-1.2],[.9,-.8,5,2.4]]){
   B.tube([V(dx,-.6,dz),V(dx+lean*.4,h*.5,dz),V(dx+lean,h,dz+lean*.2)],[.42,.3,.18],q,0x8a7456);
   const nf=far?4:7;for(let i=0;i<nf;i++)B.frond(dx+lean,h,dz+lean*.2,i*6.283/nf+dx,4.4,far?1.9:1.5,.3+(i%3)*.18,i%2?0x6fae3e:0x5da84c,.72,far?2:3);
   if(!far){drySkirt(B,dx+lean,h-.25,dz+lean*.2,2,2.4,0xa89858);
   for(let i=0;i<3;i++){const a=i*2.1;B.berry(dx+lean+Math.cos(a)*.4,h-.5,dz+lean*.2+Math.sin(a)*.4,.27,.31,.27,0x9ab84a,.2)}}}}
 else if(v==1){B.tube([V(0,-.6,0),V(.8,3.4,.2),V(2.4,6.6,.5),V(4.2,8.6,.7)],[.5,.38,.3,.2],q,0x8a7456);
  for(let i=0;i<(far?5:9);i++)B.frond(4.2,8.6,.7,i*6.283/(far?5:9)+.3,5.2,far?2:1.6,.12+(i%3)*.16,0x5da84c,.75,far?2:3);
  if(!far){drySkirt(B,4.2,8.3,.7,4,2.8,0xa89858);
  for(let i=0;i<6;i++){const a=i*1.05;B.berry(4.2+Math.cos(a)*.45,8.05,.7+Math.sin(a)*.45,.3,.34,.3,i%2?0x7a9a3a:0x9ab84a,.2)}}}
 else{stem(10.4,.32,0x9a8468,.7); // palmeira-real: tronco claro ereto, coroa verde e saia seca
  B.tube([V(.62,9.6,.14),V(.7,10.55,.16)],[.34,.24],far?3:5,0x5da84c,0,'solid'); // bainha verde sob a copa
  for(let i=0;i<(far?5:8);i++)B.frond(.7,10.5,.16,i*6.283/(far?5:8)+(i%2)*.2,5.1,far?2:1.6,.42+(i%3)*.16,i%2?0x74bc44:0x5da84c,.7,far?2:3);
  drySkirt(B,.7,10.1,.16,far?2:5,3,0xa89858);
  if(!far)for(let i=0;i<4;i++){const a=i*1.57+.4;B.berry(.7+Math.cos(a)*.42,9.85,.16+Math.sin(a)*.42,.24,.3,.24,0xe07b2a,.2)}}}
else if(kind=='araucaria'){ // serra: andares / guarda-sol no topo
 if(v==1){stem(15,.42,DARK,.2);if(far)B.clump(.2,15.4,0,4.4,0x3a7048,.2,70);
  else{for(let i=0;i<8;i++)B.frond(.2,15.2,0,i*.785,4.8,1.7,.3,i%2?0x3a7048:0x47855a,.3,2);B.clump(.2,16.3,0,2.3,0x5da86a,.3,71);
  for(let i=0;i<4;i++)B.frond(0,9.5+i*1.6,0,i*1.7,1.8-i*.2,1,.2,0x3a7048,.2,2);
  for(let i=0;i<3;i++){const a=i*2.4+.8;B.berry(Math.cos(a)*2.6,14.6,Math.sin(a)*2.6,.32,.4,.32,0x8a6a3e,.25)}}}
 else{stem(13,.45,DARK,0);if(far){for(let i=0;i<3;i++)B.clump(0,8+i*3,0,3-i*.7,i%2?0x47855a:0x3a7048,.2,i)}else{for(let k2=0;k2<5;k2++){const y=6+k2*1.75,l=3.8-k2*.55;for(let i=0;i<6;i++)B.frond(0,y,0,i*1.047+k2*.5,l,1.3,.25,k2%2?0x3a7048:0x47855a,.25,2)}
  for(let i=0;i<5;i++){const a=i*2.4;B.berry(Math.cos(a)*2.2,9.5+(i%3)*1.6,Math.sin(a)*2.2,.3,.38,.3,0x8a6a3e,.25)}}}} // pinhas
else if(kind=='swamp'){ // pântano (etapa4): mangue de arcos+barba / cipreste de joelhos
 B.tube([V(0,-.8,0),V(.9,2,.3),V(-.5,4.4,-.4),V(.7,6.8,.2),V(.2,8.6,0)],[1,.62,.5,.34,.15],q,DARK);
 if(v==1){for(let i=0;i<(far?4:8);i++){const a=i*.8+.4,d=1.7+(i%3)*.8; // joelhos saindo da água
   B.tube([V(Math.cos(a)*d,-.7,Math.sin(a)*d),V(Math.cos(a)*d,1.15+(i%3)*.4,Math.sin(a)*d)],[.3,.05],3,DARK)}
  if(far){B.clump(.2,8.6,0,3.4,0x7a9a4a,.2,72);B.clump(.2,10.2,0,2,0x8ab85a,.2,74)} // copa cônica de cipreste de longe
  else{rootArches(B,3,1.4,1.9,DARK,.7);branches(B,6.8,5,2.7,1.3,.18,DARK,1.6,0x7a9a4a,111);B.clump(.2,9.6,0,2.2,0x8ab85a,.4,73);B.clump(.2,11,0,1.3,0x9ccf6a,.4,74);
  for(let i=0;i<4;i++){const a=i*2.4+.5;B.card(V(Math.cos(a)*1.9,4.6+(i%2)*.8,Math.sin(a)*1.9),V(.9,0,.5),V(0,3,0),'grass',0xb8c894,.05,null,.8)}}} // barba pálida
 else if(far){B.clump(.3,8.2,0,4.4,0x6d8a44,.2,13);B.clump(-2.2,6.8,1,2.4,0x7a9a4a,.2,75)} // mangue: copa larga e baixa
 else{buttress(B,.7,1.8,DARK,6);branches(B,6.6,5,3.8,.45,.2,DARK,1.7,0x6d8a44,51);B.clump(.2,8.6,0,2.3,0x7a9a4a,.4,76);
  for(let i=0;i<6;i++){const a=i*2.4;B.card(V(Math.cos(a)*(1.7+i%3),3.2+(i%2)*.7,Math.sin(a)*(1.7+i%3)),V(1.2,0,.65),V(0,3.9,0),'grass',i%2?0xa8bc84:0xc4d4a0,.05,null,.8)}
  // 2.0 mangue: raízes em arco saindo do tronco e mergulhando na água
  rootArches(B,5,2.1,2.6,DARK,.5);
  for(let i=0;i<5;i++){const a=i*1.45+1.1,d=2.6+(i%2)*.9; // pneumatóforos espetando da lama
   B.tube([V(Math.cos(a)*d,-.7,Math.sin(a)*d),V(Math.cos(a)*d,.75+(i%3)*.3,Math.sin(a)*d)],[.13,.03],3,0x6a5138)}}}
else if(kind=='dead'){ // seca (etapa4): esqueleto de galhos / quebrada com lascas
 if(v==1){B.tube([V(0,-.6,0),V(.3,3.4,.1),V(.55,6.2,.2)],[.62,.45,.3],q,0x8d8474);
  for(let i=0;i<(far?2:5);i++){const a=i*1.9;B.tube([V(.55,6,.2),V(.55+Math.cos(a)*.95,7.1+(i%3)*.55,.2+Math.sin(a)*.95)],[.14,.03],3,0x9a9182)} // lascas do topo quebrado (também de longe)
  B.tube([V(.2,3.8,0),V(2,5.2,.8),V(2.9,6.4,1.2)],[.2,.11,.03],4,0x8d8474);
  if(!far){rootArches(B,1,1.3,1.1,0x7a7264,.3);shelves(B,.45,1.6,.3,2,1.2);
   B.berry(.62,4.6,.28,.16,.22,.12,0x2e2620,0)}} // buraco de pica-pau
 else{stem(9,.45,0x8d8474,.7);for(let i=0;i<(far?2:4);i++){const a=i*2.3;B.tube([V(.3,4+i*1.2,0),V(Math.cos(a)*1.8,5.4+i*1.3,Math.sin(a)*1.8),V(Math.cos(a)*2.6,7.1+i*1.1,Math.sin(a)*2.6)],[.18,.1,.03],4,0x8d8474)}
  if(!far){B.berry(.5,5.6,.4,.15,.21,.11,0x2e2620,0);B.berry(.35,3.4,-.42,.13,.18,.1,0x2e2620,0); // buracos
   B.card(V(.55,2.2,.42),V(.5,0,.15),V(.15,1.7,.1),'bark',0xcbb894,0); // casca descolando
   rootArches(B,1,1.35,1,0x7a7264,1.4)}}}
else if(kind=='fallen'){ // tronco caído (etapa4): prato de raízes c/ samambaia ou oco c/ prateleiras
 if(v==1){B.tube([V(-4.2,.85,0),V(-1.4,1,.25),V(1.6,.95,-.2),V(4.4,.8,0)],[.95,.88,.82,.7],q,0x6a5138);
  const nr=far?5:9,ring=[];for(let i=0;i<=nr;i++){const a=i/nr*6.283;ring.push(V(4.45,.8+Math.sin(a)*.62,Math.cos(a)*.62))}
  B.tube(ring,ring.map(()=>.14),3,0x8a6a48,0,'solid');B.berry(4.42,.8,0,.1,.52,.52,0x2e2118,0); // boca oca
  if(!far){for(let i=0;i<6;i++)B.clump(-3.4+i*1.4,1.75,(i%2?.3:-.3),.5,0x5da244,0,80+i);
   shelves(B,-2.4,.9,.75,3,.4);shelves(B,1.8,.85,-.75,3,2.2); // fungos-prateleira dos dois lados
   for(let i=0;i<3;i++)B.frond(-2.6+i*2.6,1.7,(i%2?.25:-.25),i*2.1,1.15,.55,.55,0x74bc44,.3,2); // samambaia nascendo no tronco
   B.tube([V(-1,1.2,0),V(-1.8,2.6,-1),V(-2.2,3.4,-1.6)],[.2,.12,.04],4,0x6a5138)}}
 else{B.tube([V(-4.5,.5,0),V(-1.5,.75,.2),V(1.5,.7,-.2),V(4.5,.45,0)],[.8,.72,.66,.5],q,0x5d4a35);
  B.rock(-4.9,1,0,.45,1.5,1.5,0x5d4a35,90,0); // prato de raízes
  if(far)B.tube([V(1,.9,0),V(1.9,2.4,1.1)],[.2,.05],4,0x5d4a35); // galho espetado lê de longe
  else{for(let i=0;i<5;i++){const a=i*1.25;B.tube([V(-4.7,1,0),V(-5.7,1+Math.cos(a)*1.45,Math.sin(a)*1.45)],[.16,.04],3,0x5d4a35)}
   B.tube([V(1,.9,0),V(1.8,2.2,1),V(2,2.9,1.7)],[.2,.13,.05],4,0x5d4a35);
   for(let i=0;i<3;i++){const a=i*1.1-.5;B.tube([V(4.4,.45,0),V(5.3,.5+Math.cos(a)*.55,Math.sin(a)*.55)],[.11,.02],3,0x8a6a48)} // ponta lascada
   for(let i=0;i<4;i++)B.frond(-3.2+i*2.1,1.25,(i%2?.2:-.2),i*1.7+.6,1.05,.5,.5,0x86c93f,.3,2);
   for(let i=0;i<5;i++)B.clump(-3.5+i*1.7,1.25,.1,.45,0x5da244,0,i);
   shelves(B,2.9,.7,.62,3,1.1)}}}
else if(kind=='cycad'){stem(3,.35,0x6a5636,0);
 if(!far)drySkirt(B,0,2.75,0,5,1.7,0xa89858); // saia de folhas secas (2.0)
 if(v==1){for(let i=0;i<(far?5:10);i++)B.frond(0,3,0,i*6.283/(far?5:10),3.2,far?1.5:1.1,.42+(i%3)*.14,0x4c9a4c,.5,far?2:3);
  if(!far){for(let i=0;i<6;i++)B.frond(0,3.5,0,i*1.047+.5,2,.9,.75,0x74bc44,.55,3);B.berry(0,3.6,0,.42,.62,.42,0xe07b2a,.25)}}
 else{for(let i=0;i<(far?5:11);i++)B.frond(0,3,0,i*6.283/(far?5:11),3,far?1.5:1.1,.5+(i%3)*.15,i%2?0x4c9a4c:0x5da84c,.5,far?2:3);
  if(!far)B.berry(0,3.45,0,.34,.5,.34,0xc95a26,.25)}} // pinha central também na v0
else if(kind=='rock'){ // pedra facetada: bloco / laje / aglomerado com musgo
 if(v==1){B.rock(0,.5,0,2.5,.85,1.9,0xa89880,14,far?0:1);if(!far){B.rock(1.9,.9,-.7,1.1,.8,.9,STONE,15,0);B.rock(-1.8,.35,.8,.8,.5,.7,0x8d877a,16,0)}}
 else if(v==2){B.rock(-.9,.8,0,1.35,1.25,1.2,STONE,17,far?0:1);B.rock(1.1,.6,.5,1.05,.95,.95,0xa08a72,18,0);
  if(!far){B.rock(.1,1.7,-.3,.85,.75,.8,0xb0a08a,19,0);B.clump(.1,2.35,-.3,.55,0x5da244,0,20)}}
 else{B.rock(0,.55,0,1.7,1.35,1.55,STONE,3,far?0:1);if(!far)B.rock(1.5,.15,.8,.7,.55,.65,STONE,4,0)}}
else if(kind=='rock2'){if(v==1){B.rock(-.45,.4,0,.85,.75,.8,0xa89880,21,far?0:1);B.rock(.75,.25,.4,.6,.5,.55,STONE,22,0)}
 else B.rock(0,.25,0,.95,.7,.85,0x8d877a,8,far?0:1)}
else if(kind=='spire'){ // marco de pedra: pináculo / gêmeos inclinados
 if(v==1){B.rock(-1,2.2,0,1.5,4.2,1.4,0xa08a72,23,far?0:1);B.rock(1.3,1.6,-.4,1.15,3.1,1.05,0xb09878,24,0);
  if(!far)B.rock(.2,.4,.9,.8,.6,.7,STONE,25,0)}
 else{B.rock(0,2.4,0,2.1,4.6,1.9,0xa08a72,12,far?0:1);if(!far)B.rock(1.6,.8,-.9,1.3,1.7,1.2,0xa08a72,13,1)}}
else if(kind=='bones'){ // ossada: caixa torácica completa ou parcial enterrada
 if(v==1){B.tube([V(-3.4,.5,0),V(-1,.85,.2),V(1.6,.7,-.2)],[.3,.36,.26],4,BONE,0,'solid');
  const nr=far?3:5;for(let i=0;i<nr;i++)rib(B,-2.4+i*1.05,1.9-i*.16,2.5-i*.22,.5,BONE);
  skull(B,2.9,-.15,.5,1.15,far);
  if(!far)for(let i=0;i<5;i++)B.disc(-3+i*1.15,.28,(i%2?.9:-.9),.34,BONE,.16,6,0)} // vértebras soltas
 else{B.tube([V(-4,.75,0),V(-1,1.05,0),V(2.2,.9,0),V(3.6,.65,0)],[.26,.38,.34,.22],4,BONE,0,'solid'); // espinha
  const nr=far?4:7;for(let i=0;i<nr;i++){const t=i/(nr-1);rib(B,-3.2+t*5.6,1.5+Math.sin(t*3.14)*1.1,2+Math.sin(t*3.14)*1.5,.25,BONE)}
  skull(B,4.6,0,.3,1.3,far);
  if(!far){B.tube([V(-4.6,.3,1.6),V(-3.2,.22,2.3)],[.16,.13],4,BONE,0,'solid'); // osso longo
   B.berry(-4.7,.32,1.55,.3,.26,.3,BONE,0);B.berry(-3.1,.26,2.35,.28,.24,.28,BONE,0);
   for(let i=0;i<4;i++)B.clump(-3+i*2,.35,1.9,.5,0x74bc44,0,120+i)}}} // capim entre as costelas
else if(kind=='nest'){ // ninho-marco: galhos entrelaçados + ovos (ou monte com mais ovos)
 const mound=v==1;B.rock(0,.18,0,mound?2.1:1.7,.55,mound?2:1.65,mound?0x7a6242:0x6a5138,130,0);
 const nt=far?6:12;for(let i=0;i<nt;i++){const a=i/nt*6.283,b=a+.9; // galhos do aro
  B.tube([V(Math.cos(a)*1.75,.42,Math.sin(a)*1.7),V(Math.cos(a+.45)*1.95,.66,Math.sin(a+.45)*1.9),
  V(Math.cos(b)*1.7,.44,Math.sin(b)*1.65)],[.09,.07,.05],3,i%2?0x7a5a3e:0x5d4630,0,'solid')}
 B.disc(0,.52,0,1.35,0x4a3826,.1,9,0); // forro escuro
 const ne=mound?5:3;for(let i=0;i<ne;i++){const a=i*2.4+.5,d=i?0.62:0;
  B.berry(Math.cos(a)*d,.82,Math.sin(a)*d,.42,.56,.42,EGG,0);
  if(!far)dots(B,Math.cos(a)*d,.95,Math.sin(a)*d,.3,3,0xc9a86a,140+i,0)} // pintas
 if(!far){for(let i=0;i<6;i++){const a=i*1.05+.3;B.petal(Math.cos(a)*2.2,.16,Math.sin(a)*2.15,a,.55,0xf2ead8,.1,0)} // penas
  for(let i=0;i<4;i++)B.clump(Math.cos(i*1.7)*2.3,.4,Math.sin(i*1.7)*2.25,.5,0x74bc44,0,150+i)}}
return B.done()}

export function plantGeometry(kind){const B=builder(VEG[kind]?.shrink??1,.5);
// samambaia cheia: camada externa arqueada escura + interna ereta clara + brotos
if(kind=='fern'){for(let i=0;i<11;i++)B.frond(0,.08,0,i*.571+(i%2)*.22,1.4+(i%3)*.2,.8,.58+(i%2)*.14,i%3?0x4c9a3e:0x5da83e,.35,2);
for(let i=0;i<6;i++)B.frond(0,.1,0,i*1.047+.5,.88+(i%2)*.14,.58,.92,i%2?0x9ccf4a:0x74bc44,.4,2);
for(let i=0;i<5;i++){const a=i*1.257+.4;B.blade(Math.cos(a)*.1,Math.sin(a)*.1,a,.42,.07,.16,0xb5d95e,.45)}}
// capim em tufo: lâminas agrupadas + 1 talo com semente (etapa4, lê no campo aberto)
else if(kind=='grass'){for(let i=0;i<VEG.grass.blades-1;i++){const a=i*2.4+.3,d=.05+(i%4)*.15,
h=.44+((i*37)%10)/10*.16;B.blade(Math.cos(a)*d,Math.sin(a)*d,a,h,.13,.2+((i*53)%10)/10*.3,GRASS_COLORS[i%5],.42)}
for(let i=0;i<2;i++){const a=i*2.1+1;B.blade(Math.cos(a)*.24,Math.sin(a)*.24,a,.36,.095,.36,0xd8c96e,.5)}
B.tube([V(.06,-.03,-.04),V(.14,.34,-.02)],[.02,.014],3,0xb5c95e,.45,'solid');
B.berry(.15,.42,-.02,.045,.11,.045,0xe8d98a,.5)}
// arbusto cheio: volumes facetados em camadas (base escura → topo claro) + florzinhas
else if(kind=='bush'){B.rock(0,.3,0,.98,.37,.9,0x4a7a30,3,0);B.rock(.66,.24,.3,.64,.3,.58,0x5da83e,4,0);
B.rock(-.66,.22,-.24,.58,.28,.56,0x65a83e,5,0);B.rock(.06,.52,-.06,.66,.31,.6,0x86cc4e,6,0);
for(let i=0;i<2;i++){const a=i*2.4+.6,x=Math.cos(a)*.6,z=Math.sin(a)*.55,y=.58+(i%3)*.1;
for(let k=0;k<4;k++)B.petal(x,y,z,k*1.57+a,.075,i%2?0xffd23e:0xff8fb0,.03,.2);
B.disc(x,y+.015,z,.028,0xffb52e,.02,5,.2)}
for(let i=0;i<2;i++){const a=i*2.9+1.8;B.berry(Math.cos(a)*.72,.5+i*.14,Math.sin(a)*.66,.07,.07,.07,0xe04438,.2)}}
// folha larga modelada em roseta arqueada + folha nova clara no centro
else if(kind=='broad'){for(let i=0;i<VEG.broad.leaves-1;i++){const a=i*1.047+.3;
B.leafBlade(Math.cos(a)*.08,Math.sin(a)*.08,a,.98+(i%3)*.14,.78+(i%2)*.16,.38,i%2?0x3e8a34:0x5da83e,.3)}
B.leafBlade(0,0,.9,.55,.92,.3,0x9ccf4a,.35)}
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
B.disc(x,0,z,.36+(i%2)*.09,i%2?0x5da84c:0x74bc44,-.025,7,0);
if(i<2)B.disc(x,.012,z,.2+(i%2)*.05,0x8fd45e,.01,6,0)} // miolo claro (2.0)
for(let k=0;k<VEG.flower.petals;k++)B.petal(.14,.05,.1,k*1.047,.14,0xffa8c8,.08,0);
B.disc(.14,.075,.1,.045,0xffd23e,.03,6,0);
B.berry(-.5,.09,-.42,.07,.11,.07,0xff8fb0,0)} // botão fechado
else if(kind=='roots'){for(let i=0;i<4;i++){const a=i*1.6+.4,c=Math.cos(a),s=Math.sin(a);B.tube([V(0,.05,0),V(c*.9+s*.3,.38,s*.9-c*.3),V(c*2,-.15,s*2)],[.2,.13,.04],3,0x55412e)}
for(let i=0;i<2;i++){const a=i*2.7+.9;B.clump(Math.cos(a)*.95,.24,Math.sin(a)*.95,.25,0x5da244,0,30+i)}} // musgo sobre a raiz
else if(kind=='litter')for(let i=0;i<14;i++){const a=i*2.4,d=.18+(i%4)*.34;B.card(V(Math.cos(a)*d,.025+i*.0025,Math.sin(a)*d),V(Math.sin(a)*.44,0,Math.cos(a)*.44),V(Math.cos(a)*.49,.02,-Math.sin(a)*.49),'leaf',[0xc49a4a,DRY,0x8a9a3e,0xb46a32,0xd98a3a][i%5],0,V(0,1,0))}
else if(kind=='twigs'){for(let i=0;i<4;i++){const a=i*1.9;B.tube([V(Math.cos(a)*.2,.06,Math.sin(a)*.2),V(Math.cos(a+.3)*.9,.1+i*.03,Math.sin(a+.3)*.9),V(Math.cos(a)*1.4,.05,Math.sin(a)*1.4)],[.06,.045,.02],3,0x6e5a42)}
B.disc(.3,.04,-.2,.42,0x5da244,.03,6,0)} // tapete de musgo entre os gravetos
else if(kind=='pebbles')for(let i=0;i<3;i++){const a=i*2.3;B.rock(Math.cos(a)*(i*.3),.08,Math.sin(a)*(i*.3),.36-(i*.05),.24,.32,0x8b877c,20+i,0)}
// flores modeladas: caule + centro + pétalas em cores vivas, folhas na base e um botão
else if(kind=='flower'){for(let i=0;i<VEG.flower.heads;i++){const a=i*2.4+.5,d=.16+(i%3)*.17,
x=Math.cos(a)*d,z=Math.sin(a)*d,h=.5+((i*43)%10)/10*.18,lean=.07;
B.stem(x,z,h,lean,0x4f9e38);const hx=x+lean,hz=z+lean*.3,hy=h-.02;
for(let k=0;k<VEG.flower.petals;k++)B.petal(hx,hy,hz,k*1.047+i,.14,FLOWER_COLORS[i%5],.045,.32);
B.disc(hx,hy+.012,hz,.055,0xffb52e,.038,6,.32)}
B.stem(-.3,.22,.36,.05,0x4f9e38);B.berry(-.25,.36,.24,.055,.075,.055,0xff5f9e,.3);
for(let i=0;i<4;i++){const a=i*1.57+.8;B.blade(Math.cos(a)*.18,Math.sin(a)*.18,a,.3,.09,.22,0x5da83e,.4)}}
// arbusto comestível cheio em camadas, com frutas facetadas bem visíveis
else if(kind=='food'){B.rock(0,.46,0,.98,.46,.9,0x6da83a,7,0);B.rock(.72,.36,.3,.64,.35,.58,0x7cb844,8,0);
B.rock(-.7,.34,-.34,.6,.33,.56,0x84b83e,9,0);B.rock(.05,.72,-.05,.64,.35,.58,0x9ccc4a,10,0);
for(let i=0;i<9;i++){const a=i*2.4,d=.55+(i%3)*.28;
B.berry(Math.cos(a)*d,.54+(i%5)*.11,Math.sin(a)*d,.12,.12,.12,i%4?0xe04438:0xff7a45,.18)}}
// 2.0 cogumelos: chapéu facetado com pintas sobre caule claro
else if(kind=='mushroom'){for(let i=0;i<4;i++){const a=i*1.9+.4,d=i?.34:0,x=Math.cos(a)*d,z=Math.sin(a)*d,
h=.2+((i*37)%10)/10*.14,r=.13+((i*53)%10)/10*.07;
B.tube([V(x,-.03,z),V(x+.03,h,z+.02)],[.045,.035],3,0xf0e4cc,.25,'solid');
if(i==0)B.disc(x+.02,h*.62,z+.01,r*.62,0xf7ecd2,-.03,6,.25); // anel do caule no maior
B.berry(x+.03,h+.03,z+.02,r,r*.55,r,i%2?0xd96a26:0xc93b2e,.25);
if(i<2)B.berry(x+.03,h+.03+r*.5,z+.02,r*.34,r*.2,r*.34,0xfff2d8,.25)}
B.disc(0,.015,0,.5,0x5da244,.02,6,0)} // tapete de musgo
// 2.0 broto pré-histórico: cajado enrolado (samambaia nascendo) + lâminas
else if(kind=='sprout'){const pts=[];for(let i=0;i<=6;i++){const t=i/6,a=t*4.4,r=.2*(1-t*.72);
pts.push(V(Math.cos(a)*r*.6,.04+t*.42,Math.sin(a)*r*.6))}
B.tube(pts,pts.map((_,i)=>.05-i*.005),3,0x86c93f,.4,'solid');
B.berry(pts[6].x,pts[6].y,pts[6].z,.09,.09,.09,0xb5d95e,.45);
for(let i=0;i<4;i++){const a=i*1.57+.5;B.blade(Math.cos(a)*.16,Math.sin(a)*.16,a,.34,.08,.2,0x74bc44,.45)}}
return B.done()}
