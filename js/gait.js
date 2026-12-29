// Correções de marcha sobre os clipes originais (os FBX não são alterados):
// 1) patas dianteiras dos quadrúpedes têm passada menor que as traseiras e
//    deslizam: amplia o vai-e-vem e acompanha a perna com IK de 2 ossos;
// 2) mede a fase da pata traseira de Walk e Run, para misturar sem cruzar pernas;
// 3) o osso do pe e filho da raiz e anda sozinho nos clipes: o tornozelo
//    (LowLeg_end) nao acompanha e a malha estica entre canela e pe (medido:
//    separacao de ate 4,4 m no adulto). O IK mira no pe e o pe assenta no
//    tornozelo alcancado, entao nao ha esticamento em nenhuma especie.
import * as T from 'three';
const QUAD=[false,false,true,false,true,true,false,false,true],MAX_GAIN=1.9,N=32;
export function createGait(d,k){
const bone={};for(const x of d.bones)bone[x.name]??=x;
const piv=d.pivot,fwd=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),-d.yaw);
const local=o=>piv.worldToLocal(o.getWorldPosition(new T.Vector3())).dot(fwd);
const legs=(QUAD[k]?['Front','Back']:['Back']).flatMap(p=>['L','R'].map(s=>({front:p=='Front',y:0,plant:0,prev:null,contact:1e9,foot:bone[p+'Foot'+s],up:bone[p+'UpLeg'+s],low:bone[p+'LowLeg'+s],end:bone[p+'LowLeg'+s+'_end']}))).filter(l=>l.foot&&l.up&&l.low&&l.end);
const info={},m=new T.AnimationMixer(d.f),back=bone.BackFootL;
for(const n of['Walk','Run']){const clip=d.clips[n];if(!clip||!back)continue;
m.stopAllAction();m.clipAction(clip).play();
const bz=[],fz=legs.map(()=>[]);
for(let i=0;i<N;i++){m.setTime(clip.duration*i/N);piv.updateMatrixWorld(true);bz.push(local(back));legs.forEach((l,j)=>{fz[j].push(local(l.foot));l.contact=Math.min(l.contact,l.foot.getWorldPosition(new T.Vector3()).y)})}
const range=a=>Math.max(...a)-Math.min(...a);let s=0,c=0;
bz.forEach((z,i)=>{s+=z*Math.sin(i/N*2*Math.PI);c+=z*Math.cos(i/N*2*Math.PI)});
// quadrúpede: as traseiras encurtam e as dianteiras alongam até a mesma passada
const fr=fz.filter((_,j)=>legs[j].front).map(range),ratio=fr.length?Math.max(1e-6,fr.reduce((x,y)=>x+y,0)/fr.length/range(bz)):1,
stride=fr.length?Math.min(1,ratio*MAX_GAIN):1;
// ganho por pata (nao um so p/ as duas): esquerda e direita dos FBX tem
// amplitudes bem diferentes e o ganho unico mantinha a assimetria
const target=range(bz)*stride;
info[n]={stride,phase:Math.atan2(s,c)/(2*Math.PI),mean:fz.map(a=>a.reduce((x,y)=>x+y,0)/N),
gain:legs.map((l,j)=>!fr.length?1:l.front?Math.max(1,Math.min(MAX_GAIN,target/Math.max(1e-6,range(fz[j]))))
:Math.max(.55,Math.min(1.15,target/Math.max(1e-6,range(fz[j])))))}}
m.stopAllAction();m.uncacheRoot(d.f);
const saved=legs.flatMap(l=>[l.up,l.low,l.foot]).map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
let dirty=false;
const V=()=>new T.Vector3(),a=V(),b=V(),c=V(),t=V(),dir=V(),pole=V(),knee=V(),u=V(),v=V(),wf=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();
function aim(o,child,to){o.getWorldPosition(u);child.getWorldPosition(v).sub(u).normalize();
q2.setFromUnitVectors(v,u.subVectors(to,u).normalize());o.parent.getWorldQuaternion(q1);
q3.copy(q1).invert().multiply(q2).multiply(q1);o.quaternion.premultiply(q3);o.updateMatrixWorld(true)}
return{info,
restore(){if(!dirty)return;for(const s of saved){s.o.position.copy(s.p);s.o.quaternion.copy(s.q)}dirty=false},
apply(w,ground,dt=0,len=0){const W=info.Walk?w.Walk||0:0,R=info.Run?w.Run||0:0,sum=W+R;if(!legs.length)return;
piv.updateWorldMatrix(true,true);for(const s of saved){s.p.copy(s.o.position);s.q.copy(s.o.quaternion)}dirty=true;
const scale=piv.getWorldScale(u).x;wf.copy(fwd).transformDirection(piv.matrixWorld);
const body=piv.parent;
legs.forEach((l,j)=>{const mix=key=>((info.Walk?info.Walk[key][j]*W:0)+(info.Run?info.Run[key][j]*R:0))/sum;
// relevo: diferença entre o chão sob a pata e o plano do corpo
let lift=0;if(ground&&body){l.foot.getWorldPosition(v);const q=body.worldToLocal(u.copy(v));q.y=0;body.localToWorld(q);
const max=len*.1,want=Math.max(-max,Math.min(max,ground(v.x,v.z)-q.y));l.y+=(want-l.y)*Math.min(1,dt*12);lift=l.y}else{l.y+=(0-l.y)*(dt>0?Math.min(1,dt*10):1);lift=l.y} // 2.0: sair do chão (decolar/entrar na água) decai suave, sem salto do pé
const cur=local(l.foot),stance=l.prev===null||cur-l.prev<=.001;l.prev=cur;
const delta=sum<.01?0:(cur-mix('mean'))*(mix('gain')-1)*Math.min(1,sum)*scale;
// apoio: pata em fase de apoio perto do chao mas flutuando (clipes assimetricos,
// ex. pe direito do Run dos bipedes nunca toca) desce ate encostar, suave
let plant=0;if(ground&&sum>=.01&&stance&&!QUAD[k]&&l.contact<1e8){ // quadrupede ja apoia; plantar nele so arrasta o dedol.foot.getWorldPosition(v);
const gy=ground?ground(v.x,v.z):0,excess=v.y-gy-l.contact;
if(excess>0&&excess<len*.09)plant=-Math.min(excess*.6,len*.04)}
l.plant+=(plant-l.plant)*(dt>0?Math.min(1,dt*18):1);lift+=l.plant;
l.up.getWorldPosition(a);l.low.getWorldPosition(b);l.end.getWorldPosition(c);
const l1=a.distanceTo(b),l2=b.distanceTo(c);knee.copy(c);
// alvo e o PE (osso solto da raiz), nao o tornozelo atual: mirar no
// tornozelo mantinha a separacao pe-tornozelo do clipe e o pe esticava
l.foot.getWorldPosition(t);t.addScaledVector(wf,delta);t.y+=lift;
dir.subVectors(t,a);
const dist=Math.max(Math.abs(l1-l2)+1e-4,Math.min((l1+l2)*.999,dir.length()));dir.normalize();
t.copy(a).addScaledVector(dir,dist);
// polo anatomico estavel: cotovelo p/ tras, joelho p/ frente. O polo tirado
// do joelho atual vira quando a perna estica (o vetor some) e o joelho
// dobrava p/ o lado errado com tremor — medido na auditoria 1.8.1
pole.copy(wf).multiplyScalar(l.front?-1:1);
const cur2=new T.Vector3().subVectors(b,a);cur2.addScaledVector(dir,-cur2.dot(dir));
// bipede: preserva a direcao do joelho do clipe (o polo anatomico virava
// a perna digitigrada); perna reta sem polo = nao forca IK
if(!QUAD[k]){if(cur2.lengthSq()>1e-6)pole.copy(cur2)}
else if(cur2.lengthSq()>1e-6&&cur2.normalize().dot(pole)>0)pole.addScaledVector(cur2,.35);
pole.addScaledVector(dir,-pole.dot(dir));
if(pole.lengthSq()<1e-6)pole.copy(cur2);pole.normalize();
const cos=Math.max(-1,Math.min(1,(l1*l1+dist*dist-l2*l2)/(2*l1*dist)));
knee.copy(a).addScaledVector(dir,l1*cos).addScaledVector(pole,l1*Math.sqrt(1-cos*cos));
aim(l.up,l.low,knee);aim(l.low,l.end,t);
// o pe assenta exatamente no tornozelo alcancado (separacao zero: a malha
// entre canela e pe nao estica; alvo fora do alcance encurta a passada,
// nao alonga o pe)
l.end.getWorldPosition(u);
l.foot.position.copy(l.foot.parent.worldToLocal(u));l.foot.updateMatrixWorld(true)})}}}
