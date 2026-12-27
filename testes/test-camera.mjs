// Teste da lógica pura da câmera (js/camera.js): amortecimento, zoom,
// distância por espécie/crescimento e colisão com terreno/obstáculos.
import assert from 'node:assert';
import {damp,angleDamp,angleDiff,clampZoom,desiredDistance,freeDistance,minDistance,createRig} from '../js/camera.js';
let n=0;const ok=(c,m)=>{assert(c,m);console.log('ok',++n,m)};
// amortecimento: converge sem passar do alvo, independente de fps
ok(Math.abs(damp(0,10,10,5)-10)<.01,'damp converge');
ok(damp(0,10,10,1/60)>0&&damp(0,10,10,1/60)<10,'damp não salta num frame');
const a=Array.from({length:60},()=>1/60).reduce(v=>damp(v,10,6,1/60),0);
const b=Array.from({length:30},()=>1/30).reduce(v=>damp(v,10,6,1/30),0);
ok(Math.abs(a-b)<.05,'damp igual a 30 e 60 fps');
// ângulo: caminho curto ao cruzar ±π
ok(Math.abs(angleDiff(3.1,-3.1))<.1,'angleDiff cruza a volta pelo caminho curto');
ok(Math.abs(angleDamp(3.1,-3.1,10,5)+3.1)<.05||Math.abs(angleDamp(3.1,-3.1,10,5)-3.18)<.1,'angleDamp converge');
// zoom com limites por tamanho
ok(clampZoom(99,3)==1.8&&clampZoom(99,12)==2.1&&clampZoom(.01,3)==.55,'limites de zoom');
// distância: maior p/ espécie grande, cresce com crescimento, caverna limita
ok(desiredDistance({len:12})>desiredDistance({len:3}),'dino grande = câmera mais longe');
ok(desiredDistance({len:6,growth:1})>desiredDistance({len:6,growth:.45}),'crescer afasta a câmera');
ok(desiredDistance({len:12,cave:true})<=7,'caverna limita a distância');
ok(desiredDistance({len:6,aspect:.5})>desiredDistance({len:6,aspect:1.8}),'tela em pé afasta um pouco');
// colisão: terreno plano libera tudo; encosta atrás encurta; tronco encurta
const flat={heightAt:()=>0,obstaclesAt:()=>[]};
ok(freeDistance({x:0,z:0,base:2,yaw:0,pitch:.35,desired:10,minDist:2,...flat})==10,'sem obstáculo = distância cheia');
const hill=freeDistance({x:0,z:0,base:2,yaw:0,pitch:.1,desired:10,minDist:2,
 heightAt:(x,z)=>z<-4?8:0,obstaclesAt:()=>[]});
ok(hill<6&&hill>=2,'encosta atrás encurta a câmera');
const trunk=freeDistance({x:0,z:0,base:2,yaw:0,pitch:.35,desired:10,minDist:2,
 heightAt:()=>0,obstaclesAt:()=>[{x:0,z:-5,r:.6,y:0,s:1,kind:'tree'}]});
ok(trunk<5.5&&trunk>=2,'tronco no caminho encurta a câmera');
const rock=freeDistance({x:0,z:0,base:2,yaw:0,pitch:.6,desired:10,minDist:2,
 heightAt:()=>0,obstaclesAt:()=>[{x:0,z:-3,r:1,y:0,s:3,kind:'rock1'}]});
ok(rock<10,'pedra alta encurta mesmo com pitch alto');
const low=freeDistance({x:0,z:0,base:6,yaw:0,pitch:.8,desired:8,minDist:2,
 heightAt:()=>0,obstaclesAt:()=>[{x:0,z:-3,r:.6,y:0,s:1,kind:'fallen'}]});
ok(low==8,'câmera acima de tronco caído não encurta à toa');
// rig: encolhe rápido, volta devagar; pitch limitado
const rig=createRig({});rig.dist=10;rig.update(1/60,3);
const shrunk=10-rig.dist;rig.dist=3;rig.update(1/60,10);const grew=rig.dist-3;
ok(shrunk>grew*2,'colisão encolhe rápido e libera devagar');
rig.turn(0,99999);ok(rig.targetPitch<=1.12,'pitch tem teto');
rig.turn(0,-99999);ok(rig.targetPitch>=-.04,'pitch tem piso');
ok(minDistance(12,1)<=2.6&&minDistance(2,.45)>=1.4,'distância mínima sã');
console.log('câmera ok —',n,'verificações');
