// Câmera de terceira pessoa: lógica pura (testável em node, sem Three.js).
// O game.js fornece terreno/obstáculos; aqui só matemática de suavização,
// distância desejada, zoom e colisão do raio câmera→dinossauro.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Amortecimento exponencial independente de fps: lambda maior = mais rápido.
export const damp=(cur,target,lambda,dt)=>cur+(target-cur)*(1-Math.exp(-lambda*Math.max(0,dt)));
export const angleDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const angleDamp=(cur,target,lambda,dt)=>cur+angleDiff(cur,target)*(1-Math.exp(-lambda*Math.max(0,dt)));
// Zoom multiplicativo; limites um pouco maiores para animais grandes.
export const zoomLimits=len=>[.55,len>8?2.1:1.8];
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
export const minDistance=(len,growth=1)=>Math.min(2.6,1.4+len*growth*.45);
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
   const top=o.y+(o.kind?.startsWith('rock')?o.s*1.6:o.kind=='fallen'?o.s*1.5:14);
   if(cy<top&&Math.hypot(o.x-cx,o.z-cz)<o.r+.3)return Math.max(minDist,t-.45);
  }
 }
 return desired;
}
// Estado suavizado da câmera: alvo (yaw/pitch/zoom) perseguido com inércia,
// distância que encolhe rápido ao colidir e volta devagar ao liberar.
export function createRig({yaw=0,pitch=.42,zoom=1}={}){ // tarefa 2: pitch inicial mais alto
 return{yaw,pitch,zoom,targetYaw:yaw,targetPitch:pitch,targetZoom:zoom,dist:8,focus:null,
  turn(dx,dy,sens=1){this.targetYaw-=dx*.0062*sens;this.targetPitch=clamp(this.targetPitch+dy*.0038*sens,-.04,1.12)},
  setZoom(z,len){this.targetZoom=clampZoom(z,len)},
  update(dt,free){
   this.yaw=angleDamp(this.yaw,this.targetYaw,10,dt);
   this.pitch=damp(this.pitch,this.targetPitch,10,dt);
   this.zoom=damp(this.zoom,this.targetZoom,8,dt);
   this.dist=damp(this.dist,free,free<this.dist?14:3.2,dt);
   return this;
  }};
}
