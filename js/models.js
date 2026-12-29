import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {SPECIES,CLIPS,clipFor,pose,fadeTime,strideScale,strideFactor,gaitFor,bankAngle,jumpArc,jumpDuration,liftScaleFor,jumpPhase,jumpSquash,hitstopFor,recoilFor} from './pose.js';
import {SPECIES_STYLE,speciesPaint,NORMAL_SCALE,roughnessFor,shininessFor,specFor,contactAO,SSS,sssFor} from './palette.js';
import {heightNormal} from './flora.js';
import {createPosture} from './posture.js';
import {createGait} from './gait.js';
import {trackSpeed,syncPhase} from './pose.js';
import {hash} from './world.js';
const cache={},lifts={},loader=new FBXLoader(),problems=new Map();
// Cinema item 2: pele com escamas/rugas — mapa de normais procedural em
// canvas. Os FBX Quaternius nao tem UV, entao geramos UV cilindrico em
// volta do eixo do corpo (costura na barriga) uma vez por especie; a
// padronagem gruda na pele e acompanha a animacao (pose de ligacao).
let skinTex=null;
function skinNormal(){return skinTex??=heightNormal(256,256,g=>{
for(let row=0;row<15;row++)for(let col=-1;col<9;col++){
const x=col*32+(row%2)*16,y=row*18,v=150+hash(row,col+3,51)*60|0;
g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();
g.ellipse(x,y,17,12,0,0,7);g.fill();
g.strokeStyle='rgba(40,40,40,.85)';g.lineWidth=2.4;g.beginPath();
g.ellipse(x,y,17,12,0,.15*Math.PI,.85*Math.PI);g.stroke()}
for(let i=0;i<26;i++){const y=hash(i,1,52)*256;g.strokeStyle='rgba(52,52,52,.5)';
g.lineWidth=1.4;g.beginPath();g.moveTo(0,y);
for(let x=0;x<=256;x+=32)g.lineTo(x,y+Math.sin(x*.09+i)*3);g.stroke()}},1.9)}
function genUV(f){f.traverse(o=>{if(!o.isMesh||o.geometry.attributes.uv)return;
const pos=o.geometry.attributes.position;if(!pos)return;
o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox,
size=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3());
const axisZ=size.z>=size.x,maxDim=Math.max(size.x,size.y,size.z)||1;
const uv=new Float32Array(pos.count*2);
for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
const perp=axisZ?x-c.x:z-c.z,along=axisZ?z-bb.min.z:x-bb.min.x;
// theta=0 no dorso, +-pi na barriga (costura escondida embaixo)
const th=Math.atan2(perp,y-c.y);
uv[i*2]=(th/6.2832+.5)*5;uv[i*2+1]=along/maxDim*7}
o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))})}
// registro p/ escalar a normal por qualidade (Baixo nem amostra)
const dressedMats=new Set();let dinoNormalK=NORMAL_SCALE.med;
// cinema item 8: sol compartilhado p/ o SSS das partes finas; game.js
// liga nos uniforms oficiais (uni) antes de criar os dinos; a previa
// do menu usa o padrao (sol alto, SSS discreto)
const dinoSun={sunDir:{value:new T.Vector3(.5,.8,.3).normalize()},
sunCol:{value:new T.Color(.55,.48,.38)},sss:{value:SSS.med.dino}};
export function setDinoSun(uni){if(uni?.sunDir)dinoSun.sunDir=uni.sunDir;
if(uni?.sunCol)dinoSun.sunCol=uni.sunCol}
export function setDinoQuality(name){dinoNormalK=NORMAL_SCALE[name]??1;
for(const e of dressedMats){const want=dinoNormalK>0?skinNormal():null;
if(e.m.normalMap!==want){e.m.normalMap=want;e.m.needsUpdate=true}
e.m.normalScale?.setScalar(e.base*dinoNormalK)}dinoSun.sss.value=(SSS[name]||SSS.med).dino}
export const modelProblems=()=>[...problems.values()].join('\n');
// o FBXLoader converte sRGB→linear cores que o Blender já exportou em linear: desfaz uma vez
function fixColors(f){const done=new Set();f.traverse(o=>{for(const m of[o.material].flat())if(m&&!done.has(m)){done.add(m);m.color.convertLinearToSRGB()}});return f}
const load=k=>cache[k]??=loader.loadAsync(`models/${SPECIES[k]}.fbx`).then(f=>{fixColors(f);
// cor forte por espécie: pinta cada material do FBX pelo papel do nome
// (corpo/barriga/destaque/preto), sem trocar o modelo CC0 nem textura externa
const st=SPECIES_STYLE[k],done=new Set();
f.traverse(o=>{for(const m of[o.material].flat())if(m&&!done.has(m)){done.add(m);
if(m.color)m.color.set(speciesPaint(k,m.name).color);
if(m.emissive)m.emissive.set(st.emissive);m.flatShading=true;m.needsUpdate=true}});genUV(f);return f})
.catch(e=>{delete cache[k];throw e});
// limites reais da geometria já deformada pelos ossos (precise=true)
export function measure(f){f.updateMatrixWorld(true);f.traverse(o=>o.isSkinnedMesh&&o.skeleton.update());return new T.Box3().setFromObject(f,true)}
// quanto cada clipe afunda no chão, em 13 instantes
function liftTable(f,clips,floor){const m=new T.AnimationMixer(f),out={};for(const n in clips){m.stopAllAction();const a=m.clipAction(clips[n]).setLoop(T.LoopOnce);a.clampWhenFinished=true;a.play();
out[n]=Array.from({length:13},(_,i)=>{a.paused=false;a.time=clips[n].duration*i/12;m.update(0);return Math.max(0,floor-measure(f).min.y)})}m.stopAllAction();m.uncacheRoot(f);return out}
// Luz de borda (rim) + marcas procedurais no dorso, baratos: um programa só
// para todos os dinos (customProgramCacheKey), sem pós-processamento.
// Aplicado nos materiais CLONADOS de prepare(): o flash de dano (Fase 3)
// continua mexendo só no emissive, sem apagar rim nem marcas.
function dressMaterial(m,k,box){
 const st=SPECIES_STYLE[k],{role}=speciesPaint(k,m.name);
 if('shininess'in m){ // cinema item 3: rugosidade por papel (palette)
  m.shininess=shininessFor(roughnessFor(role,0));
  const si=specFor(role,0);m.specular?.setRGB(si,si,si)}
 const rimK=role=='black'?.12:role=='light'?.55:role=='accent'?.8:1;
 if(role!='black'&&'normalMap'in m){const base=role=='accent'?.55:.95;
  m.normalMap=dinoNormalK>0?skinNormal():null;
  m.normalScale=new T.Vector2(base*dinoNormalK,base*dinoNormalK);
  dressedMats.add({m,base})}
 const uni={uRimColor:{value:new T.Color(st.rim)},uRimStrength:{value:st.rimStrength*rimK},
  uSunDir:dinoSun.sunDir,uSunCol:dinoSun.sunCol,uSssQ:dinoSun.sss,
  uSssK:{value:sssFor(k,role)},uSssTop:{value:role=='accent'?1:0},
  uMarkColor:{value:new T.Color(st.mark)},uMarkStrength:{value:role=='body'?st.markStrength:0},
  uMarkFreq:{value:st.markFreq},uMarkKind:{value:st.markKind},
  uMarkMin:{value:box.min.clone()},uMarkInv:{value:new T.Vector3(1/Math.max(1,box.max.x-box.min.x),1/Math.max(1,box.max.y-box.min.y),1/Math.max(1,box.max.z-box.min.z))}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uni);
  sh.vertexShader='varying vec3 vBrumaP;varying vec3 vSunV;uniform vec3 uMarkMin,uMarkInv,uSunDir;\n'+sh.vertexShader.replace(
   '#include <project_vertex>','#include <project_vertex>\nvBrumaP=(transformed-uMarkMin)*uMarkInv;vSunV=normalMatrix*uSunDir;');
  sh.fragmentShader=('varying vec3 vBrumaP;varying vec3 vSunV;uniform vec3 uRimColor,uMarkColor,uSunCol;'+
   'uniform float uRimStrength,uMarkStrength,uMarkFreq,uMarkKind,uSssK,uSssQ,uSssTop;\n')+sh.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    {float band=sin(vBrumaP.z*uMarkFreq+sin(vBrumaP.y*9.)*.35)*.5+.5;
     float spot=sin(vBrumaP.z*uMarkFreq)*sin(vBrumaP.y*uMarkFreq*.72+1.3)*.5+.5;
     float pat=smoothstep(.42,.78,mix(band,spot,uMarkKind));
     float dorsal=smoothstep(.12,.58,vBrumaP.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,uMarkColor,pat*dorsal*uMarkStrength);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 viewDir=normalize(vViewPosition);
     // tarefa 2: rim mais largo (expoente 3 -> 2.1) p/ o contorno ler
     // mesmo em tons de cinza, sem virar halo
     float rim=pow(1.-max(dot(normal,viewDir),0.),2.1);
     totalEmissiveRadiance+=uRimColor*rim*uRimStrength;
     // cinema item 8: SSS falso — crista/placa/garganta acendem no
     // contraluz; topo do destaque (crista/placas) transluz mais
     float back=pow(max(dot(viewDir,normalize(-vSunV)),0.),3.);
     float edge=pow(1.-abs(dot(normal,viewDir)),1.5);
     float top=mix(1.,smoothstep(.3,.85,vBrumaP.y)*.85+.3,uSssTop);
     float sss=back*(.35+.65*edge)*top*uSssK*uSssQ;
     totalEmissiveRadiance+=uSunCol*(diffuseColor.rgb*2.2+vec3(.13,.07,.02))*sss;}`)};
 m.customProgramCacheKey=()=>'bruma-dino-sss1';
 return m}
// Olhos visíveis: esferinhas escuras brilhantes presas ao osso Head (seguem a
// animação), dimensionadas pelo comprimento da cabeça de cada espécie.
const eyeGeo=new T.SphereGeometry(1,10,8),eyeMat=new T.MeshPhongMaterial({color:0x120d09,shininess:110,specular:0xffffff,emissive:0x000000});
function addEyes(pivot,bones){
 const head=bones.find(b=>b.name=='Head'),end=bones.find(b=>b.name=='Head_end');
 if(!head||!end)return 0;
 pivot.updateMatrixWorld(true);
 const inv=pivot.matrixWorld.clone().invert();
 const hp=head.getWorldPosition(new T.Vector3()).applyMatrix4(inv);
 const ep=end.getWorldPosition(new T.Vector3()).applyMatrix4(inv);
 const fwd=ep.clone().sub(hp),headLen=fwd.length();if(!(headLen>0))return 0;fwd.normalize();
 const side=new T.Vector3().crossVectors(new T.Vector3(0,1,0),fwd).normalize();
 const boneScale=head.getWorldScale(new T.Vector3());
 for(const sgn of[-1,1]){
  const at=hp.clone().addScaledVector(fwd,headLen*.34)
   .addScaledVector(side,sgn*headLen*.27);at.y+=headLen*.13;
  const eye=new T.Mesh(eyeGeo,eyeMat);eye.name='bruma-eye';eye.castShadow=false;
  eye.position.copy(head.worldToLocal(pivot.localToWorld(at.clone())));
  const r=headLen*.078*pivot.scale.x; // raio em unidades do mundo
  eye.scale.set(r/Math.max(1e-6,boneScale.x),r/Math.max(1e-6,boneScale.y),r/Math.max(1e-6,boneScale.z));
  head.add(eye)}
 return 2}
// Sombra de contato suave: disco com gradiente radial (sem textura externa),
// mais escura no centro e sumindo na borda — ancora o filhote no chão mesmo
// no Baixo (sem shadow map) e quando a sombra real está longe/deslocada.
let blobTex=null;
function contactShadow(len){
 if(!blobTex){const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,64);
  r.addColorStop(0,'rgba(6,18,8,.9)');r.addColorStop(.45,'rgba(6,18,8,.55)');r.addColorStop(.75,'rgba(6,18,8,.22)');r.addColorStop(1,'rgba(6,18,8,0)');
  g.fillStyle=r;g.fillRect(0,0,128,128);blobTex=new T.CanvasTexture(c)}
 const blob=new T.Mesh(new T.CircleGeometry(len*.44,24).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:blobTex,transparent:true,opacity:.8,depthWrite:false}));
 blob.position.y=.04;blob.scale.set(.78,1,1.28);blob.renderOrder=2;return blob}
export async function prepare(k,len){
const base=await load(k),f=clone(base),warn=[],bones=[];
const box=measure(f),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),mats=[];
f.traverse(o=>{if(o.material){o.material=[o.material].flat().map(m=>{const c=dressMaterial(m.clone(),k,box);mats.push({m:c,base:c.emissive?c.emissive.clone():null,role:speciesPaint(k,c.name).role});return c});if(o.material.length==1)o.material=o.material[0]}});
if(!(size.y>0&&Number.isFinite(size.length())))throw Error('geometria vazia ou inválida');
f.traverse(o=>{if(o.isMesh)o.frustumCulled=false;if(o.isBone)bones.push(o)});
const head=bones.find(b=>b.name=='Head'),tail=bones.find(b=>b.name=='Tail5');let yaw=0;
if(head&&tail){const d=head.getWorldPosition(new T.Vector3()).sub(tail.getWorldPosition(new T.Vector3()));yaw=-Math.round(Math.atan2(d.x,d.z)/(Math.PI/2))*Math.PI/2}
else warn.push('sem osso Head/Tail5 (frente presumida em +Z)');
const names=base.animations.map(a=>a.name),find=n=>T.AnimationClip.findByName(base.animations,clipFor(names,n)),clips={};
for(const n of CLIPS){const clip=find(n)||find('Idle')||base.animations[0];if(!find(n))warn.push('clipe '+n+' ausente');if(clip)clips[n]=clip}
const lift=lifts[k]??=liftTable(f,clips,box.min.y);
const scale=len/Math.max(size.x,size.z),pivot=new T.Group();pivot.rotation.order='YXZ';pivot.rotation.y=yaw;pivot.scale.setScalar(scale);
f.position.set(-c.x,-box.min.y,-c.z);pivot.add(f);const eyes=addEyes(pivot,bones);
return{f,pivot,yaw,scale,size,bones,clips,lift,warn,mats,eyes,all:base.animations,mixer:new T.AnimationMixer(f)}}
// mistura por pesos próprios: interromper uma transição não causa salto,
// porque o peso parte do valor atual (nunca de 0/1) e a curva é smoothstep
export function controller(d){const A={},w={},L={},ts={};
for(const n of[...CLIPS,'Attack2']){const key=n=='Attack2'?'Attack':n;let clip=d.clips[key];if(!clip)continue;if(n=='Attack2')clip=clip.clone();
const a=A[n]=d.mixer.clipAction(clip);if(n.startsWith('Attack')||n=='Death'||n=='Jump'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}a.play();a.enabled=false;w[n]=0;L[n]=d.lift[key];ts[n]=1}
const c={cur:null,A,w,fade:.3,over:null,overW:0,gait:null,
play(n,{end,instant,restart}={}){const a=A[n];if(!a||(c.cur==n&&!instant&&!restart))return;const prev=A[c.cur],loco=x=>x=='Walk'||x=='Run';
c.fade=Math.max(.05,fadeTime(c.cur,n));
if(w[n]<.01||instant||restart){a.reset().play();if(loco(n)&&loco(c.cur)&&prev)a.time=prev.time/prev.getClip().duration*a.getClip().duration}
if(end)a.time=a.getClip().duration;c.cur=n;if(instant){for(const m in w)w[m]=+(m==n);c.over=null;c.overW=0}},
// mordida correndo: as pernas continuam no clipe de locomoção por baixo do
// Attack (peso parcial), em vez de congelar deslizando pelo chão
overlay(n,weight){c.over=n&&n!=c.cur?n:null;c.overTarget=c.over?weight:0},
busy:()=>c.cur?.startsWith('Attack')&&A[c.cur].time<A[c.cur].getClip().duration*.8,
speed(n,target,dt){ts[n]+=(target-ts[n])*Math.min(1,dt*7);A[n]?.setEffectiveTimeScale(ts[n])},
update(dt){const step=dt/c.fade;c.overW+=( (c.overTarget||0)-c.overW)*Math.min(1,dt*9);
let sum=0,up=0;const eff={};
for(const n in w){const target=n==c.cur?1-c.overW:n==c.over?c.overW:0;
w[n]+=Math.max(-step,Math.min(step,target-w[n]));eff[n]=w[n]*w[n]*(3-2*w[n]);sum+=eff[n]}
for(const n in w){const a=A[n];a.enabled=w[n]>0;a.setEffectiveWeight(sum?eff[n]/sum:0)}
// Walk e Run misturados andam em fase
const g=c.gait?.info;if(g?.Walk&&g.Run&&w.Walk>0&&w.Run>0){
const lead=c.cur=='Walk'||c.cur=='Run'?c.cur:w.Run>w.Walk?'Run':'Walk',f=lead=='Run'?'Walk':'Run';
A[f].time=syncPhase(A[lead].time/A[lead].getClip().duration,g[lead].phase,g[f].phase)*A[f].getClip().duration}
d.mixer.update(dt);
for(const n in w)if(eff[n]){const x=A[n].time/A[n].getClip().duration*12,i=Math.min(11,x|0);up+=(L[n][i]+(L[n][i+1]-L[n][i])*(x-i))*liftScaleFor(n)*eff[n]/sum}
return up*d.scale}};return c}
let _reflTex=null,_reflGeo=null;
function reflTex(){if(!_reflTex){const c=document.createElement('canvas');
c.width=64;c.height=128;const g=c.getContext('2d');
const gr=g.createLinearGradient(0,0,0,128);
gr.addColorStop(0,'rgba(10,16,12,.85)');gr.addColorStop(.55,'rgba(10,16,12,.4)');
gr.addColorStop(1,'rgba(10,16,12,0)');g.fillStyle=gr;g.fillRect(0,0,64,128);
g.globalCompositeOperation='destination-in';
const side=g.createLinearGradient(0,0,64,0);
side.addColorStop(0,'rgba(0,0,0,0)');side.addColorStop(.3,'rgba(0,0,0,1)');
side.addColorStop(.7,'rgba(0,0,0,1)');side.addColorStop(1,'rgba(0,0,0,0)');
g.fillStyle=side;g.fillRect(0,0,64,128);
_reflTex=new T.CanvasTexture(c)}return _reflTex}
function reflGeo(){return _reflGeo??=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,.5)}
export function makeDino(scene,k,len){const o=new T.Group(),u=o.userData={t:0,v:0,feed:0,sip:0,lie:0,sh:0,k,len,first:true,roll:0,ang:0,prevR:null,stepAcc:0,wasJump:0,flash:0,gait:'Walk',hitstop:0,recoil:0,landT:0,wasHurt:0,wasDead:false,atkHit:false,fxT:0,lean:0,acc:0};scene.add(o);
// marcador visível enquanto o modelo não carrega
const mark=new T.Mesh(new T.BoxGeometry(len*.2,len*.3,len*.8).translate(0,len*.15,0),new T.MeshBasicMaterial({color:0xff40c0,wireframe:true}));o.add(mark);
const blob=contactShadow(len);u.blob=blob;o.add(blob);
// cinema item 7: borrao de reflexo do proprio dino na agua (falso, sem
// render extra): faixa escura da cor do corpo esticada p/ a camera,
// tremendo via opacidade; game.js posiciona na superficie da agua
const refl=new T.Mesh(reflGeo(),new T.MeshBasicMaterial({map:reflTex(),
color:SPECIES_STYLE[k].body,transparent:true,opacity:0,depthWrite:false}));
refl.visible=false;refl.renderOrder=2;u.refl=refl;o.add(refl);
const get=()=>prepare(k,len).then(d=>{o.remove(mark);o.add(d.pivot);d.f.traverse(m=>{if(m.isMesh&&m.name!='bruma-eye'){m.castShadow=true;m.receiveShadow=true}});u.d=d;u.c=controller(d);u.tailBones=['Tail1','Tail2','Tail3'].map(n=>d.bones.find(b=>b.name==n)).filter(Boolean);u.headBone=d.bones.find(b=>b.name=='Head');u.posture=createPosture(d,k);u.gaitFix=createGait(d,k);u.c.gait=u.gaitFix;
d.warn.length?problems.set(k,SPECIES[k]+': '+d.warn.join(', ')):problems.delete(k)})
.catch(e=>{console.error(e);problems.set(k,`${SPECIES[k]} não carregou (${e.message}). Tentando de novo…`);setTimeout(get,5000)});
get();return o}
export function animate(o,e,dt,scale,H,wet=0){const u=o.userData,dx=e.x-o.position.x,dz=e.z-o.position.z,jump=u.first||Math.hypot(dx,dz)>8;
// suavização independente da taxa de quadros (30 fps no celular = mesmo gesto)
const damp=(rate)=>jump?1:1-Math.exp(-dt*rate),k=damp(12);u.first=false;
o.position.x+=dx*k;o.position.z+=dz*k;
const ground=H(o.position.x,o.position.z),air=jumpArc(e.jump,u.len,scale)*.45,visual=u.len*scale;
o.position.y=ground+air;
if(u.blob){const ca=contactAO(air);u.blob.material.opacity=ca.opacity;u.blob.scale.set(.78*ca.spread,1,1.28*ca.spread);u.blob.position.y=(.045-air)/Math.max(scale,.2)}
// pouso: poeira/respingo uma vez + agachamento residual curto
if(u.wasJump>0&&!(e.jump>0)&&!jump){u.fx?.('land',o,e,u);u.landT=.16}
u.wasJump=e.jump||0;u.landT=Math.max(0,u.landT-dt);
// velocidade e giro reais (passo, curva, partículas); aceleração p/ o tronco
const moved=jump?0:Math.hypot(dx,dz)*k,prevV=u.v;
const target=trackSpeed(u.track??={},e.x,e.z,dt);
u.v=jump?0:u.v+(target-u.v)*damp(8);u.t+=dt;
u.acc=jump?0:u.acc+((u.v-prevV)/Math.max(dt,.001)-u.acc)*damp(5);
const dYaw=Math.atan2(Math.sin(e.r-o.rotation.y),Math.cos(e.r-o.rotation.y));
o.rotation.y+=dYaw*k;
const angVel=jump||dt<=0?0:dYaw*k/dt;u.ang+=(angVel-u.ang)*damp(6);
// declive: frente/trás (pitch) e lado (roll), limitado p/ o pé não sair do
// chão; gigante acompanha o relevo mais devagar que o filhote
const sx=Math.sin(e.r)*u.len*.25,sz=Math.cos(e.r)*u.len*.25;
const slopePitch=Math.max(-.4,Math.min(.4,Math.atan2(H(o.position.x-sx,o.position.z-sz)-H(o.position.x+sx,o.position.z+sz),u.len*.5)));
const side=Math.atan2(H(o.position.x+sz,o.position.z-sx)-H(o.position.x-sz,o.position.z+sx),u.len*.5);
const sizeRate=clampN(14/Math.max(visual,2),2.2,6);
u.lean+=(clampN(u.acc*.012,-.07,.09)-u.lean)*damp(4); // arranca inclinando p/ frente, freia p/ trás
const jumpPitch=e.jump>0?Math.cos(Math.PI*jumpPhase(e.jump,u.len))*.16*clampN(6/Math.max(visual,2),.5,1):0;
o.rotation.order='YXZ';
o.rotation.x+=(slopePitch+u.lean-jumpPitch-o.rotation.x)*damp(sizeRate);
const rollTarget=jump?0:bankAngle(u.ang,u.v,visual)+Math.max(-.18,Math.min(.18,side))*.45;
u.roll+=(rollTarget-u.roll)*damp(sizeRate+.5);o.rotation.z=u.roll;
o.scale.setScalar(scale);
// derrapagem: parou de repente correndo -> poeira uma vez
if(!jump&&prevV>4.5&&u.v<prevV*.45&&!(e.jump>0))u.fx?.('skid',o,e,u);
u.moving=u.v>(u.moving?.3:.8);const{c,d}=u;if(!c)return;
const p=pose(e,u.moving),dead=p.clip=='Death';
// marcha pela velocidade real medida (gaitFor); girar parado também mexe as pernas
u.gait=gaitFor(u.v,visual,u.k,c.A.Walk?.getClip().duration,u.gait,e.run);
const turning=!u.moving&&Math.abs(u.ang)>.7&&!e.rest;
const gait=u.moving?u.gait:turning?'Walk':'Idle';
const loco=p.clip=='Attack'||p.clip=='Jump'?gait:p.clip=='Walk'||p.clip=='Run'?gait:p.clip;
if(!c.cur||jump||(c.cur=='Death'&&!dead))c.play(dead?'Death':'Idle',{end:dead,instant:true});
if(dead){if(!u.wasDead&&!jump)u.fx?.('death',o,e,u);c.play('Death')}
else if(p.clip=='Jump'&&p.key!==u.jkey){u.jkey=p.key;c.play('Jump',{restart:true});u.fx?.('takeoff',o,e,u)}
else if(p.clip=='Attack'&&p.key!==u.key){u.key=p.key;u.atkHit=false;
 // reinicia o slot de ataque menos visível: interromper não dá salto
 c.play(w2(c,'Attack')<=w2(c,'Attack2')?'Attack':'Attack2',{restart:true})}
else if((!c.busy()&&c.cur!='Jump')||(c.cur=='Jump'&&!(e.jump>0)))c.play(loco);
u.wasDead=dead;
// pernas por baixo da mordida quando ela vem correndo (investida)
c.overlay(c.cur?.startsWith('Attack')&&u.moving?gait:null,.38);
// pés sem deslizar: timeScale pela velocidade real, espécie, escala e clipe
for(const n of['Walk','Run']){const a=c.A[n];if(a)c.speed(n,strideScale(turning?Math.abs(u.ang)*visual*.35:u.v,visual*(u.gaitFix?.info[n]?.stride??1),n,a.getClip().duration,u.k),dt)}
for(const n of['Attack','Attack2']){const a=c.A[n];if(a){const t=a.getClip().duration;a.setEffectiveTimeScale(t/clampN(t,.7,1.05))}}
if(c.A.Jump)c.A.Jump.setEffectiveTimeScale(c.A.Jump.getClip().duration/jumpDuration(u.len));
// impacto da mordida: no instante em que a boca fecha (~38% do clipe),
// hitstop visual curto + poeira na frente; não atrasa input nem simulação
if(c.cur?.startsWith('Attack')&&!u.atkHit){const a=c.A[c.cur];
if(a.time/a.getClip().duration>=.38){u.atkHit=true;u.hitstop=Math.max(u.hitstop,hitstopFor(visual,true));u.fx?.('bite',o,e,u)}}
// dano novo: recuo, flash, partículas e hitstop só neste bicho (local)
if(e.hurt>0&&!(u.wasHurt>0)&&!dead){u.recoil=1;u.hitstop=Math.max(u.hitstop,hitstopFor(visual,true));u.fx?.('hit',o,e,u)}
u.wasHurt=e.hurt||0;u.recoil*=Math.exp(-dt*7);
// passos: poeira correndo no seco, respingo na água rasa; cadência = meia
// passada medida da espécie (um pé de cada vez), não um número genérico
if(u.moving&&!air&&!dead){u.stepAcc+=moved;const stride=visual*strideFactor(u.k,u.gait)*.5;
if(u.stepAcc>stride){u.stepAcc=0;u.fx?.(u.gait=='Run'?'run':'step',o,e,u)}}
// comer/beber: respingo/folha no ritmo da bicada/gole, pelo pool existente
u.fxT-=dt;
if((p.fx=='eat'||p.fx=='drink')&&u.fxT<=0){u.fxT=p.fx=='eat'?.55:1.1;u.fx?.(p.fx,o,e,u)}
// hitstop: só o mixer deste bicho desacelera por milissegundos
const mdt=u.hitstop>0?dt*.12:dt;u.hitstop=Math.max(0,u.hitstop-dt);
u.posture?.restore();u.gaitFix?.restore();const up=c.update(mdt),s=damp(8);
// reações por código: comer, beber e deitar mexem no esqueleto (posture.js);
// dano (recuo+flash), parado (respira leve)
u.feed+=((p.fx=='eat'?1:0)-u.feed)*damp(6);u.sip+=((p.fx=='drink'?1:0)-u.sip)*damp(4.5);
u.lie+=((p.fx=='lie'&&!u.moving?1:0)-u.lie)*damp(3);
if(dead)u.feed=u.sip=u.lie=0;
// flash/recuo valem mesmo atacando ou pulando (a pose prioriza o clipe e
// perderia o fx 'hurt' justamente no troca-troca da mordida)
u.sh+=((e.hurt>0?.07:0)-u.sh)*s;
u.flash+=((e.hurt>0?1:0)-u.flash)*damp(16);
if(d.mats)for(const{m,base}of d.mats)if(m.emissive&&base)m.emissive.setRGB(base.r+.55*u.flash,base.g+.08*u.flash,base.b+.05*u.flash);
// pele molhada brilha (mergulho/chuva), seca volta a fosca: transicao suave
u.wet=(u.wet||0)+(Math.max(0,Math.min(1,wet))-(u.wet||0))*damp(2.5);
if(d.mats&&Math.abs(u.wet-(u.wetApplied??-1))>.015){u.wetApplied=u.wet;
for(const{m,role}of d.mats)if('shininess'in m){
m.shininess=shininessFor(roughnessFor(role,u.wet));
const si=specFor(role,u.wet);m.specular?.setRGB(si,si,si)}}
const breathe=(u.lie*Math.sin(u.t*1.6)*.006+(c.cur=='Idle'&&!dead?Math.sin(u.t*1.9)*.004:0))*u.len;
const squash=(e.jump>0?jumpSquash(jumpPhase(e.jump,u.len)):1)*(u.landT>0?1-Math.sin(u.landT/.16*Math.PI)*.06:1);
d.pivot.scale.set(d.scale*(2-squash)*.5+d.scale*.5,d.scale*squash,d.scale*(2-squash)*.5+d.scale*.5);
d.pivot.rotation.set(-u.recoil*.12,d.yaw+(c.cur=='Idle'?Math.sin(u.t*.7)*.02*(1-u.lie):0),Math.sin(u.t*40)*u.sh);
d.pivot.position.set(0,up+breathe,-u.sh*u.len*.5-u.recoil*recoilFor(visual)*u.len);
const wr=c.A.Run?.getEffectiveWeight()||0,ww=c.A.Walk?.getEffectiveWeight()||0;
// corrida com personalidade: balanço do tronco no ritmo da passada, por espécie
if(wr>0&&!dead)d.pivot.rotation.x+=Math.sin(c.A.Run.time/c.A.Run.getClip().duration*4*Math.PI)*RUN_BOB[u.k]*wr;
if(ww>0&&!dead)d.pivot.rotation.x+=Math.sin(c.A.Walk.time/c.A.Walk.getClip().duration*4*Math.PI)*RUN_BOB[u.k]*.45*ww;
// cauda e cabeca secundarios: os clipes quase nao mexem a cauda de lado
// (medido: 0,0-0,2 m) e a cabeca vai dura com o tronco. Giro suave no
// ritmo da passada, amplitude por especie, sem tocar nos FBX.
const locoW=Math.max(ww,wr);
if(locoW>.01&&!dead&&(u.tailBones?.length||u.headBone)){
const act=wr>ww?c.A.Run:c.A.Walk,ph=act.time/act.getClip().duration*2*Math.PI;
const sway=Math.sin(ph)*TAIL_SWAY[u.k]*locoW;
o.updateMatrixWorld(true);
u.tailBones?.forEach((b,i)=>turnWorld(o,b,0,1,0,sway*(1+i*.6)));
if(u.headBone)turnWorld(o,u.headBone,1,0,0,Math.sin(ph*2)*HEAD_BOB[u.k]*locoW)}
o.updateMatrixWorld(true);
u.gaitFix?.apply({Walk:c.A.Walk?.getEffectiveWeight()||0,Run:wr},!dead&&!air&&u.lie<.05?H:null,dt,visual);
u.posture?.apply({feed:u.feed,drink:u.sip,lie:u.lie,time:u.t,meat:u.k==0||u.k==3})}
// radianos: ágil balança mais, gigante quase nada
const RUN_BOB=[.045,.028,.016,.022,.012,.006];
// radianos: cauda viva no agil, discreta no gigante; cabeca contrapesa o tronco
const TAIL_SWAY=[.07,.055,.03,.05,.04,.025],HEAD_BOB=[.03,.035,.02,.025,.015,.02];
const _q1=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion(),_ax=new T.Vector3();
function turnWorld(root,o,x,y,z,angle){if(!angle)return;o.parent.getWorldQuaternion(_q1);
root.getWorldQuaternion(_q3);_ax.set(x,y,z).applyQuaternion(_q3).normalize();
_q2.setFromAxisAngle(_ax,angle);
_q3.copy(_q1).invert().multiply(_q2).multiply(_q1);o.quaternion.premultiply(_q3);o.updateMatrixWorld(true)}
const clampN=(x,a,b)=>Math.max(a,Math.min(b,x));
const w2=(c,n)=>c.w[n]??1;
