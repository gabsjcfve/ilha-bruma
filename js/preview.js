// Preview 3D do menu: um modelo por vez, girando, só enquanto o menu está aberto.
// Fase 4 (interface). Reusa prepare()/controller() de models.js (mesmo FBX do jogo,
// com tint da espécie). Ao entrar no jogo, stop() encerra o laço e libera a cena.
import * as T from 'three';
import {prepare,controller} from './models.js';
import {SP} from './rules.js';
import {SKY} from './palette.js';
export function createPreview(canvas,onState){
let renderer,scene,cam,raf=0,running=false,token=0,cur=null,ctrl=null,group=null,t0=0;
const hex=h=>'#'+h.toString(16).padStart(6,'0');
function ensure(){
if(renderer)return true;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});}catch{return false}
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
scene=new T.Scene();
cam=new T.PerspectiveCamera(38,1,.1,100);
scene.add(new T.HemisphereLight(0xbfe6f2,0x3f6a34,1.5));
const sun=new T.DirectionalLight(0xffe3b3,2.6);sun.position.set(4,6,5);scene.add(sun);
const rim=new T.DirectionalLight(0x9fd0ff,1.1);rim.position.set(-5,3,-4);scene.add(rim);
// chão de clareira: disco verde + sombra de contato
const ground=new T.Mesh(new T.CircleGeometry(1.9,40).rotateX(-Math.PI/2),
 new T.MeshStandardMaterial({color:0x63b03c,roughness:1}));
ground.position.y=-.02;scene.add(ground);
const blob=new T.Mesh(new T.CircleGeometry(.95,32).rotateX(-Math.PI/2),
 new T.MeshBasicMaterial({color:0x0a1a0c,transparent:true,opacity:.28,depthWrite:false}));
blob.position.y=.005;scene.add(blob);
group=new T.Group();scene.add(group);
return true}
let sw=0,sh=0;function size(){const w=canvas.clientWidth||300,h=canvas.clientHeight||220;
if(w==sw&&h==sh)return;sw=w;sh=h;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
async function show(k){
if(!ensure()){onState?.('erro');return}
const my=++token;onState?.('carregando');
try{
const d=await prepare(k,SP[k].len);
if(my!==token)return; // trocou de espécie enquanto carregava
// libera o anterior (geometria é do cache de models.js: só solta a cena/mixer)
if(cur){group.remove(cur.pivot);cur.mixer.stopAllAction();cur.mixer.uncacheRoot(cur.f)}
cur=d;ctrl=controller(d);ctrl.play('Idle',{instant:true});
d.pivot.position.set(0,0,0);group.add(d.pivot);
// enquadra pelo tamanho real do modelo (filhote->adulto usa escala visual fixa aqui)
const r=Math.max(d.size.x,d.size.z)*d.scale,h=d.size.y*d.scale;
group.scale.setScalar(2.6/Math.max(r,h*1.5));
cam.position.set(0,h*group.scale.x*.62,5.4);cam.lookAt(0,h*group.scale.x*.48,0);
onState?.('ok');start();
}catch(e){if(my===token)onState?.('erro')}}
function frame(now){if(!running)return;raf=requestAnimationFrame(frame);
const dt=Math.min(.05,(now-t0)/1000||.016);t0=now;
if(cur&&ctrl){group.rotation.y+=dt*.55;const up=ctrl.update(dt);cur.pivot.position.y=up;
 // respiração leve, igual ao descanso do jogo
 cur.pivot.position.y+=Math.sin(now/600)*.012}
size();renderer.render(scene,cam)}
function start(){if(running||!renderer)return;running=true;t0=performance.now();raf=requestAnimationFrame(frame)}
function stop(){running=false;cancelAnimationFrame(raf);token++;
if(cur){group?.remove(cur.pivot);cur.mixer.stopAllAction();cur.mixer.uncacheRoot(cur.f);cur=null;ctrl=null}
renderer?.dispose();renderer=null;scene=null}
return{show,stop,get running(){return running},info:()=>({running,has:!!cur,rot:group?.rotation.y,gs:group?.scale.x,cam:cam?.position.toArray(),pos:cur?.pivot.position.toArray()})}}
