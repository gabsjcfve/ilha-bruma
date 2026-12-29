// flores no chão e pólen (dia) / vagalumes (noite)
// Tarefa 4 (legibilidade): pólen/vaga-lume com sprite redondo e suave
// (textura radial gerada por código) em vez do quadrado do PointsMaterial
// sem mapa; flor low-poly com caule, folhas, pétalas e centro, instanciada
// em 3 malhas (caule / pétalas coloridas por instância / centro), em vez do
// icosaedro solto que lia como pedra flutuando.
import * as T from 'three';
// funde geometrias transformadas numa só (sem addon novo)
function fundir(partes){const pos=[],nor=[],uv=[];
for(const[geo,mat]of partes){const g=geo.toNonIndexed();g.applyMatrix4(mat);
pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);
uv.push(...(g.attributes.uv?g.attributes.uv.array:new Float32Array(g.attributes.position.count*2)))}
const g=new T.BufferGeometry();
g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g}
const M=(x,y,z,ry=0,sx=1,sy=1,sz=1,rz=0)=>new T.Matrix4().compose(
new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,rz)),new T.Vector3(sx,sy,sz));
// caule fino + 2 folhas na base (base da geometria no chão, y=0)
const geoCaule=()=>fundir([
[new T.CylinderGeometry(.011,.02,.34,5),M(0,.17,0)],
[new T.SphereGeometry(.07,5,3),M(.07,.05,0,.4,1.5,.28,.62,.5)],
[new T.SphereGeometry(.06,5,3),M(-.06,.09,0,2.6,1.4,.28,.6,-.55)]]);
// 6 pétalas achatadas em volta do topo do caule (y≈.36)
const geoPetalas=()=>fundir([...Array(6)].map((_,k)=>{const a=k*Math.PI/3;
return[new T.SphereGeometry(.058,5,3),M(Math.cos(a)*.072,.355,Math.sin(a)*.072,-a,1.45,.34,.72)]}));
const geoCentro=()=>fundir([[new T.SphereGeometry(.042,6,4),M(0,.372,0,0,1,.62,1)]]);
// sprite radial: núcleo claro dissolvendo p/ transparente (sem quadrado)
function spriteRadial(){const cv=document.createElement('canvas');cv.width=cv.height=64;
const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.85)');
gr.addColorStop(.7,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');
x.fillStyle=gr;x.fillRect(0,0,64,64);
const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;return tx}
// --- vida ambiente: bandos e caranguejos (2 draw calls).
// Borboletas removidas a pedido do Gabriel (29/12/2026): ficavam no
// caminho como quadradinhos coloridos enchendo a tela. ---
// deslocamento do passaro i na formacao em V + balanco (puro)
export function flockBird(i,t){const row=Math.ceil(i/2),side=i%2?1:-1;
return{x:side*row*2.6,z:-row*2.2,y:Math.sin(t*2.1+i*1.3)*.7,flap:Math.sin(t*9+i*2.1)}}
export const LIFE_COUNTS={low:{birds:6,crabs:5,frogs:4},med:{birds:10,crabs:8,frogs:7},high:{birds:14,crabs:12,frogs:10}};
function geoPassaro(){const v=new Float32Array([
0,0,.55, -.14,0,-.4, .14,0,-.4,           // corpo
0,0,.25, -1.25,.12,-.35, -.12,0,-.3,      // asa esquerda
0,0,.25, .12,0,-.3, 1.25,.12,-.35]);      // asa direita
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));
g.computeVertexNormals();return g}
// etapa5 pequeno animal discreto: sapo na margem (longe do caminho,
// pula p/ a agua se o jogador chegar perto). Sem borboletas.
const geoSapo=()=>fundir([
[new T.SphereGeometry(.16,6,4),M(0,.09,0,0,1,.72,1.25)],
[new T.SphereGeometry(.045,4,3),M(-.07,.2,.1)],
[new T.SphereGeometry(.045,4,3),M(.07,.2,.1)],
[new T.SphereGeometry(.09,5,3),M(-.16,.05,-.08,0,1,.5,1.5)],
[new T.SphereGeometry(.09,5,3),M(.16,.05,-.08,0,1,.5,1.5)]]);
const geoCaranguejo=()=>fundir([
[new T.SphereGeometry(.22,6,4),M(0,.1,0,0,1.25,.55,.9)],
[new T.SphereGeometry(.11,5,3),M(-.3,.08,.16)],
[new T.SphereGeometry(.11,5,3),M(.3,.08,.16)],
[new T.SphereGeometry(.05,4,3),M(-.08,.24,.12)],
[new T.SphereGeometry(.05,4,3),M(.08,.24,.12)]]);
export function createLife(S,world){const N=260,o=new T.Object3D(),c=new T.Color();
const matVerde=new T.MeshLambertMaterial({color:0x4f9e38});
const matPetala=new T.MeshLambertMaterial({color:0xffffff});
const matCentro=new T.MeshLambertMaterial({color:0xf6b73c});
const caule=new T.InstancedMesh(geoCaule(),matVerde,N);
const petalas=new T.InstancedMesh(geoPetalas(),matPetala,N);
const centro=new T.InstancedMesh(geoCentro(),matCentro,N);
for(const m of[caule,petalas,centro]){m.frustumCulled=false;S.add(m)}
const pos=new Float32Array(360),base=[...Array(120)].map(()=>[Math.random()*40-20,.4+Math.random()*4,Math.random()*40-20]);
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
const m=new T.PointsMaterial({size:.12,map:spriteRadial(),transparent:true,depthWrite:false,alphaTest:.01}),pts=new T.Points(g,m);pts.frustumCulled=false;S.add(pts);
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5;return v-Math.floor(v)};let cx=1e9,cz=0,t=0;
let counts=LIFE_COUNTS.med;
const birds=new T.InstancedMesh(geoPassaro(),
new T.MeshBasicMaterial({color:0x33404a,side:T.DoubleSide}),LIFE_COUNTS.high.birds);
const crabs=new T.InstancedMesh(geoCaranguejo(),
new T.MeshLambertMaterial({color:0xd96a3a}),LIFE_COUNTS.high.crabs);
const frogs=new T.InstancedMesh(geoSapo(),
new T.MeshLambertMaterial({color:0x4e9e4a}),LIFE_COUNTS.high.frogs);
for(const m of[birds,crabs,frogs]){m.frustumCulled=false;S.add(m)}
let crabAnchors=[],crabCheck=0,flockA=0,frogAnchors=[],frogCheck=0;
const update=(dt,p,time)=>{t+=dt;
if(Math.hypot(p.x-cx,p.z-cz)>8){cx=p.x;cz=p.z;let n=0;for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){const gx=Math.round(cx/3)+i,gz=Math.round(cz/3)+j,r=rnd(gx,gz);if(n>=N||r>.3)continue;
const x=gx*3+rnd(gz,gx)*3,z=gz*3+r*9,y=world.H(x,z);if(world.depth(x,z)>0)continue;
o.position.set(x,y,z);o.rotation.set((rnd(gx+7,gz)-.5)*.16,rnd(gz+3,gx)*6.283,(rnd(gx,gz+5)-.5)*.16);
o.scale.setScalar(.75+r*1.15);o.updateMatrix();
caule.setMatrixAt(n,o.matrix);petalas.setMatrixAt(n,o.matrix);centro.setMatrixAt(n,o.matrix);
petalas.setColorAt(n,c.set([0xf4e27a,0xf7f3e8,0xc58ae0,0xee7b5a,0xffa8c8][(r*997|0)%5]));n++}
for(const mm of[caule,petalas,centro]){mm.count=n;mm.instanceMatrix.needsUpdate=true}
if(petalas.instanceColor)petalas.instanceColor.needsUpdate=true}
const night=time<.23||time>.77;m.color.set(night?0xd8ff6a:0xfff4c8);
// sprite suave: tamanho um pouco maior compensa a borda dissolvida
m.size=night?.34:.13;m.opacity=night?.75+.25*Math.sin(t*3):.55;
base.forEach(([x,y,z],i)=>{const a=p.x+((x-p.x+t*.3)%40+60)%40-20,b=p.z+((z-p.z)%40+60)%40-20;pos.set([a,world.H(a,b)+y+Math.sin(t+i)*.3,b],i*3)});g.attributes.position.needsUpdate=true;
// bando de passaros circulando alto (dia); some a noite
const dayF=time>.24&&time<.76;birds.visible=dayF;
if(dayF){flockA+=dt*.045;const fx=p.x+Math.sin(flockA)*85,fz=p.z+Math.cos(flockA*.8)*85,
fy=world.H(p.x,p.z)+34+Math.sin(t*.3)*5,head=flockA+Math.PI/2;
birds.count=counts.birds;
for(let i=0;i<counts.birds;i++){const b=flockBird(i,t);
o.position.set(fx+Math.cos(head)*b.x-Math.sin(head)*b.z,fy+b.y,
fz-Math.sin(head)*b.x-Math.cos(head)*b.z);
o.rotation.set(0,head+Math.PI/2,b.flap*.35);o.scale.set(1.6,1,1.6);o.updateMatrix();
birds.setMatrixAt(i,o.matrix)}birds.instanceMatrix.needsUpdate=true}
// caranguejos na areia molhada: ancoras na beira da agua, andam de lado
crabCheck-=dt;
if(crabCheck<=0){crabCheck=2.5;crabAnchors=[];
const biome=world.biome?.(p.x,p.z);
if(['beach','reef','shore'].includes(biome))for(let i=0;i<counts.crabs*3&&crabAnchors.length<counts.crabs;i++){
const a=rnd(i,Math.round(p.x/10))*6.283,r=6+rnd(Math.round(p.z/10),i)*22;
const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,d=world.depth(x,z);
if(d>=-.05&&d<.22)crabAnchors.push({x,z,ph:i*1.7})}}
crabs.visible=crabAnchors.length>0;crabs.count=crabAnchors.length;
crabAnchors.forEach((an,i)=>{const sc=Math.sin(t*.7+an.ph)*2.2;
const x=an.x+sc,z=an.z+Math.cos(t*.5+an.ph)*.8;
o.position.set(x,world.H(x,z)+.02,z);
o.rotation.set(0,Math.cos(t*.7+an.ph)>0?Math.PI/2:-Math.PI/2,0);
o.scale.setScalar(.8+(i%3)*.25);o.updateMatrix();crabs.setMatrixAt(i,o.matrix)});
if(crabAnchors.length)crabs.instanceMatrix.needsUpdate=true;
// sapos: ancoras na margem rasa, salto curto periodico, fogem do jogador
frogCheck-=dt;
if(frogCheck<=0){frogCheck=3;frogAnchors=[];
for(let i=0;i<counts.frogs*4&&frogAnchors.length<counts.frogs;i++){
const a=rnd(i+31,Math.round(p.x/10))*6.283,r=8+rnd(Math.round(p.z/10),i+7)*26;
const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,d=world.depth(x,z);
if(d>=-.04&&d<.18)frogAnchors.push({x,z,ph:i*2.3})}}
frogs.visible=frogAnchors.length>0;frogs.count=frogAnchors.length;
frogAnchors.forEach((an,i)=>{const cyc=(t*.45+an.ph)%3,hop=cyc<.45?Math.sin(cyc/.45*Math.PI):0;
const flee=Math.hypot(an.x-p.x,an.z-p.z)<3.2?1:0;
const x=an.x+Math.sin(an.ph)*hop*1.1,z=an.z+Math.cos(an.ph)*hop*1.1;
o.position.set(x,world.H(x,z)+.02+hop*(flee?.55:.3),z);
o.rotation.set(-hop*.5,an.ph,0);o.scale.setScalar(.9+(i%3)*.2);o.updateMatrix();
frogs.setMatrixAt(i,o.matrix)});
if(frogAnchors.length)frogs.instanceMatrix.needsUpdate=true};
update.setQuality=(q,veg=1)=>{const b=LIFE_COUNTS[q]||LIFE_COUNTS.med;
counts={birds:Math.round(b.birds*Math.min(1.2,veg)),crabs:b.crabs,frogs:b.frogs}};
update.stats=()=>({birds:birds.visible?birds.count:0,
butterflies:0,crabs:crabs.visible?crabs.count:0,
frogs:frogs.visible?frogs.count:0,calls:3});
return update}
