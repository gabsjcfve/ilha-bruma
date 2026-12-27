import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {SPECIES,CLIPS,clipFor,pose,fadeTime,strideScale,bankAngle,jumpArc,jumpDuration} from './pose.js';
import {SPECIES_STYLE,speciesPaint} from './palette.js';
const cache={},lifts={},loader=new FBXLoader(),problems=new Map();
export const modelProblems=()=>[...problems.values()].join('\n');
// o FBXLoader converte sRGB→linear cores que o Blender já exportou em linear: desfaz uma vez
function fixColors(f){const done=new Set();f.traverse(o=>{for(const m of[o.material].flat())if(m&&!done.has(m)){done.add(m);m.color.convertLinearToSRGB()}});return f}
const load=k=>cache[k]??=loader.loadAsync(`models/${SPECIES[k]}.fbx`).then(f=>{fixColors(f);
// cor forte por espécie: pinta cada material do FBX pelo papel do nome
// (corpo/barriga/destaque/preto), sem trocar o modelo CC0 nem textura externa
const st=SPECIES_STYLE[k],done=new Set();
f.traverse(o=>{for(const m of[o.material].flat())if(m&&!done.has(m)){done.add(m);
if(m.color)m.color.set(speciesPaint(k,m.name).color);
if(m.emissive)m.emissive.set(st.emissive);m.flatShading=true;m.needsUpdate=true}});return f})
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
 if('shininess'in m){const black=role=='black';
  m.shininess=black?95:12; // olho/garra com brilho; corpo fosco, sem estourar faceta
  m.specular?.set(black?0xffffff:0x2a2a2a)}
 const rimK=role=='black'?.12:role=='light'?.55:role=='accent'?.8:1;
 const uni={uRimColor:{value:new T.Color(st.rim)},uRimStrength:{value:st.rimStrength*rimK},
  uMarkColor:{value:new T.Color(st.mark)},uMarkStrength:{value:role=='body'?st.markStrength:0},
  uMarkFreq:{value:st.markFreq},uMarkKind:{value:st.markKind},
  uMarkMin:{value:box.min.clone()},uMarkInv:{value:new T.Vector3(1/Math.max(1,box.max.x-box.min.x),1/Math.max(1,box.max.y-box.min.y),1/Math.max(1,box.max.z-box.min.z))}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uni);
  sh.vertexShader='varying vec3 vBrumaP;uniform vec3 uMarkMin,uMarkInv;\n'+sh.vertexShader.replace(
   '#include <project_vertex>','#include <project_vertex>\nvBrumaP=(transformed-uMarkMin)*uMarkInv;');
  sh.fragmentShader=('varying vec3 vBrumaP;uniform vec3 uRimColor,uMarkColor;'+
   'uniform float uRimStrength,uMarkStrength,uMarkFreq,uMarkKind;\n')+sh.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    {float band=sin(vBrumaP.z*uMarkFreq+sin(vBrumaP.y*9.)*.35)*.5+.5;
     float spot=sin(vBrumaP.z*uMarkFreq)*sin(vBrumaP.y*uMarkFreq*.72+1.3)*.5+.5;
     float pat=smoothstep(.42,.78,mix(band,spot,uMarkKind));
     float dorsal=smoothstep(.12,.58,vBrumaP.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,uMarkColor,pat*dorsal*uMarkStrength);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 viewDir=normalize(vViewPosition);
     float rim=pow(1.-max(dot(normal,viewDir),0.),3.);
     totalEmissiveRadiance+=uRimColor*rim*uRimStrength;}`)};
 m.customProgramCacheKey=()=>'bruma-dino-rim1';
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
  r.addColorStop(0,'rgba(6,18,8,.85)');r.addColorStop(.55,'rgba(6,18,8,.45)');r.addColorStop(1,'rgba(6,18,8,0)');
  g.fillStyle=r;g.fillRect(0,0,128,128);blobTex=new T.CanvasTexture(c)}
 const blob=new T.Mesh(new T.CircleGeometry(len*.44,24).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:blobTex,transparent:true,opacity:.65,depthWrite:false}));
 blob.position.y=.04;blob.scale.set(.78,1,1.28);blob.renderOrder=1;return blob}
export async function prepare(k,len){
const base=await load(k),f=clone(base),warn=[],bones=[];
const box=measure(f),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),mats=[];
f.traverse(o=>{if(o.material){o.material=[o.material].flat().map(m=>{const c=dressMaterial(m.clone(),k,box);mats.push({m:c,base:c.emissive?c.emissive.clone():null});return c});if(o.material.length==1)o.material=o.material[0]}});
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
// mistura por pesos próprios: interromper uma transição não causa salto
export function controller(d){const A={},w={},L={},ts={};
for(const n of[...CLIPS,'Attack2']){const key=n=='Attack2'?'Attack':n;let clip=d.clips[key];if(!clip)continue;if(n=='Attack2')clip=clip.clone();
const a=A[n]=d.mixer.clipAction(clip);if(n.startsWith('Attack')||n=='Death'||n=='Jump'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}a.play();a.enabled=false;w[n]=0;L[n]=d.lift[key];ts[n]=1}
const c={cur:null,A,w,fade:.3,
play(n,{end,instant,restart}={}){const a=A[n];if(!a||(c.cur==n&&!instant&&!restart))return;const prev=A[c.cur],loco=x=>x=='Walk'||x=='Run';
c.fade=Math.max(.05,fadeTime(c.cur,n));
if(w[n]<.01||instant||restart||n.startsWith('Attack')||n=='Jump'){a.reset().play();if(loco(n)&&loco(c.cur))a.time=prev.time/prev.getClip().duration*a.getClip().duration}
if(end)a.time=a.getClip().duration;c.cur=n;if(instant)for(const m in w)w[m]=+(m==n)},
busy:()=>c.cur?.startsWith('Attack')&&A[c.cur].time<A[c.cur].getClip().duration*.8,
speed(n,target,dt){ts[n]+=(target-ts[n])*Math.min(1,dt*7);A[n]?.setEffectiveTimeScale(ts[n])},
update(dt){const step=dt/c.fade;let sum=0,up=0;for(const n in w){w[n]+=Math.max(-step,Math.min(step,(n==c.cur)-w[n]));sum+=w[n]}
for(const n in w){const a=A[n];a.enabled=w[n]>0;a.setEffectiveWeight(sum?w[n]/sum:0)}d.mixer.update(dt);
for(const n in w)if(w[n]){const x=A[n].time/A[n].getClip().duration*12,i=Math.min(11,x|0);up+=(L[n][i]+(L[n][i+1]-L[n][i])*(x-i))*w[n]/sum}
return up*d.scale}};return c}
export function makeDino(scene,k,len){const o=new T.Group(),u=o.userData={t:0,v:0,bow:0,lie:0,sh:0,len,first:true,roll:0,ang:0,prevR:null,stepAcc:0,wasJump:0,flash:0};scene.add(o);
// marcador visível enquanto o modelo não carrega
const mark=new T.Mesh(new T.BoxGeometry(len*.2,len*.3,len*.8).translate(0,len*.15,0),new T.MeshBasicMaterial({color:0xff40c0,wireframe:true}));o.add(mark);
const blob=contactShadow(len);u.blob=blob;o.add(blob);
const get=()=>prepare(k,len).then(d=>{o.remove(mark);o.add(d.pivot);d.f.traverse(m=>{if(m.isMesh&&m.name!='bruma-eye')m.castShadow=true});u.d=d;u.c=controller(d);
d.warn.length?problems.set(k,SPECIES[k]+': '+d.warn.join(', ')):problems.delete(k)})
.catch(e=>{console.error(e);problems.set(k,`${SPECIES[k]} não carregou (${e.message}). Tentando de novo…`);setTimeout(get,5000)});
get();return o}
export function animate(o,e,dt,scale,H){const u=o.userData,dx=e.x-o.position.x,dz=e.z-o.position.z,jump=u.first||Math.hypot(dx,dz)>8,k=jump?1:Math.min(1,dt*12);u.first=false;
o.position.x+=dx*k;o.position.z+=dz*k;
const ground=H(o.position.x,o.position.z),air=jumpArc(e.jump,u.len,scale);
o.position.y=ground+air;
if(u.blob){const spread=1+Math.min(air,2)*.22;u.blob.material.opacity=.65/(1+air*1.4);u.blob.scale.set(.78*spread,1,1.28*spread)}
// pouso: poeira/respingo uma vez, ao fim do arco
if(u.wasJump>0&&!(e.jump>0)&&!jump)u.fx?.('land',o,e,u);
u.wasJump=e.jump||0;
// inclina o corpo conforme o declive (limitado, para os pés não saírem do chão)
const sx=Math.sin(e.r)*u.len*.25,sz=Math.cos(e.r)*u.len*.25,pitch=Math.atan2(H(o.position.x-sx,o.position.z-sz)-H(o.position.x+sx,o.position.z+sz),u.len*.5);o.rotation.order='YXZ';o.rotation.x+=(Math.max(-.4,Math.min(.4,pitch))-o.rotation.x)*(jump?1:Math.min(1,dt*6));
// velocidade e giro reais (para passo, inclinação na curva e partículas)
const moved=jump?0:Math.hypot(dx,dz)*k;
u.v=jump?0:u.v+(moved/Math.max(dt,.001)-u.v)*Math.min(1,dt*8);u.t+=dt;
const dYaw=Math.atan2(Math.sin(e.r-o.rotation.y),Math.cos(e.r-o.rotation.y));
o.rotation.y+=dYaw*k;
const angVel=jump||dt<=0?0:dYaw*k/dt;u.ang+=(angVel-u.ang)*Math.min(1,dt*6);
const side=Math.atan2(H(o.position.x+sz,o.position.z-sx)-H(o.position.x-sz,o.position.z+sx),u.len*.5);
const rollTarget=jump?0:bankAngle(u.ang,u.v,u.len*scale)+Math.max(-.18,Math.min(.18,side))*.45;
u.roll+=(rollTarget-u.roll)*Math.min(1,dt*5);o.rotation.z=u.roll;
o.scale.setScalar(scale);
u.moving=u.v>(u.moving?.3:.8);const{c,d}=u;if(!c)return;
const p=pose(e,u.moving),dead=p.clip=='Death',loco=p.clip=='Attack'||p.clip=='Jump'?u.moving?(e.run?'Run':'Walk'):'Idle':p.clip;
if(!c.cur||jump||(c.cur=='Death'&&!dead))c.play(dead?'Death':'Idle',{end:dead,instant:true});
if(dead)c.play('Death');
else if(p.clip=='Jump'&&p.key!==u.jkey){u.jkey=p.key;c.play('Jump',{restart:true})}
else if(p.clip=='Attack'&&p.key!==u.key){u.key=p.key;c.play(c.cur=='Attack'?'Attack2':'Attack',{restart:true})}
else if(!c.busy()&&c.cur!='Jump'||(c.cur=='Jump'&&!(e.jump>0)))c.play(loco);
// pés sem deslizar: timeScale pela velocidade real, tamanho visual e duração do clipe
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),visual=u.len*scale;
for(const n of['Walk','Run']){const a=c.A[n];if(a)c.speed(n,strideScale(u.v,visual,n,a.getClip().duration),dt)}
for(const n of['Attack','Attack2']){const a=c.A[n];if(a){const t=a.getClip().duration;a.setEffectiveTimeScale(t/clamp(t,.75,1.2))}}
if(c.A.Jump)c.A.Jump.setEffectiveTimeScale(c.A.Jump.getClip().duration/jumpDuration(u.len));
// passos: poeira correndo no seco, respingo na água rasa (cadência pela distância)
if(u.moving&&!air&&!dead){u.stepAcc+=moved;const stride=visual*(e.run?.62:.85);
if(u.stepAcc>stride){u.stepAcc=0;u.fx?.(e.run?'run':'step',o,e,u)}}
const up=c.update(dt),s=Math.min(1,dt*8);
// reações por código: comer (bicadas), beber (pescoço baixo e lento), descansar (respira), dano (recuo+flash)
const eat=p.fx=='eat',drink=p.fx=='drink';
u.bow+=((eat?.24+Math.sin(u.t*7)*.07:drink?.3+Math.sin(u.t*2.4)*.04:0)-u.bow)*s;
u.lie+=((p.fx=='lie'?1:0)-u.lie)*s;u.sh+=((p.fx=='hurt'?.07:0)-u.sh)*s;
u.flash+=((p.fx=='hurt'?1:0)-u.flash)*Math.min(1,dt*14);
if(d.mats)for(const{m,base}of d.mats)if(m.emissive&&base)m.emissive.setRGB(base.r+.55*u.flash,base.g+.08*u.flash,base.b+.05*u.flash);
const breathe=u.lie*Math.sin(u.t*1.6)*u.len*.012;
d.pivot.rotation.set(u.bow,d.yaw,Math.sin(u.t*40)*u.sh);
d.pivot.position.set(0,up-u.lie*u.len*.08+breathe,-u.sh*u.len*.5)}
