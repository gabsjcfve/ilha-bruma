import * as T from 'three';
// Partículas leves: poeira ao correr/pousar/derrapar, respingo na água rasa,
// impacto de mordida/dano e folhas ao comer. Cinema item 9: pisada com
// peso (poeira/lama), folhas caindo perto de árvores e pólen na luz —
// tudo no mesmo pool reutilizável (Points), sem alocação por frame;
// teto e taxas por qualidade (js/palette.js PARTICLES/ambientRates).
// Cinema item 11: particula alonga na direcao da velocidade quando o
// jogador corre (setStretch 0..1) — risco de poeira, nao blur real.
import {PARTICLES,ambientRates} from './palette.js';
export const PARTICLE_CAPS={low:PARTICLES.low.cap,med:PARTICLES.med.cap,high:PARTICLES.high.cap};
const CAP=PARTICLE_CAPS,
RATE={low:PARTICLES.low.rate,med:PARTICLES.med.rate,high:PARTICLES.high.rate};
export function createParticles(scene){
let cap=CAP.med,rate=RATE.med,head=0,quality='med',accP=0,accL=0;
const pos=new Float32Array(CAP.high*3),col=new Float32Array(CAP.high*3),size=new Float32Array(CAP.high),alpha=new Float32Array(CAP.high);
const vel=new Float32Array(CAP.high*3),life=new Float32Array(CAP.high),span=new Float32Array(CAP.high),grow=new Float32Array(CAP.high),grav=new Float32Array(CAP.high);
const sway=new Float32Array(CAP.high),alphaK=new Float32Array(CAP.high).fill(.55);
// etapa4: aRing marca particula-anel (ondulacao): o fragmento desenha
// uma faixa circular em vez de bolha cheia — mesmo pool, mesmo draw call
const ring=new Float32Array(CAP.high);
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(pos,3));
geo.setAttribute('color',new T.BufferAttribute(col,3));
geo.setAttribute('aSize',new T.BufferAttribute(size,1));
geo.setAttribute('aAlpha',new T.BufferAttribute(alpha,1));
geo.setAttribute('aVel',new T.BufferAttribute(vel,3));
geo.setAttribute('aRing',new T.BufferAttribute(ring,1));
let stretch=0;
const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
uniforms:{uStretch:{value:0}},
vertexShader:`attribute float aSize,aAlpha,aRing;attribute vec3 aVel;
uniform float uStretch;varying float vA;varying vec3 vC;varying vec2 vDir;varying float vS;varying float vRing;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);
vA=aAlpha*smoothstep(1.2,3.5,-mv.z);vC=color;vRing=aRing; // colado na camera some (sem borrao gigante)
vec2 vv=(modelViewMatrix*vec4(aVel,0.)).xy;float sp=length(vv);
vDir=sp>.01?vv/sp:vec2(1.,0.);vS=uStretch*clamp(sp/5.,0.,1.)*(1.-aRing);
gl_PointSize=aSize*240./max(1.,-mv.z)*(1.+vS*1.1);gl_Position=projectionMatrix*mv;}`,
fragmentShader:`varying float vA;varying vec3 vC;varying vec2 vDir;varying float vS;varying float vRing;
void main(){vec2 d=gl_PointCoord-.5;
float along=dot(d,vDir)/(1.+vS*1.7),across=dot(d,vec2(-vDir.y,vDir.x));
float blob=smoothstep(.5,.08,length(vec2(along,across)));
// anel: faixa fina perto da borda, centro vazado (ondulacao na agua)
float rr=length(d)*2.;
float annulus=smoothstep(.55,.82,rr)*(1.-smoothstep(.9,1.,rr));
float a=mix(blob,annulus,vRing)*vA;
if(a<.01)discard;gl_FragColor=vec4(vC,a);}`});
const points=new T.Points(geo,mat);points.frustumCulled=false;points.renderOrder=3;scene.add(points);
const rnd=()=>Math.random();
function spawn(x,y,z,vx,vy,vz,ttl,sz,r,g,b,gr,gv=3.2,sw=0,ak=.55,rg=0){
const i=head;head=(head+1)%cap;const i3=i*3;
pos[i3]=x;pos[i3+1]=y;pos[i3+2]=z;vel[i3]=vx;vel[i3+1]=vy;vel[i3+2]=vz;
col[i3]=r;col[i3+1]=g;col[i3+2]=b;size[i]=sz;grow[i]=gr;grav[i]=gv;
sway[i]=sw;alphaK[i]=ak;ring[i]=rg;life[i]=span[i]=ttl;alpha[i]=ak}
// dir (dx,dz) opcional: poeira de corrida/derrapagem sai para trás do bicho
function burst(x,y,z,type,scale=1,count=8,dx=0,dz=0){
const n=Math.max(1,Math.min(72,Math.round(count*rate)));
for(let k=0;k<n;k++){const a=rnd()*6.28,sp=(.4+rnd()*.9)*scale;
if(type=='spark')spawn(x+(rnd()-.5)*scale,y+rnd()*scale*.5,z+(rnd()-.5)*scale,
 (rnd()-.5)*1.2,2.2+rnd()*2.4*scale,(rnd()-.5)*1.2,.8+rnd()*.7,.5+rnd()*.6,1,.82,.3,.6);
else if(type=='splash'){spawn(x+Math.cos(a)*.3*scale,y+.08,z+Math.sin(a)*.3*scale,
 Math.cos(a)*sp+dx*.6,1.6+rnd()*2.2*scale,Math.sin(a)*sp+dz*.6,.45+rnd()*.35,.55+rnd()*.7,.75,.92,.95,1.4,5.5);
// etapa4: respingo grande (peixe pulando, pouso na agua) solta anel de
// espuma proporcional ao porte; respingo pequeno nao gasta particula
if(k==0&&scale>.65)spawn(x,y+.04,z,dx*.25,0,dz*.25,1.3+scale*.5,
1.1*scale,.88,.96,.98,2.6*scale,0,0,.42,1);
if(k==1&&scale>1.25)spawn(x,y+.04,z,dx*.18,0,dz*.18,1.7+scale*.5,
.7*scale,.85,.94,.97,2.1*scale,0,0,.3,1)}
else if(type=='hit')spawn(x+(rnd()-.5)*scale,y+(rnd()-.3)*scale*.6,z+(rnd()-.5)*scale,
 Math.cos(a)*sp*1.3+dx,1+rnd()*2*scale,Math.sin(a)*sp*1.3+dz,.35+rnd()*.3,.45+rnd()*.55,.85,.38,.26,.8,6.5);
else if(type=='leaf')spawn(x+(rnd()-.5)*scale,y+rnd()*scale*.4,z+(rnd()-.5)*scale,
 (rnd()-.5)*.8,.4+rnd()*.7,(rnd()-.5)*.8,.9+rnd()*.8,.5+rnd()*.6,.42,.72,.3,.5,.7);
else if(type=='mud')spawn(x+Math.cos(a)*.3*scale,y+.06,z+Math.sin(a)*.3*scale,
 Math.cos(a)*sp*.8+dx,1.1+rnd()*1.9*scale,Math.sin(a)*sp*.8+dz,.4+rnd()*.3,
 .45+rnd()*.6,.30,.21,.12,.7,7.5,0,.85);
else if(type=='pollen')spawn(x+(rnd()-.5)*2*scale,y+rnd()*scale,z+(rnd()-.5)*2*scale,
 (rnd()-.5)*.35+dx,.05+rnd()*.16,(rnd()-.5)*.35+dz,3+rnd()*2.2,
 .17+rnd()*.14,1,.86,.45,.02,-.015,1,.5);
else if(type=='leafFall')spawn(x+(rnd()-.5)*2.4*scale,y+rnd()*scale,z+(rnd()-.5)*2.4*scale,
 (rnd()-.5)*.5+dx,-.25-rnd()*.3,(rnd()-.5)*.5+dz,2.6+rnd()*1.6,
 .32+rnd()*.2,.42+rnd()*.26,.58,.22,.06,.5,1.7,.85);
else if(type=='ripple'){
// etapa4 ondulacao proporcional: aneis concentricos que expandem (raio
// inicial, crescimento e vida sobem com scale = porte/velocidade) +
// flocos de espuma na borda. count vira intensidade, nao nº de bolhas.
if(k%6==0){const ringNo=(k/6)|0;
spawn(x,y+.04,z,dx*.3,0,dz*.3,1.5+scale*.6+ringNo*.25,
(.8+ringNo*.55)*scale,.86,.95,.97,(2.3-ringNo*.35)*scale,0,0,.46-ringNo*.07,1)}
else spawn(x+Math.cos(a)*.5*scale,y+.03,z+Math.sin(a)*.5*scale,
Math.cos(a)*.7*scale+dx*.4,0,Math.sin(a)*.7*scale+dz*.4,
1.1+rnd()*.7,.4*scale,.85,.94,.96,.9*scale,0,0,.3)}
else if(type=='print')spawn(x,y+.02,z,0,0,0,7+rnd()*5,.55*scale,.32,.26,.18,.01,0,0,.4);
else if(type=='ember')spawn(x+(rnd()-.5)*scale,y+rnd()*.4,z+(rnd()-.5)*scale,
(rnd()-.5)*.5+dx,.9+rnd()*1.3,(rnd()-.5)*.5+dz,1.4+rnd()*1.6,.16+rnd()*.2,1,.45,.12,.05,-.55,1.4,.85);
else spawn(x+Math.cos(a)*.35*scale,y+.12,z+Math.sin(a)*.35*scale,
 Math.cos(a)*sp*.7+dx,.5+rnd()*1.1*scale,Math.sin(a)*sp*.7+dz,.7+rnd()*.7,1.1+rnd()*1.6,.72,.64,.5,2.6)}}
function update(dt){
let any=false;
for(let i=0;i<cap;i++){if(life[i]<=0){alpha[i]=0;continue}any=true;life[i]-=dt;const i3=i*3;
vel[i3+1]-=grav[i]*dt;const drag=sway[i]>0?.45:1.6;
vel[i3]*=1-drag*dt;vel[i3+2]*=1-drag*dt;
pos[i3]+=vel[i3]*dt;pos[i3+1]+=vel[i3+1]*dt;pos[i3+2]+=vel[i3+2]*dt;
// folha/pólen balançam caindo/flutuando (idade + índice = fase própria)
if(sway[i]>0){const age=span[i]-life[i];
pos[i3]+=Math.sin(age*2.6+i*1.7)*sway[i]*dt;
pos[i3+2]+=Math.cos(age*2.1+i*2.3)*sway[i]*.7*dt}
size[i]+=grow[i]*dt;
const fade=Math.min(1,life[i]/span[i]*2.2)*Math.min(1,(span[i]-life[i])*3+.25);
alpha[i]=Math.max(0,fade)*alphaK[i]}
points.visible=any;
geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;
geo.attributes.aSize.needsUpdate=true;geo.attributes.aAlpha.needsUpdate=true;geo.attributes.aVel.needsUpdate=true;geo.attributes.aRing.needsUpdate=true}
// ambiente vivo: pólen na luz e folhas caindo perto de árvores, em
// anel ao redor do jogador (nunca colado na câmera/caminho)
function ambient(dt,ctx){if(!(dt>0)||!ctx)return;
const r=ambientRates(ctx,quality);
accP+=r.pollen*dt;accL+=r.leaf*dt;
while(accP>=1){accP-=1;const a=rnd()*6.28,d=4+rnd()*11;
const x=ctx.x+Math.cos(a)*d,z=ctx.z+Math.sin(a)*d;
spawn(x,ctx.H(x,z)+.5+rnd()*2.2,z,(ctx.wind||.25)*.7,.04+rnd()*.12,(ctx.wind||.25)*.25,
3.2+rnd()*2.2,.17+rnd()*.14,1,.86,.45,.02,-.015,1,.5)}
const volc=['volcano','vulcao','lava','ash'].includes(ctx.biome)||(ctx.volcano||0)>.25;
if(volc){accP+=dt*(quality=='low'?2:quality=='med'?4:7);
while(accP>=1){accP-=1;const a=rnd()*6.28,d=3+rnd()*13;
const x=ctx.x+Math.cos(a)*d,z=ctx.z+Math.sin(a)*d;
spawn(x,ctx.H(x,z)+.3+rnd()*1.6,z,(ctx.wind||.25)*.9,.7+rnd(),(ctx.wind||.25)*.3,
1.6+rnd()*1.8,.14+rnd()*.18,1,.42,.1,.04,-.5,1.4,.8)}}
else if(ctx.day<.2&&['jungle','forest','swamp','river','fernwood'].includes(ctx.biome)){
accP+=dt*(quality=='low'?1.2:2.6);
while(accP>=1){accP-=1;const a=rnd()*6.28,d=3+rnd()*12;
const x=ctx.x+Math.cos(a)*d,z=ctx.z+Math.sin(a)*d;
spawn(x,ctx.H(x,z)+.5+rnd()*1.8,z,(rnd()-.5)*.4,.06,(rnd()-.5)*.4,
2.6+rnd()*2,.15+rnd()*.12,.75,1,.42,.02,-.02,1.6,.9)}}
while(accL>=1){accL-=1;const tx=ctx.tree?ctx.tree[0]:ctx.x,tz=ctx.tree?ctx.tree[1]:ctx.z;
const x=tx+(rnd()-.5)*7,z=tz+(rnd()-.5)*7;
spawn(x,ctx.H(x,z)+3.5+rnd()*4.5,z,(ctx.wind||.25)*1.1,-.25-rnd()*.3,(ctx.wind||.25)*.4,
2.8+rnd()*1.8,.32+rnd()*.2,.42+rnd()*.26,.58,.22,.06,.5,1.7,.85)}}
return{burst,update,ambient,setStretch:v=>{stretch=v;mat.uniforms.uStretch.value=v},stretch:()=>stretch,
setQuality(q,scale=1){quality=PARTICLES[q]?q:'med';cap=Math.min(CAP.high,Math.max(40,Math.round((CAP[q]||CAP.med)*scale)));rate=(RATE[q]||RATE.med)*Math.min(1.4,scale);head%=cap;
for(let i=cap;i<CAP.high;i++){life[i]=0;alpha[i]=0;ring[i]=0}},
alive:()=>{let n=0;for(let i=0;i<cap;i++)if(life[i]>0)n++;return n},
stats:()=>{let n=0,rings=0;for(let i=0;i<cap;i++)if(life[i]>0){n++;if(ring[i]>0)rings++}
return{cap,alive:n,rings,quality,calls:1}}}}
