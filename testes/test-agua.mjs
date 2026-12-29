import a from 'node:assert/strict';
import {waterY,waterQuads,createWorld,HALF,CELL,N} from '../js/world.js';
const n=5,WL=new Float32Array(25).fill(-99);WL[6]=4;WL[8]=2;
a.equal(waterY(WL,n,1,1,2),4);a.equal(waterY(WL,n,2,2,2),-99);a.equal(waterY(WL,n,3,3,2),2);
// placa de agua sobre a terra (bug 1.8.4): quad de 4 m na margem
// interpolava profundidade por cima do barranco. Agora a margem usa
// subquads de 2 m (mesma grade/triangulos do terreno) e so o miolo fundo
// e de nivel uniforme fica em 4 m. Medido amostrando os triangulos:
// nenhum fragmento desenhado (vD>0,02) sobre terreno acima do plano.
for(const seed of [20261,777,424242]){
 const w=createWorld(seed),{H0,WL}=w;
 const quads=waterQuads(H0,WL,0,0,N-1);
 let fora=0,amostras=0,grandes=0;
 for(const[i,j,s]of quads){
  if(s===2){grandes++;
   // quad grande so pode ser miolo fundo de nivel uniforme
   let lv=null;
   for(let b=0;b<=2;b++)for(let c=0;c<=2;c++){const k=(j+b)*N+i+c;
    a.ok(WL[k]>-50&&WL[k]-H0[k]>.4,'quad 4m fora do miolo fundo');
    if(lv===null)lv=WL[k];else a.ok(Math.abs(WL[k]-lv)<=.01,'quad 4m com nivel variado')}}
  const vs=[0,1,2,3].map(t=>{const ii=i+(t&1)*s,jj=j+(t>>1)*s,y=waterY(WL,N,ii,jj,s);
   return{x:ii*CELL-HALF,z:jj*CELL-HALF,y,d:y-H0[jj*N+ii]}});
  for(const tri of[[0,2,1],[1,2,3]]){
   const[p,q,r]=tri.map(t=>vs[t]);
   for(let u=.13;u<1;u+=.29)for(let v=.07;v<1-u;v+=.31){
    const x=p.x+(q.x-p.x)*u+(r.x-p.x)*v,z=p.z+(q.z-p.z)*u+(r.z-p.z)*v;
    const vD=p.d+(q.d-p.d)*u+(r.d-p.d)*v,y=p.y+(q.y-p.y)*u+(r.y-p.y)*v;
    if(vD<=.02)continue;amostras++;
    if(w.H(x,z)>y+.02)fora++}}}
 a.equal(fora,0,`seed ${seed}: ${fora} amostras de agua sobre terra acima do nivel`);
 a.ok(amostras>10000,'amostragem da lamina vazia');
 console.log('seed',seed,'quads',quads.length,'de 4m',grandes,'amostras agua',amostras,'fora',fora)}
console.log('água ok');
