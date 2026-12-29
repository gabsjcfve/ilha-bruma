// Comer, beber e deitar pelo esqueleto, em cima do clipe que estiver tocando.
// Antes o modelo inteiro inclinava/afundava: patas saíam do chão e a cabeça
// entrava nele. Agora os pés ficam onde o clipe os pôs, as pernas dobram (IK
// de 2 ossos) e pescoço/cabeça descem até perto do chão.
// Nos FBX Quaternius os pés são ossos soltos (filhos de root) e o tronco
// inteiro pende de Body, então baixar Body não arrasta os pés.
import * as T from 'three';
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
