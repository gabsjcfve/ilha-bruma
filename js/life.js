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
return(dt,p,time)=>{t+=dt;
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
base.forEach(([x,y,z],i)=>{const a=p.x+((x-p.x+t*.3)%40+60)%40-20,b=p.z+((z-p.z)%40+60)%40-20;pos.set([a,world.H(a,b)+y+Math.sin(t+i)*.3,b],i*3)});g.attributes.position.needsUpdate=true}}
