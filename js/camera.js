// Câmera de terceira pessoa: lógica pura (testável em node, sem Three.js).
// O game.js fornece terreno/obstáculos; aqui só matemática de suavização,
// distância desejada, zoom e colisão do raio câmera→dinossauro.
import {solidTop} from './motion.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Amortecimento exponencial independente de fps: lambda maior = mais rápido.
export const damp=(cur,target,lambda,dt)=>cur+(target-cur)*(1-Math.exp(-lambda*Math.max(0,dt)));
export const angleDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const angleDamp=(cur,target,lambda,dt)=>cur+angleDiff(cur,target)*(1-Math.exp(-lambda*Math.max(0,dt)));
// Zoom multiplicativo; limites um pouco maiores para animais grandes.
export const zoomLimits=len=>[.42,len>8?2.2:2.6]; // etapa2: gigante nao afasta a 150m // 1.10.0: zoom mais aberto p/ voo/mapa
export const clampZoom=(z,len)=>{const[a,b]=zoomLimits(len);return clamp(z,a,b)};
// Distância desejada: proporcional ao comprimento atual (espécie × crescimento),
// mais perto em tela larga (enquadramento), limitada em caverna.
// Melhorias-2 item 1: base menor para o filhote ocupar mais tela (antes
// 1.8+L*1.05 deixava o pequeno longe/apagado); adulto quase igual, zoom do
// usuário continua multiplicando tudo e a colisão (freeDistance) não muda.
export function desiredDistance({len,growth=1,dist=1,zoom=1,aspect=1,cave=false}){
 const L=len*growth;let d=(1.05+L*1.02)*dist*zoom*(aspect>1?.82:1.05);
 return cave?Math.min(d,7):d;
}
export const minDistance=(len,growth=1)=>Math.min(6,1.4+len*growth*.45); // etapa2: camera nao entra no corpo gigante
// Altura do ponto de mira (olhos/dorso) e deslocamento lateral de ombro.
// tarefa 2: mira um pouco mais alta — câmera sobe junto e o dinossauro
// se recorta contra o chão (não contra a mata), contorno mais legível
export const eyeHeight=(len,growth=1)=>.36+len*growth*.32;
export const shoulder=(len,growth=1)=>clamp(len*growth*.14,.12,.9);
// Maior distância livre entre a mira e a câmera sem atravessar terreno nem
// obstáculos cilíndricos (troncos/pedras de world.nearby). Amostragem local
// barata: passos de ~0,35 m só ao longo do raio, sem raycast na cena.
// heightAt(x,z)->altura do solo; obstaclesAt(x,z)->[{x,z,r,y,s,kind}]
export function freeDistance({x,z,base,yaw,pitch,desired,minDist,heightAt,obstaclesAt,clearance=.55}){
 const fx=Math.sin(yaw),fz=Math.cos(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 for(let t=.5;t<=desired;t+=.35){
  const cx=x-fx*t*cp,cz=z-fz*t*cp,cy=base+t*sp;
  if(heightAt(cx,cz)+clearance>cy)return Math.max(minDist,t-.45);
  for(const o of obstaclesAt(cx,cz)){
   if(o.r<=.35)continue;
   const top=(o.y??0)+solidTop(o);
   if(cy<top&&Math.hypot(o.x-cx,o.z-cz)<o.r+.3)return Math.max(minDist,t-.45);
  }
 }
 return desired;
}
// Estado suavizado da câmera: alvo (yaw/pitch/zoom) perseguido com inércia,
// distância que encolhe rápido ao colidir e volta devagar ao liberar.
export function createRig({yaw=0,pitch=.42,zoom=1,fp=false}={}){
 return{yaw,pitch,zoom,targetYaw:yaw,targetPitch:pitch,targetZoom:zoom,dist:8,focus:null,
  fp:!!fp,fpPitch:0,targetFpPitch:0,
  // arrastar gira 360 graus ao redor (yaw livre); pitch de -0,55 (camera
  // baixa olhando p/ cima) a 1,25 (quase de cima). Na 1a pessoa o mesmo
  // arrasto olha em volta (fpPitch -1,1..1,1) sem confundir o joystick.
  turn(dx,dy,sens=1){this.targetYaw-=dx*.0062*sens;
   if(this.fp)this.targetFpPitch=clamp(this.targetFpPitch-dy*.0042*sens,-1.1,1.1);
   else this.targetPitch=clamp(this.targetPitch+dy*.0038*sens,-.55,1.25)},
  setZoom(z,len){this.targetZoom=clampZoom(z,len)},
  recenter(heading){this.targetYaw=heading;this.targetPitch=.42;this.targetFpPitch=0},
  update(dt,free){
   this.yaw=angleDamp(this.yaw,this.targetYaw,10,dt);
   this.pitch=damp(this.pitch,this.targetPitch,10,dt);
   this.fpPitch=damp(this.fpPitch,this.targetFpPitch,12,dt);
   this.zoom=damp(this.zoom,this.targetZoom,8,dt);
   this.dist=damp(this.dist,free,free<this.dist?14:3.2,dt);
   return this;
  }};}
// olho da 1a pessoa: a frente e acima da origem, por especie/crescimento
export const fpEye=(len,growth=1)=>({fwd:len*growth*.34,up:.5+len*growth*.34});
