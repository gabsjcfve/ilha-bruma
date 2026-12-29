// Comer, beber e deitar pelo esqueleto, em cima do clipe que estiver tocando.
// Antes o modelo inteiro inclinava/afundava: patas saíam do chão e a cabeça
// entrava nele. Agora os pés ficam onde o clipe os pôs, as pernas dobram (IK
// de 2 ossos) e pescoço/cabeça descem até perto do chão.
// Nos FBX Quaternius os pés são ossos soltos (filhos de root) e o tronco
// inteiro pende de Body, então baixar Body não arrasta os pés.
import * as T from 'three';
import {flipperPhase} from './pose.js';
const BIPED=[true,true,false,true,false,false,true,true,false];
// quanto o quadril desce ao deitar (fração da altura do quadril): trás, frente
const LIE=[[.66,.66],[.66,.66],[.56,.56],[.66,.66],[.56,.50],[.58,.55],[.66,.66],[.5,.5],[.4,.4]];
// curvatura máxima de cada junta ao baixar a cabeça (rad)
const REACH={biped:{body:.42,crouch:.22,Torso:.22,Shoulders:.35,Neck:.55},quad:{body:.10,crouch:.14,Torso:.14,Shoulders:.30,Neck:.55}};
// altura final do focinho (fração da altura do tronco); cabeça grande pede mais
const SNOUT=[.07,.07,.11,.12,.07,.06,.1,.08,.07];
const amount={}; // por espécie: quanto da curvatura leva o focinho ao chão
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
const q1=Q(),q2=Q(),q3=Q(),a=V(),b=V(),c=V(),t=V(),pole=V(),dir=V(),n=V(),v1=V(),v2=V();
export function createPosture(d,k){
const bone={};for(const x of d.bones)bone[x.name]??=x;
const biped=BIPED[k],legs=[];
for(const[side,front]of[['L',false],['R',false],['L',true],['R',true]]){if(front&&biped)continue;
const p=(front?'Front':'Back'),up=bone[p+'UpLeg'+side],low=bone[p+'LowLeg'+side],end=bone[p+'LowLeg'+side+'_end'];
if(up&&low&&end)legs.push({up,low,end,front,target:V()})}
const names=['Body','Torso','Shoulders','Neck','Head','Tail1','Tail2','Tail3',...legs.flatMap(l=>[l.up.name,l.low.name])];
const tail=['Tail3','Tail4','Tail5','Tail5_end'].map(x=>bone[x]).filter(Boolean);
const used=names.map(x=>bone[x]).filter(Boolean),saved=used.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
let dirty=false;
const ok=!!(bone.Body&&bone.Neck&&bone.Head&&bone.Head_end&&legs.length);
const root=d.pivot.parent,up=V(),fwd=V(),side=V(),origin=V();
const world=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
const height=o=>world(o,v1).sub(origin).dot(up);
// gira um osso em torno de um eixo do mundo
function turn(o,axis,angle){if(!o||!angle)return;o.parent.getWorldQuaternion(q1);q2.setFromAxisAngle(axis,angle);
q3.copy(q1).invert().multiply(q2).multiply(q1);o.quaternion.premultiply(q3);o.updateMatrixWorld(true)}
function place(o,p){o.position.copy(o.parent.worldToLocal(v2.copy(p)));o.updateMatrixWorld(true)}
// desce o tronco e gira em torno do quadril
function body(drop,pitch,hip){const o=bone.Body;world(o,a);b.copy(a).sub(hip).applyAxisAngle(side,pitch).add(hip).addScaledVector(up,-drop);
turn(o,side,pitch);place(o,b)}
// gira o osso para o filho apontar para "to"
function aim(o,child,to){world(o,a);world(child,b).sub(a).normalize();c.copy(to).sub(a).normalize();
q2.setFromUnitVectors(b,c);o.parent.getWorldQuaternion(q1);q3.copy(q1).invert().multiply(q2).multiply(q1);o.quaternion.premultiply(q3);o.updateMatrixWorld(true)}
function solve(leg,bend){world(leg.up,a);world(leg.low,b);world(leg.end,c);
const l1=a.distanceTo(b),l2=b.distanceTo(c);t.copy(leg.target);
dir.copy(t).sub(a);const dist=Math.max(Math.abs(l1-l2)+1e-4,Math.min(l1+l2-1e-4,dir.length()));dir.normalize();
pole.copy(fwd).multiplyScalar(bend);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
const cos=Math.max(-1,Math.min(1,(l1*l1+dist*dist-l2*l2)/(2*l1*dist))),sin=Math.sqrt(1-cos*cos);
n.copy(a).addScaledVector(dir,l1*cos).addScaledVector(pole,l1*sin);
aim(leg.up,leg.low,n);aim(leg.low,leg.end,t)}
function frame(){root.updateMatrixWorld(true);root.getWorldQuaternion(q1);up.set(0,1,0).applyQuaternion(q1);fwd.set(0,0,1).applyQuaternion(q1);side.set(1,0,0).applyQuaternion(q1);origin.setFromMatrixPosition(root.matrixWorld)}
function hipPoint(){const l=legs.filter(x=>!x.front);return world(l[0].up,V()).add(world(l[1].up,V())).multiplyScalar(.5)}
function store(){for(const s of saved){s.p.copy(s.o.position);s.q.copy(s.o.quaternion)}dirty=true}
function restore(){if(!dirty)return;for(const s of saved){s.o.position.copy(s.p);s.o.quaternion.copy(s.q)}dirty=false}
// cauda deitada apoia no chão sem entrar nele: levanta só o que afundaria
function restTail(){const min=Math.abs(height(bone.Body))*.16,base=bone.Tail1;if(!base)return;
for(let i=0;i<5;i++){let low=null,y=1e9;for(const o of tail){const h=height(o);if(h<y){y=h;low=o}}
if(y>=min||!low)return;const len=Math.max(.1,world(base,a).distanceTo(world(low,b)));turn(base,side,Math.min(.35,Math.atan2(min-y,len)))}}
// baixa a cabeça: s de 0 (em pé) a 1 (curvatura máxima)
function lower(s,weight){const r=biped?REACH.biped:REACH.quad,hip=hipPoint(),hipY=hip.clone().sub(origin).dot(up);
body(hipY*r.crouch*s,r.body*s,hip);
for(const j of['Torso','Shoulders','Neck'])turn(bone[j],side,r[j]*s);
// focinho apontando para baixo (~35°), sem enterrar
world(bone.Head,a);world(bone.Head_end,b).sub(a).normalize();
const pitch=Math.asin(Math.max(-1,Math.min(1,b.dot(up))));
turn(bone.Head,side,(pitch+.6)*weight)}
function reachAmount(){if(amount[k]!==undefined)return amount[k];
const tip=bone.Head_end,L=Math.abs(height(bone.Body))||1;let lo=0,hi=1;
for(let i=0;i<9;i++){const s=(lo+hi)/2;store();lower(s,Math.min(1,s*1.5));const y=height(tip);restore();root.updateMatrixWorld(true);
if(y>L*SNOUT[k])lo=s;else hi=s}
return amount[k]=hi}
function apply({feed=0,drink=0,lie=0,time=0,meat=false}){if(!ok||Math.max(feed,drink,lie)<.002)return;
frame();const max=reachAmount();store();
for(const l of legs)world(l.end,l.target);
const w=Math.min(1,feed+drink);
if(lie>.002){const[back,fr]=LIE[k],hip=hipPoint(),hipY=hip.clone().sub(origin).dot(up);
let pitch=0,drop=hipY*back*lie;
if(!biped){const l=legs.filter(x=>x.front),sh=world(l[0].up,V()).add(world(l[1].up,V())).multiplyScalar(.5),len=Math.max(.1,sh.clone().sub(hip).dot(fwd)),shY=sh.sub(origin).dot(up);
pitch=Math.atan2(shY*fr*lie-drop,len)}
body(drop,pitch,hip);
// pescoço relaxa e a cauda assenta
turn(bone.Neck,side,(biped?.10:.16)*lie);turn(bone.Head,side,-.12*lie);
restTail()}
if(w>.002){
// comer: mordidas (carnívoro puxa de lado; herbívoro mastiga). beber:
// cabeça parada lambendo, e levanta de tempos em tempos para engolir
const swallow=drink>feed?Math.pow(Math.max(0,Math.sin(time*2.1)),6)*.42:0;
const bite=feed>=drink?(meat?Math.max(0,Math.sin(time*5.5))*.14:Math.max(0,Math.sin(time*8))*.05):0;
lower(max*w*(1-swallow-bite),w*(1-swallow*1.3));
if(feed>=drink){if(meat)turn(bone.Neck,up,Math.sin(time*5.5)*.16*w);turn(bone.Head,side,Math.sin(time*(meat?11:9))*(meat?.07:.09)*w)}
else turn(bone.Head,side,Math.sin(time*7)*.035*w)}
for(const l of legs)solve(l,l.front?-1:biped?-1:1)}
return{apply,restore,ok,get amount(){return amount[k]}}}

// ------------------------------------------------------------------ 2.0
// Camada procedural de animação por espécie, sobre o clipe que estiver
// tocando (FBX intactos). applyPre roda antes do IK de marcha (tronco/
// pescoço/asas: o IK compensa os pés), applyPost depois (pernas/
// nadadeiras/braços: o pé é reassentado no tornozelo, separação zero).
// REGRA do Gabriel (1.8.4): nenhum osso Tail* é girado por código — a
// cauda só tem o movimento do clipe. A ondulação do plesiossauro é do
// corpo inteiro (Hips/Torso/Shoulders, poucos graus), não rabo balançando.
const WING=['WingUpper','WingFore','WingHand','WingFinger1','WingFinger2','WingFinger3'];
export function createAnimLayer(d,k){
const bone={};for(const x of d.bones){bone[x.name]??=x;bone[x.name.replace('.','')]??=x}
const B=n=>bone[n]||bone[n.replace('.','')]||null;
const root=d.pivot.parent;
const q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),ax=new T.Vector3(),v=new T.Vector3();
// gira um osso em torno de eixo do corpo (x=lateral/pitch, y=cima/yaw,
// z=frente/roll; frente do modelo = +Z), como turnWorld de models.js
function turn(o,x,y,z,angle){if(!o||!angle)return;
o.parent.getWorldQuaternion(q1);root.getWorldQuaternion(q3);
ax.set(x,y,z).applyQuaternion(q3).normalize();q2.setFromAxisAngle(ax,angle);
q3.copy(q1).invert().multiply(q2).multiply(q1);o.quaternion.premultiply(q3);
o.updateMatrixWorld(true)}
const pitch=(o,a)=>turn(o,1,0,0,a),yaw=(o,a)=>turn(o,0,1,0,a),roll=(o,a)=>turn(o,0,0,1,a);
// pé reassenta exatamente no tornozelo alcançado: separação pé-tornozelo 0
function reseat(p,side){const foot=B(p+'Foot'+side),end=B(p+'LowLeg'+side+'_end');
if(!foot||!end)return;end.getWorldPosition(v);
foot.position.copy(foot.parent.worldToLocal(v));foot.updateMatrixWorld(true)}
// poses de referência do pterodáctilo amostradas dos próprios clipes:
// asa recolhida (Idle pousado) e asa aberta planando (glide do Walk).
// Misturar (slerp) para elas é o que garante asa dobrada no chão e asa
// parada aberta na planagem, com blend contínuo nas transições.
let foldRef=null,glideRef=null,limbRef=null;
if(d.clips.Idle&&(k==7||k==8||k==6)){
const m=new T.AnimationMixer(d.f),grab=(clip,t,names)=>{m.stopAllAction();
const a=m.clipAction(clip);a.play();m.setTime(t);d.pivot.updateMatrixWorld(true);
const out={};for(const n of names){const b=B(n);if(b)out[n]=b.quaternion.clone()}return out};
if(k==7&&d.clips.Walk){const wings=WING.flatMap(w=>[w+'L',w+'R']);
foldRef=grab(d.clips.Idle,0,wings);glideRef=grab(d.clips.Walk,d.clips.Walk.duration*.72,wings)}
// nadadeiras/pernas: referência neutra p/ amortecer o clipe (que nada/
// anda por conta própria) e a remada procedural mandar no gesto
if(k==8||k==6)limbRef=grab(d.clips.Idle,0,['Front','Back'].flatMap(pre=>
['L','R'].flatMap(side=>[pre+'UpLeg'+side,pre+'LowLeg'+side])));
m.stopAllAction();m.uncacheRoot(d.f)}
const dampLimb=(pre,side,amt)=>{if(!limbRef||amt<=0)return;
for(const part of['UpLeg','LowLeg']){const n=pre+part+side,b=B(n);
if(b&&limbRef[n]){b.quaternion.slerp(limbRef[n],Math.min(1,amt));b.updateMatrixWorld(true)}}}
const usedNames=['Body','Hips','Torso','Shoulders','Neck','Head','Sail',
...WING.flatMap(w=>[w+'L',w+'R']),
...['Front','Back'].flatMap(p=>['L','R'].flatMap(s=>[p+'UpLeg'+s,p+'LowLeg'+s,p+'Foot'+s]))];
const used=[...new Set(usedNames.map(B).filter(Boolean))];
const saved=used.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
let dirty=false;
function store(){if(dirty)return;for(const s of saved){s.p.copy(s.o.position);s.q.copy(s.o.quaternion)}dirty=true}
function restore(){if(!dirty)return;for(const s of saved){s.o.position.copy(s.p);s.o.quaternion.copy(s.q)}dirty=false}
function applyPre(p){store();const ph=p.phase||0,amp=p.amp||0;
if(k==7){ // asas: slerp p/ planando e/ou recolhida (fold manda)
for(const w of WING)for(const s of['L','R']){const b=B(w+s);if(!b)continue;
if(glideRef?.[w+s]&&p.glide>0)b.quaternion.slerp(glideRef[w+s],Math.min(1,p.glide));
if(foldRef?.[w+s]&&p.fold>0)b.quaternion.slerp(foldRef[w+s],Math.min(1,p.fold));
b.updateMatrixWorld(true)}
if(p.dead)return;
// tronco: agacha na preparação, levanta o focinho no flare, inclina na
// corrida terrestre; cabeça contrapesa e varre no repouso
pitch(B('Body'),(p.prep||0)*.3-(p.flare||0)*.24+(p.run?.1:0)*amp);
pitch(B('Neck'),-(p.prep||0)*.16+(p.flare||0)*.12+Math.sin(ph*2)*.045*amp);
pitch(B('Head'),Math.sin(ph*2-.7)*.04*amp-(p.flare||0)*.08);
yaw(B('Head'),Math.sin(p.swayPhase||0)*.16*(p.idle||0));
yaw(B('Neck'),Math.sin((p.swayPhase||0)-.6)*.09*(p.idle||0));return}
if(k==8){if(p.dead)return;const st=p.strike||0;
// ondulação sutil do corpo inteiro viajando p/ trás (sem tocar na cauda)
yaw(B('Shoulders'),Math.sin(ph-.7)*.028*amp);yaw(B('Torso'),Math.sin(ph-1.4)*.032*amp);
yaw(B('Hips'),Math.sin(ph-2.2)*.036*amp);roll(B('Body'),Math.sin(ph)*.03*amp);
pitch(B('Body'),(p.bodyPitch||0)+Math.sin(ph+.8)*.02*amp+st*.08);
// pescoço acompanha virada/mergulho e dispara no ataque; cabeça estabiliza
yaw(B('Neck'),(p.neckYaw||0)+Math.sin(ph-1.2)*.05*amp);
pitch(B('Neck'),(p.neckPitch||0)+Math.sin(ph)*.045*amp+st*.38);
yaw(B('Head'),-(p.neckYaw||0)*.55+Math.sin(p.swayPhase||0)*.1*(p.idle||0));
pitch(B('Head'),-(p.neckPitch||0)*.6-st*.25+Math.sin(ph-.9)*.04*amp);return}
if(k==6){if(p.dead)return;const sw=p.swim||0,st=p.strike||0;
// peso: balanço corporal contido na terra, rolo de natação na água;
// cabeça contrapeso; vela atrasa (osso Sail, não é cauda)
roll(B('Body'),Math.sin(ph)*(.022*(1-sw)+.042*sw)*Math.max(amp,.35));
pitch(B('Body'),-sw*.055+st*.1+(p.run?.05:0)*amp*(1-sw));
pitch(B('Neck'),(p.neckPitch||0)+Math.sin(ph*2-1.1)*.035*amp+st*.32);
pitch(B('Head'),Math.sin(ph*2-1.8)*.03*amp-st*.15);
yaw(B('Head'),Math.sin(p.swayPhase||0)*.12*(p.idle||0));
roll(B('Sail'),Math.sin(ph-1)*.035*Math.max(amp,.3));
pitch(B('Sail'),Math.sin(ph-1.3)*.02*Math.max(amp,.3));return}
// demais espécies: só vida de repouso contida (respiração/varredura)
if(p.dead||!(p.idle>0))return;
pitch(B('Torso'),Math.sin(p.swayPhase||0)*.012*p.idle);
yaw(B('Neck'),Math.sin((p.swayPhase||0)-.5)*.05*p.idle);
yaw(B('Head'),Math.sin(p.swayPhase||0)*.09*p.idle);
pitch(B('Head'),Math.sin((p.swayPhase||0)*1.7)*.02*p.idle)}
function applyPost(p){store();if(p.dead)return;const ph=p.phase||0,amp=p.amp||0;
if(k==7){ // pernas terrestres alternando; preparação/flare/voo recolhe
const legAmp=p.legAmp||0,prep=p.prep||0,flare=p.flare||0,air=p.airBlend||0;
if(legAmp<.01&&prep<.01&&flare<.01&&air<.01)return;
for(const[side,s]of[['L',1],['R',-1]]){const a=ph+(side=='L'?0:Math.PI);
const sideAmp=legAmp*Math.max(.55,Math.min(1.45,1-s*(p.turn||0)*.14));
const hip=-(p.swing||.48)*Math.sin(a)*sideAmp-.38*prep-.5*flare+.3*air*(1-flare);
const knee=(p.knee||.6)*Math.pow(.5+.5*Math.cos(a),1.5)*sideAmp+.55*prep+.12*flare+.42*air*(1-flare);
pitch(B('BackUpLeg'+side),hip);pitch(B('BackLowLeg'+side),knee);
pitch(B('BackFoot'+side),-(hip+knee)*.65);reseat('Back',side)}return}
if(k==8){ // remada: pares juntos, traseiras defasadas, torção (feather)
const st=Math.max(0,p.strike||0);
for(const[pair,pre]of[['front','Front'],['back','Back']]){
const f=flipperPhase(pair,ph);
for(const[side,s]of[['L',1],['R',-1]]){dampLimb(pre,side,p.clipDamp||0);
const a=amp*Math.max(.5,Math.min(1.5,1-s*(p.turn||0)*.2));
roll(B(pre+'UpLeg'+side),s*a*Math.sin(f));
yaw(B(pre+'UpLeg'+side),s*(a*.55*Math.sin(f-1.1)+st*.32));
pitch(B(pre+'UpLeg'+side),s*a*.45*Math.cos(f));
const f2=f-.55; // ponta atrasa: remada elástica, não pá rígida
roll(B(pre+'LowLeg'+side),s*a*.55*Math.sin(f2));
yaw(B(pre+'LowLeg'+side),s*a*.3*Math.sin(f2-1.1));
reseat(pre,side)}}return}
if(k==6){const sw=p.swim||0;if(sw<.01)return; // natação: remada/pernas
for(const[side,s]of[['L',1],['R',-1]]){const a=ph+(side=='L'?0:Math.PI);
dampLimb('Back',side,p.clipDamp||0);dampLimb('Front',side,p.clipDamp||0);
pitch(B('BackUpLeg'+side),-amp*sw*Math.sin(a));
pitch(B('BackLowLeg'+side),.65*amp*sw*Math.pow(.5+.5*Math.cos(a),1.5));
pitch(B('BackFoot'+side),-.3*amp*sw*Math.sin(a-.8));reseat('Back',side);
const b=a+.9; // braços remam defasados das pernas
pitch(B('FrontUpLeg'+side),-amp*sw*Math.sin(b)-.12*sw);
pitch(B('FrontLowLeg'+side),.55*amp*sw*Math.pow(.5+.5*Math.cos(b+.4),1.5));
reseat('Front',side)}}}
return{applyPre,applyPost,restore,ok:used.length>0,
hasFoldRef:!!foldRef,hasGlideRef:!!glideRef}}
