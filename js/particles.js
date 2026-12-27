import * as T from 'three';
// Partículas leves de chão: poeira ao correr/pousar e respingo na água rasa.
// Pool único reutilizável (Points), sem alocação por frame; tamanho por qualidade.
const CAP={low:240,med:480,high:900},RATE={low:.45,med:.75,high:1};
export function createParticles(scene){
let cap=CAP.med,rate=RATE.med,head=0;
const pos=new Float32Array(CAP.high*3),col=new Float32Array(CAP.high*3),size=new Float32Array(CAP.high),alpha=new Float32Array(CAP.high);
const vel=new Float32Array(CAP.high*3),life=new Float32Array(CAP.high),span=new Float32Array(CAP.high),grow=new Float32Array(CAP.high);
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(pos,3));
geo.setAttribute('color',new T.BufferAttribute(col,3));
geo.setAttribute('aSize',new T.BufferAttribute(size,1));
geo.setAttribute('aAlpha',new T.BufferAttribute(alpha,1));
const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
vertexShader:`attribute float aSize,aAlpha;varying float vA;varying vec3 vC;
void main(){vA=aAlpha;vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);
gl_PointSize=aSize*240./max(1.,-mv.z);gl_Position=projectionMatrix*mv;}`,
fragmentShader:`varying float vA;varying vec3 vC;
void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.08,length(d))*vA;
if(a<.01)discard;gl_FragColor=vec4(vC,a);}`});
const points=new T.Points(geo,mat);points.frustumCulled=false;points.renderOrder=3;scene.add(points);
const rnd=()=>Math.random();
function spawn(x,y,z,vx,vy,vz,ttl,sz,r,g,b,gr){
const i=head;head=(head+1)%cap;const i3=i*3;
pos[i3]=x;pos[i3+1]=y;pos[i3+2]=z;vel[i3]=vx;vel[i3+1]=vy;vel[i3+2]=vz;
col[i3]=r;col[i3+1]=g;col[i3+2]=b;size[i]=sz;grow[i]=gr;life[i]=span[i]=ttl;alpha[i]=1}
function burst(x,y,z,type,scale=1,count=8){
const n=Math.max(1,Math.round(count*rate));
for(let k=0;k<n;k++){const a=rnd()*6.28,sp=(.4+rnd()*.9)*scale;
if(type=='spark')spawn(x+(rnd()-.5)*scale,y+rnd()*scale*.5,z+(rnd()-.5)*scale,
 (rnd()-.5)*1.2,2.2+rnd()*2.4*scale,(rnd()-.5)*1.2,.8+rnd()*.7,.5+rnd()*.6,1,.82,.3,.6);
else if(type=='splash')spawn(x+Math.cos(a)*.3*scale,y+.08,z+Math.sin(a)*.3*scale,
 Math.cos(a)*sp,1.6+rnd()*2.2*scale,Math.sin(a)*sp,.45+rnd()*.35,.55+rnd()*.7,.75,.92,.95,1.4);
else spawn(x+Math.cos(a)*.35*scale,y+.12,z+Math.sin(a)*.35*scale,
 Math.cos(a)*sp*.7,.5+rnd()*1.1*scale,Math.sin(a)*sp*.7,.7+rnd()*.7,1.1+rnd()*1.6,.72,.64,.5,2.6)}}
function update(dt){
let any=false;
for(let i=0;i<cap;i++){if(life[i]<=0){alpha[i]=0;continue}any=true;life[i]-=dt;const i3=i*3;
vel[i3+1]-=3.2*dt;vel[i3]*=1-1.6*dt;vel[i3+2]*=1-1.6*dt;
pos[i3]+=vel[i3]*dt;pos[i3+1]+=vel[i3+1]*dt;pos[i3+2]+=vel[i3+2]*dt;
size[i]+=grow[i]*dt;alpha[i]=Math.max(0,Math.min(1,life[i]/span[i]*1.6))*.55}
points.visible=any;
geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;
geo.attributes.aSize.needsUpdate=true;geo.attributes.aAlpha.needsUpdate=true}
return{burst,update,
setQuality(q){cap=CAP[q]||CAP.med;rate=RATE[q]||RATE.med;head%=cap;
for(let i=cap;i<CAP.high;i++){life[i]=0;alpha[i]=0}},
alive:()=>{let n=0;for(let i=0;i<cap;i++)if(life[i]>0)n++;return n}}}
