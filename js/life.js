// flores no chão e pólen (dia) / vagalumes (noite)
import * as T from 'three';
export function createLife(S,world){const N=260,o=new T.Object3D(),c=new T.Color();
const fl=new T.InstancedMesh(new T.IcosahedronGeometry(.13,0),new T.MeshLambertMaterial(),N);fl.frustumCulled=false;S.add(fl);
const pos=new Float32Array(360),base=[...Array(120)].map(()=>[Math.random()*40-20,.4+Math.random()*4,Math.random()*40-20]);
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
const m=new T.PointsMaterial({size:.12,transparent:true,depthWrite:false}),pts=new T.Points(g,m);pts.frustumCulled=false;S.add(pts);
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5;return v-Math.floor(v)};let cx=1e9,cz=0,t=0;
return(dt,p,time)=>{t+=dt;
if(Math.hypot(p.x-cx,p.z-cz)>8){cx=p.x;cz=p.z;let n=0;for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){const gx=Math.round(cx/3)+i,gz=Math.round(cz/3)+j,r=rnd(gx,gz);if(n>=N||r>.3)continue;
const x=gx*3+rnd(gz,gx)*3,z=gz*3+r*9,y=world.H(x,z);if(world.depth(x,z)>0)continue;o.position.set(x,y+.14,z);o.scale.setScalar(.6+r*2);o.updateMatrix();fl.setMatrixAt(n,o.matrix);fl.setColorAt(n,c.set([0xf4e27a,0xf2f0e6,0xc58ae0,0xee7b5a][(r*997|0)%4]));n++}
fl.count=n;fl.instanceMatrix.needsUpdate=true;if(fl.instanceColor)fl.instanceColor.needsUpdate=true}
const night=time<.23||time>.77;m.color.set(night?0xd8ff6a:0xfff4c8);m.size=night?.22:.08;m.opacity=night?.6+.4*Math.sin(t*3):.5;
base.forEach(([x,y,z],i)=>{const a=p.x+((x-p.x+t*.3)%40+60)%40-20,b=p.z+((z-p.z)%40+60)%40-20;pos.set([a,world.H(a,b)+y+Math.sin(t+i)*.3,b],i*3)});g.attributes.position.needsUpdate=true}}
