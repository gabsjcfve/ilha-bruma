// Céu, luz, sombras, névoa, chuva, partículas e som ambiente (tudo derivado do estado oficial).
import * as T from 'three';
import {hash,smooth,clamp} from './world.js';

const C=h=>new T.Color(h);
const NIGHT=C(0x070d1a),DAY=C(0x6f9fc9),DUSK=C(0xe08048),HNIGHT=C(0x0e1620),HDAY=C(0xaebfb4),HDUSK=C(0xf0a060),GREY=C(0x76827f);

export function createAtmosphere(scene,camera,world,uni){
const hemi=new T.HemisphereLight(0xcfe0ff,0x3a3a22,1),sun=new T.DirectionalLight(0xffe2b0,2),lamp=new T.PointLight(0xffc890,0,26,1.4);
scene.add(hemi,sun,sun.target,lamp);scene.fog=new T.Fog(0x99aaa0,30,200);
const zenith={value:C(0)},horizon={value:C(0)},cloud={value:0},sunv=uni.sunDir;
const sky=new T.Mesh(new T.SphereGeometry(900,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{zen:zenith,hor:horizon,cloud,uTime:uni.time,uSun:sunv,uSunCol:uni.sunCol,flash:uni.flash,fogCol:uni.fogColor,haze:uni.haze},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
fragmentShader:`uniform vec3 zen,hor,uSun,uSunCol,fogCol;uniform float cloud,uTime,flash,haze;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(y,.55));
float s=max(dot(v,uSun),0.);c+=uSunCol*(pow(s,900.)*2.+pow(s,8.)*.22)*(1.-cloud*.85);
float night=clamp(-uSun.y*4.,0.,1.);vec3 m=-uSun;c+=vec3(.75,.8,.9)*smoothstep(.9993,.9996,dot(v,m))*night*(1.-cloud);
vec2 sp=v.xz/(v.y+.35)*180.;c+=step(.996,h(floor(sp)))*night*(1.-cloud)*y*.8;
vec2 p=v.xz/(v.y+.12)*1.6+uTime*.008;float k=n(p)*.55+n(p*2.3)*.28+n(p*5.1)*.17;
float cv=smoothstep(.75-cloud*.6,1.-cloud*.35,k)*smoothstep(0.,.16,v.y);
c=mix(c,mix(hor,vec3(dot(hor,vec3(.33))),.6)*(1.25-cloud*.55),cv);
c=mix(c,fogCol,clamp(1.-y*mix(9.,1.3,haze),0.,1.));
gl_FragColor=vec4(c+flash,1.);
#include <colorspace_fragment>
}`}));sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

const soft=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const points=(n,opts)=>{const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const p=new T.Points(g,new T.PointsMaterial({transparent:true,depthWrite:false,map:soft,...opts}));p.frustumCulled=false;scene.add(p);return p};
// chuva em riscos
const MAXD=1600,rg=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(MAXD*6),3));
const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xbcd0e0,transparent:true,opacity:.45,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
// folhas caindo, vaga-lumes, bruma baixa e spray da cachoeira
const leaves=points(160,{size:.28,color:0x9a9440,opacity:.9,alphaTest:.3}),flies=points(60,{size:.3,color:0xd8ff80,blending:T.AdditiveBlending});
const mist=points(70,{size:22,color:0xc4cfc6,opacity:.13}),spray=points(60,{size:3.2,color:0xffffff,opacity:.35});
// feixes de luz atravessando a copa
const rayMat=new T.MeshBasicMaterial({color:0xffe6a8,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,map:soft,fog:false});
const rays=Array.from({length:9},(_,i)=>{const m=new T.Mesh(new T.PlaneGeometry(2.2+i%3,26).translate(0,11,0),rayMat);scene.add(m);return m});

let q={drops:800,motes:90,shadow:1024,rays:true,view:270},lastBolt=null,cave=0,T0=0;
function setQuality(quality,renderer){q=quality;sun.castShadow=!!q.shadow;renderer.shadowMap.enabled=!!q.shadow;
if(q.shadow){sun.shadow.mapSize.set(q.shadow,q.shadow);const s=q.shadow>1500?60:42;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0006;sun.shadow.normalBias=.5}
sun.shadow.map?.dispose();sun.shadow.map=null;camera.far=1400;camera.updateProjectionMatrix();scene.traverse(o=>{if(o.material)for(const m of[o.material].flat())m.needsUpdate=true})}

// ---------- som ----------
let au,windG,rainG,noiseBuf,chirp=0;
function sound(ctx){au=ctx;noiseBuf=au.createBuffer(1,au.sampleRate*2,au.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const loop=(type,f)=>{const s=au.createBufferSource(),fl=au.createBiquadFilter(),g=au.createGain();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.value=f;g.gain.value=0;s.connect(fl).connect(g).connect(au.destination);s.start();return g};
windG=loop('lowpass',380);rainG=loop('highpass',1800)}
function tone(f0,f1,dur,vol,type='sine',delay=0){const o=au.createOscillator(),g=au.createGain(),t=au.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.2);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(au.destination);o.start(t);o.stop(t+dur+.02)}
function thunder(){if(!au)return;const s=au.createBufferSource(),f=au.createBiquadFilter(),g=au.createGain(),t=au.currentTime+.4+Math.random();s.buffer=noiseBuf;s.loop=true;f.type='lowpass';f.frequency.setValueAtTime(600,t);f.frequency.exponentialRampToValueAtTime(70,t+3);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.1);g.gain.exponentialRampToValueAtTime(.0001,t+3.5);s.connect(f).connect(g).connect(au.destination);s.start(t);s.stop(t+3.6)}
function ambience(biome,day,rainAmt){if(!au||au.state!='running')return;const night=day<.1;
if(biome=='cave'){tone(1400+Math.random()*600,500,.18,.05);return}
if(biome=='swamp'){for(let i=0;i<3;i++)tone(190,120,.12,.06,'square',i*.18);if(!night)return}
if(rainAmt>.4)return;
if(night)for(let i=0;i<4;i++)tone(4200,4100,.04,.015,'sine',i*.07);
else if(biome=='jungle'||biome=='forest'||biome=='river'){const f=1500+Math.random()*1800;for(let i=0;i<2+Math.random()*3;i++)tone(f,f*(1.2+Math.random()*.5),.09,.02,'sine',i*.14)}
else if(biome=='beach')tone(900,600,.5,.02,'triangle')}

// W: estado oficial; p: posição do personagem local; biome: região atual
function update(W,p,biome,dt){T0+=dt;uni.time.value=T0%3600;
const ang=(W.time-.25)*6.2832,elev=Math.sin(ang),day=smooth((elev+.08)/.35),dusk=clamp(1-Math.abs(elev)/.33)*(elev>-.18?1:0);
const{cloud:cl=0,rain:rn=0,fog:fg=0,wind=.25,wet=0,bolt=0}=W;
cave+=((world.caveAt(p.x,p.z)?1:0)-cave)*Math.min(1,dt*2);
if(lastBolt!==null&&bolt>lastBolt){uni.flash.value=.8;thunder()}lastBolt=bolt;uni.flash.value=Math.max(0,uni.flash.value-dt*2.6)*(Math.random()<.15?.4:1);
const flash=uni.flash.value*(1-cave);
uni.wind.value=wind;uni.wet.value=wet;uni.rain.value=rn;cloud.value=cl;
const dir=uni.sunDir.value.set(Math.cos(ang),elev,.42).normalize();
zenith.value.copy(NIGHT).lerp(DAY,day).lerp(C(0x4a4a78),dusk*.6).lerp(GREY,cl*.7*day);
horizon.value.copy(HNIGHT).lerp(HDAY,day).lerp(HDUSK,dusk*.85).lerp(GREY,cl*.75*day);
zenith.value.multiplyScalar(1-rn*.45);horizon.value.multiplyScalar(1-rn*.35);
// névoa por região
const local=biome=='swamp'?.6:biome=='jungle'?.22:biome=='river'?.25:biome=='mountain'?.18:0,dawn=clamp(1-Math.abs(W.time-.27)/.09)*.55;
const thick=clamp(Math.max(fg,local,dawn));uni.haze.value=Math.max(fg,cl*.5,cave);
const fog=scene.fog;fog.color.copy(horizon.value);if(biome=='swamp')fog.color.lerp(C(0x6f7a55),.35*day);if(biome=='jungle')fog.color.lerp(C(0x4d6a58),.3*day);
fog.color.lerp(C(0x020304),cave);
fog.far=q.view*(1-thick*.68)*(1-rn*.3)*(.55+.45*day)*(1-cave)+cave*55;fog.near=fog.far*(.22-thick*.18)+cave*4;
uni.fogColor.value.copy(fog.color);uni.fogNear.value=fog.near;uni.fogFar.value=fog.far;uni.sky.value.copy(horizon.value).lerp(zenith.value,.45);
const open=1-cave*.93,canopy=biome=='jungle'?.82:biome=='forest'?.92:1;
const moon=elev<-.05;sun.color.set(moon?0x8fa8d8:0xfff0d0).lerp(C(0xff8a38),dusk*.8);
sun.intensity=(moon?.28*smooth(-elev*3):2.5*day)*(1-cl*.7)*open*canopy;
hemi.intensity=(.75+.7*day)*(1-rn*.3)*(1-cave*.82)+flash*4;hemi.color.set(0x5a6c9c).lerp(C(0xcfe0ff),day).lerp(C(0xffc9a0),dusk*.5);
uni.light.value=(.1+.8*day*(1-cl*.4))*open;uni.sunCol.value.copy(sun.color).multiplyScalar(moon?.3:day*(1-cl*.8));
const sdir=moon?dir.clone().negate():dir;sdir.y=Math.max(sdir.y,.22);
// sombra acompanha o jogador, presa a uma grade para não tremer
const sx=Math.round(p.x/2)*2,sz=Math.round(p.z/2)*2,y=world.H(p.x,p.z);
sun.target.position.set(sx,y,sz);sun.position.set(sx,y,sz).addScaledVector(sdir,120);
lamp.intensity=cave*14+(1-day)*(1-cave)*2;lamp.position.set(p.x,y+4,p.z);
const cx=camera.position.x,cz=camera.position.z,cy=camera.position.y;
// chuva
const drops=Math.min(MAXD,Math.round(q.drops*rn))*(cave>.5?0:1),a=rg.attributes.position.array,lx=wind*2.4;rain.visible=drops>0;rg.setDrawRange(0,drops*2);
for(let i=0;i<drops;i++){const yy=(hash(i,2,1)*26-T0*(24+hash(i,4,1)*8))%26,py=cy-10+(yy+26)%26,px=cx+hash(i,1,1)*56-28,pz=cz+hash(i,3,1)*56-28;a.set([px,py,pz,px+lx*.08,py+.9,pz+lx*.03],i*6)}
rg.attributes.position.needsUpdate=true;
// partículas em volta do jogador (posição no mundo, repetida numa caixa)
const wrap=(v,c,s)=>c+((v-c)%s+s*1.5)%s-s/2;
const fill=(pts,n,fn)=>{const arr=pts.geometry.attributes.position.array,max=arr.length/3;n=Math.min(max,n);for(let i=0;i<n;i++)arr.set(fn(i),i*3);pts.geometry.setDrawRange(0,n);pts.geometry.attributes.position.needsUpdate=true;pts.visible=n>0};
const wooded=biome=='jungle'||biome=='forest'||biome=='swamp';
fill(leaves,wooded?Math.round(q.motes*(.35+wind)):0,i=>{const x=wrap(hash(i,5,2)*40+T0*wind*5+Math.sin(T0+i)*1.5,cx,40),z=wrap(hash(i,6,2)*40+T0*wind*1.5,cz,40);return[x,world.H(x,z)+((hash(i,7,2)*12-T0*(.6+wind))%12+12)%12,z]});
fill(flies,!moon||rn>.1||!(wooded||biome=='river')?0:Math.round(q.motes*.6),i=>{const x=wrap(hash(i,8,2)*34+Math.sin(T0*.4+i)*3,cx,34),z=wrap(hash(i,9,2)*34+Math.cos(T0*.3+i*2)*3,cz,34);return[x,world.H(x,z)+.6+hash(i,1,4)*2+Math.sin(T0+i)*.4,z]});
mist.material.color.copy(fog.color).lerp(C(0xffffff),.18*day);
fill(mist,cave>.5?0:Math.round((biome=='swamp'?70:dawn>.1||fg>.3?45:biome=='river'?24:0)*(q.motes>50?1:.5)),i=>{const x=wrap(hash(i,2,6)*150+T0*(.5+wind),cx,150),z=wrap(hash(i,3,6)*150,cz,150);return[x,Math.max(world.H(x,z),world.level(x,z))+1.4+hash(i,4,6)*2,z]});
fill(spray,Math.hypot(p.x+140,p.z+120)<200?60:0,i=>{const t=(T0*(.5+hash(i,1,8))+hash(i,2,8))%1,an=hash(i,3,8)*6.28;return[-139+Math.cos(an)*t*6,17.5+Math.sin(t*3.14)*4*hash(i,4,8),-119+Math.sin(an)*t*6]});
// feixes de luz
const beam=q.rays&&wooded&&!moon?day*(1-cl)*(.05+dusk*.09):0;rayMat.opacity=beam;
rays.forEach((m,i)=>{m.visible=beam>.005;const x=wrap(hash(i,1,12)*70,cx,70),z=wrap(hash(i,2,12)*70,cz,70);m.position.set(x,world.H(x,z),z);m.rotation.set(0,Math.atan2(cx-x,cz-z),-Math.atan2(dir.x,Math.max(.35,dir.y))*.8,'YXZ')});
if(windG){const t=au.currentTime;windG.gain.setTargetAtTime((.015+wind*.11)*open,t,.5);rainG.gain.setTargetAtTime(rn*.09*open,t,.5)}
if((chirp-=dt)<=0){chirp=1.5+Math.random()*4;ambience(biome,day,rn)}
return{day,cave}}
return{update,setQuality,sound}}
