// Etapa 3 (Documento Mestre): graficos personalizados, deteccao automatica
// e faixas de distancia — tudo puro, sem DOM, testavel no Node.
// Qualidade muda SO o desenho: nada aqui toca estado, colisao ou rede.
export const QUALITY={
low:{n:'Baixo',pr:1,view:170,lod:45,far:165,plants:30,step:3.3,shadow:0,drops:300,motes:40,rays:false,terrain:[90,170]},
med:{n:'Médio',pr:1.35,view:270,lod:70,far:250,plants:52,step:2.6,shadow:1024,drops:800,motes:90,rays:true,terrain:[130,260]},
high:{n:'Alto',pr:1.75,view:380,lod:105,far:350,plants:75,step:2.1,shadow:2048,drops:1600,motes:160,rays:true,terrain:[190,360]}};
export const GFX_MODES=['low','med','high','custom','auto'];
export const GFX_LABEL={low:'Baixo',med:'Médio',high:'Alto',custom:'Personalizado',auto:'Automático'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
// campos do personalizado e suas faixas (UI e save passam por aqui)
export const GFX_FIELDS={
 view:[120,420],        // distancia de visao (m)
 shadow:[0,2048],       // mapa de sombra (0/512/1024/2048)
 vegetation:[.3,1.3],   // densidade/raio da vegetacao
 water:[0,2],           // 0 simples, 1 reflexo, 2 reflexo+borroes
 particles:[.2,1.6],    // teto/taxa de particulas
 fog:[.5,1.6],          // densidade da nevoa (maior = fecha mais cedo)
 resolution:[.6,2],     // teto de pixelRatio
 fpsCap:[30,60]};       // limite 30/45/60 (0 = sem limite, fora da faixa)
export function normalizeCustom(c,base){
 const d=customFromPreset(base||{view:270,pr:1.35,shadow:1024});
 if(!c||typeof c!=='object')return d;
 const o={...d};
 for(const k in GFX_FIELDS)o[k]=clamp(+c[k],GFX_FIELDS[k][0],GFX_FIELDS[k][1]);
 o.shadow=[0,512,1024,2048].reduce((b,v)=>Math.abs(v-o.shadow)<Math.abs(b-o.shadow)?v:b,0);
 o.water=Math.round(o.water);
 o.fpsCap=[0,30,45,60].includes(+c.fpsCap)?+c.fpsCap:60;
 return o}
export function customFromPreset(q){
 return{view:q.view,shadow:q.shadow||0,vegetation:1,water:q.view>300?2:q.view>200?1:0,
 particles:1,fog:1,resolution:q.pr,fpsCap:60}}
// deteccao automatica inicial: memoria/nucleos/tela (heuristica, sem rede)
export function detectAuto({deviceMemory=0,cores=0,dpr=1,mobile=false}={}){
 let score=0;
 if(deviceMemory>=8)score+=2;else if(deviceMemory>=4)score+=1;else if(deviceMemory&&deviceMemory<=2)score-=2;
 if(cores>=8)score+=1;else if(cores&&cores<=4)score-=1;
 if(dpr>2.5)score-=1;
 if(!mobile)score+=1;
 return score>=3?'high':score<=-1?'low':'med'}
// automatico em jogo: sobe/desce um degrau por vez, com folga p/ nao oscilar.
// fps medio da janela; devolve o novo nivel ou null (fica como esta).
export function autoStep(level,fps){
 if(!Number.isFinite(fps)||fps<=0)return null;
 if(fps<26)return level=='high'?'med':level=='med'?'low':null;
 if(fps>55)return level=='low'?'med':level=='med'?'high':null;
 return null}
// resolve modo+personalizado+automatico no pacote que os subsistemas usam.
// QUALITY vem de scenery.js (presets continuam a fonte dos numeros base).
export function resolveGraphics(mode,custom,autoLevel,QUALITY){
 const m=GFX_MODES.includes(mode)?mode:'med';
 const baseName=m=='custom'?'med':m=='auto'?(QUALITY[autoLevel]?autoLevel:'med'):m;
 const base=QUALITY[baseName];
 if(m!='custom')return{mode:m,base:baseName,label:GFX_LABEL[m]+(m=='auto'?' ('+QUALITY[baseName].n+')':''),
  q:{...base},pr:base.pr,shadow:base.shadow,water:baseName=='low'?0:baseName=='high'?2:1,
  vegetation:1,particles:1,fog:1,fpsCap:0,view:base.view};
 const c=normalizeCustom(custom,base);
 const veg=c.vegetation,view=c.view;
 const q={...base,view,
  far:Math.round(view*.93),lod:Math.round(view*.26),
  plants:Math.round(clamp(base.plants*Math.sqrt(veg),16,95)),
  step:clamp(base.step/Math.sqrt(veg),1.8,4.2),
  shadow:c.shadow,pr:c.resolution,
  drops:Math.round(base.drops*c.particles),motes:Math.round(base.motes*c.particles),
  rays:c.water>0&&c.particles>.45,
  terrain:[Math.round(view*.48),Math.round(view*.96)]};
 return{mode:m,base:baseName,label:GFX_LABEL.custom,q,pr:c.resolution,shadow:c.shadow,
  water:c.water,vegetation:veg,particles:c.particles,fog:c.fog,fpsCap:c.fpsCap,view,custom:c}}
// --- faixas de distancia (IA no anfitriao; animacao no desenho) ---
// perto: decisao/animacao plenas; meio: decisao 1 s, animacao a cada 2
// quadros (dt acumulado); longe: decisao 3 s, animacao a cada 4 ou oculta.
// O movimento continua todo passo de simulacao: sem teleporte, sem atravessar.
export const AI_TIERS=[{max:120,decide:.25},{max:260,decide:1},{max:Infinity,decide:3}];
export const aiTier=d=>d<AI_TIERS[0].max?0:d<AI_TIERS[1].max?1:2;
export const decideEvery=d=>AI_TIERS[aiTier(d)].decide;
export const animEvery=d=>d<110?1:d<230?2:4;
// --- busca espacial dos animais (world.nearby cobre solidos do terreno;
// isto cobre as entidades vivas, que se movem) ---
export class SpatialGrid{
 constructor(cell=40){this.cell=cell;this.map=new Map();this.lists=[]}
 rebuild(items){for(const l of this.map.values()){l.length=0;this.lists.push(l)}
  this.map.clear();
  for(const e of items){if(!e)continue;
   const k=(Math.floor(e.x/this.cell)+64)*128+(Math.floor(e.z/this.cell)+64);
   let l=this.map.get(k);
   if(!l){l=this.lists.pop()||[];this.map.set(k,l)}
   l.push(e)}
  return this}
 query(x,z,r,out=[]){out.length=0;const c=this.cell,r2=r*r,
  i0=Math.floor((x-r)/c),i1=Math.floor((x+r)/c),
  j0=Math.floor((z-r)/c),j1=Math.floor((z+r)/c);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
   const l=this.map.get((i+64)*128+(j+64));if(!l)continue;
   for(const e of l){const dx=e.x-x,dz=e.z-z;if(dx*dx+dz*dz<=r2)out.push(e)}}
  return out}}
// pool simples com teto (malhas de dinossauro por especie, no game.js)
export function createPool(cap=2){
 const by=new Map();
 return{
  take(k){const l=by.get(k);return l&&l.length?l.pop():null},
  give(k,obj){const l=by.get(k)??by.set(k,[]).get(k);
   if(l.length>=cap)return false;l.push(obj);return true},
  size(k){return k===undefined?[...by.values()].reduce((s,l)=>s+l.length,0):(by.get(k)?.length||0)}}}
