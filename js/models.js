import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {SPECIES,CLIPS,clipFor,pose} from './pose.js';
import {SPECIES_STYLE} from './palette.js';
const cache={},lifts={},loader=new FBXLoader(),problems=new Map();
export const modelProblems=()=>[...problems.values()].join('\n');
// o FBXLoader converte sRGB→linear cores que o Blender já exportou em linear: desfaz uma vez
function fixColors(f){const done=new Set();f.traverse(o=>{for(const m of[o.material].flat())if(m&&!done.has(m)){done.add(m);m.color.convertLinearToSRGB()}});return f}
const load=k=>cache[k]??=loader.loadAsync(`models/${SPECIES[k]}.fbx`).then(f=>{fixColors(f);
// cor e marca por espécie: tint vivo + brilho próprio + facetas, destaca do chão (sem trocar o modelo CC0)
const st=SPECIES_STYLE[k],done=new Set();
f.traverse(o=>{for(const m of[o.material].flat())if(m&&!done.has(m)){done.add(m);
if(m.color)m.color.setRGB(m.color.r*st.tint[0],m.color.g*st.tint[1],m.color.b*st.tint[2]);
if(m.emissive)m.emissive.set(st.emissive);m.flatShading=true;m.needsUpdate=true}});return f})
.catch(e=>{delete cache[k];throw e});
// limites reais da geometria já deformada pelos ossos (precise=true)
export function measure(f){f.updateMatrixWorld(true);f.traverse(o=>o.isSkinnedMesh&&o.skeleton.update());return new T.Box3().setFromObject(f,true)}
// quanto cada clipe afunda no chão, em 13 instantes
function liftTable(f,clips,floor){const m=new T.AnimationMixer(f),out={};for(const n in clips){m.stopAllAction();const a=m.clipAction(clips[n]).setLoop(T.LoopOnce);a.clampWhenFinished=true;a.play();
out[n]=Array.from({length:13},(_,i)=>{a.paused=false;a.time=clips[n].duration*i/12;m.update(0);return Math.max(0,floor-measure(f).min.y)})}m.stopAllAction();m.uncacheRoot(f);return out}
export async function prepare(k,len){
const base=await load(k),f=clone(base),warn=[],bones=[];
const box=measure(f),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
if(!(size.y>0&&Number.isFinite(size.length())))throw Error('geometria vazia ou inválida');
f.traverse(o=>{if(o.isMesh)o.frustumCulled=false;if(o.isBone)bones.push(o)});
const head=bones.find(b=>b.name=='Head'),tail=bones.find(b=>b.name=='Tail5');let yaw=0;
if(head&&tail){const d=head.getWorldPosition(new T.Vector3()).sub(tail.getWorldPosition(new T.Vector3()));yaw=-Math.round(Math.atan2(d.x,d.z)/(Math.PI/2))*Math.PI/2}
else warn.push('sem osso Head/Tail5 (frente presumida em +Z)');
const names=base.animations.map(a=>a.name),find=n=>T.AnimationClip.findByName(base.animations,clipFor(names,n)),clips={};
for(const n of CLIPS){const clip=find(n)||find('Idle')||base.animations[0];if(!find(n))warn.push('clipe '+n+' ausente');if(clip)clips[n]=clip}
const lift=lifts[k]??=liftTable(f,clips,box.min.y);
const scale=len/Math.max(size.x,size.z),pivot=new T.Group();pivot.rotation.order='YXZ';pivot.rotation.y=yaw;pivot.scale.setScalar(scale);
f.position.set(-c.x,-box.min.y,-c.z);pivot.add(f);
return{f,pivot,yaw,scale,size,bones,clips,lift,warn,all:base.animations,mixer:new T.AnimationMixer(f)}}
// mistura por pesos próprios: interromper uma transição não causa salto
export function controller(d){const A={},w={},L={};
for(const n of[...CLIPS,'Attack2']){const key=n=='Attack2'?'Attack':n;let clip=d.clips[key];if(!clip)continue;if(n=='Attack2')clip=clip.clone();
const a=A[n]=d.mixer.clipAction(clip);if(n.startsWith('Attack')||n=='Death'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}a.play();a.enabled=false;w[n]=0;L[n]=d.lift[key]}
const c={cur:null,A,w,
play(n,{end,instant,restart}={}){const a=A[n];if(!a||(c.cur==n&&!instant&&!restart))return;const prev=A[c.cur],loco=x=>x=='Walk'||x=='Run';
if(w[n]<.01||instant||restart||n.startsWith('Attack')){a.reset().play();if(loco(n)&&loco(c.cur))a.time=prev.time/prev.getClip().duration*a.getClip().duration}
if(end)a.time=a.getClip().duration;c.cur=n;if(instant)for(const m in w)w[m]=+(m==n)},
busy:()=>c.cur?.startsWith('Attack')&&A[c.cur].time<A[c.cur].getClip().duration*.8,
update(dt){const step=dt/(c.cur=='Death'?.3:.25);let sum=0,up=0;for(const n in w){w[n]+=Math.max(-step,Math.min(step,(n==c.cur)-w[n]));sum+=w[n]}
for(const n in w){const a=A[n];a.enabled=w[n]>0;a.setEffectiveWeight(sum?w[n]/sum:0)}d.mixer.update(dt);
for(const n in w)if(w[n]){const x=A[n].time/A[n].getClip().duration*12,i=Math.min(11,x|0);up+=(L[n][i]+(L[n][i+1]-L[n][i])*(x-i))*w[n]/sum}
return up*d.scale}};return c}
export function makeDino(scene,k,len){const o=new T.Group(),u=o.userData={t:0,v:0,bow:0,lie:0,sh:0,len,first:true};scene.add(o);
// marcador visível enquanto o modelo não carrega
const mark=new T.Mesh(new T.BoxGeometry(len*.2,len*.3,len*.8).translate(0,len*.15,0),new T.MeshBasicMaterial({color:0xff40c0,wireframe:true}));o.add(mark);
const blob=new T.Mesh(new T.CircleGeometry(len*.34,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x0a1a0c,transparent:true,opacity:.2,depthWrite:false}));
blob.position.y=.05;blob.scale.set(.75,1,1.25);blob.renderOrder=1;o.add(blob);
const get=()=>prepare(k,len).then(d=>{o.remove(mark);o.add(d.pivot);d.f.traverse(m=>{if(m.isMesh)m.castShadow=true});u.d=d;u.c=controller(d);
d.warn.length?problems.set(k,SPECIES[k]+': '+d.warn.join(', ')):problems.delete(k)})
.catch(e=>{console.error(e);problems.set(k,`${SPECIES[k]} não carregou (${e.message}). Tentando de novo…`);setTimeout(get,5000)});
get();return o}
export function animate(o,e,dt,scale,H){const u=o.userData,dx=e.x-o.position.x,dz=e.z-o.position.z,jump=u.first||Math.hypot(dx,dz)>8,k=jump?1:Math.min(1,dt*12);u.first=false;
o.position.x+=dx*k;o.position.z+=dz*k;o.position.y=H(o.position.x,o.position.z);
// inclina o corpo conforme o declive (limitado, para os pés não saírem do chão)
const sx=Math.sin(e.r)*u.len*.25,sz=Math.cos(e.r)*u.len*.25,pitch=Math.atan2(H(o.position.x-sx,o.position.z-sz)-H(o.position.x+sx,o.position.z+sz),u.len*.5);o.rotation.order='YXZ';o.rotation.x+=(Math.max(-.4,Math.min(.4,pitch))-o.rotation.x)*(jump?1:Math.min(1,dt*6));
o.rotation.y+=Math.atan2(Math.sin(e.r-o.rotation.y),Math.cos(e.r-o.rotation.y))*k;o.scale.setScalar(scale);
u.v=jump?0:u.v+(Math.hypot(dx,dz)*k/Math.max(dt,.001)-u.v)*Math.min(1,dt*8);u.t+=dt;
u.moving=u.v>(u.moving?.3:.8);const{c,d}=u;if(!c)return;
const p=pose(e,u.moving),dead=p.clip=='Death',loco=p.clip!='Attack'?p.clip:u.moving?(e.run?'Run':'Walk'):'Idle';
if(!c.cur||jump||(c.cur=='Death'&&!dead))c.play(dead?'Death':'Idle',{end:dead,instant:true});
if(dead)c.play('Death');else if(p.clip=='Attack'&&p.key!==u.key){u.key=p.key;c.play(c.cur=='Attack'?'Attack2':'Attack',{restart:true})}else if(!c.busy())c.play(loco);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
c.A.Walk?.setEffectiveTimeScale(clamp(u.v/(u.len*.8),.7,1.8));c.A.Run?.setEffectiveTimeScale(clamp(u.v/(u.len*1.5),.8,1.4));
for(const n of['Attack','Attack2']){const a=c.A[n];if(a){const t=a.getClip().duration;a.setEffectiveTimeScale(t/clamp(t,.75,1.2))}}
const up=c.update(dt),s=Math.min(1,dt*8);
u.bow+=((p.fx=='bow'?.18:0)-u.bow)*s;u.lie+=((p.fx=='lie'?1:0)-u.lie)*s;u.sh+=((p.fx=='hurt'?.07:0)-u.sh)*s;
d.pivot.rotation.set(u.bow,d.yaw,Math.sin(u.t*40)*u.sh);d.pivot.position.y=up-u.lie*u.len*.08}
