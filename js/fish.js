// Peixes comestíveis: cardumes em rios/lagos/mar p/ plesiossauro,
// espinossauro e pterodáctilo (etapa6: pesca em mergulho rasante).
//
// Sincronização (sem mudar o protocolo 10): o nado é determinístico —
// posição do peixe é função pura de (seed do mundo, relógio de peixes ft,
// ameaças por perto p/ fugir). O estado que viaja no snapshot/save é só
// W.fish={ft,eaten:{id:ftDoRespawn}}: o anfitrião avança ft e marca os
// peixes comidos; o convidado extrapola ft entre snapshots e desenha os
// mesmos cardumes. Save antigo sem W.fish é completado por fillFish().
import {SP,reach} from './rules.js';
import {LAKES,RIVERS} from './world.js';

export const FISH_EATERS=[6,7,8];          // espinossauro, pterodáctilo, plesiossauro
export const FISH_VERT_FLY=4.6;            // ptero rasante: garra alcança da superfície
export const FISH_MIN_DEPTH=1.1;           // profundidade mínima do centro do cardume
export const FISH_ORBIT_DEPTH=.5;          // profundidade mínima na órbita do cardume
export const FISH_FLEE_R=7;                // peixe foge devagar de quem chega perto
export const FISH_RANGE_BONUS=3.4;         // alcance da mordida pescadora (alem do reach)
export const FISH_VERT=3.4;                // alcance vertical: superficie pega peixe fundo e vice-versa
export const FISH_CAP={low:48,med:96,high:999}; // desenhados por perfil (os mais perto)
const SCHOOLS=26,RESPAWN=50; // 1.11.0: cardume de margem em cada lago + centro/rios/mar
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// RNG determinístico (mesmo resultado em qualquer aparelho)
function mulberry(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const fishGain=size=>Math.round(8+size*5); // fome por peixe: ~12-15
export const respawnDelay=id=>RESPAWN+(id*37%31); // 50-80 s, determinístico

// ---- campo de cardumes: derivado da seed + geometria da água (cache por mundo)
const fields=new WeakMap();
export function fishField(world){
  let f=fields.get(world);if(f)return f;
  const rnd=mulberry((world.seed^0xF15A)>>>0),schools=[],fish=[];
  // orbita inteira em agua de verdade (1.10.0: margem nova do recife/canion
  // deixava peixe a 0,11 m; exige folga em todos os pontos amostrados)
  const orbitOk=(x,z,R)=>{for(let i=0;i<36;i++){const a=i/36*6.283;
    if(world.depth(x+Math.cos(a)*(R+3),z+Math.sin(a)*(R+3)*.8)<.42)return false}return true};
  const tryAnchor=(x,z,spacing=42)=>{
    if(schools.length>=SCHOOLS)return false;
    const d=world.depth(x,z);if(d<FISH_MIN_DEPTH||d>7.5||world.level(x,z)<-50)return false;
    if(schools.some(s=>Math.hypot(s.x-x,s.z-z)<spacing))return false;
    let R=3+rnd()*4;while(R>2.2&&!orbitOk(x,z,R))R*=.75;
    if(!orbitOk(x,z,R))return false;
    const s={x,z,R,w:(.10+rnd()*.10)*(rnd()<.5?-1:1),phase:rnd()*6.283,
      color:(rnd()*PALETTE.length)|0,n:7+((rnd()*5)|0)};
    schools.push(s);
    for(let i=0;i<s.n;i++)fish.push({id:fish.length,school:schools.length-1,
      size:.78+rnd()*.58,phase:rnd()*6.283,orbitR:.8+rnd()*1.6,
      orbitW:(.35+rnd()*.45)*(rnd()<.5?-1:1)});
    return true};
  // 1) cardume de MARGEM em cada lago (1.11.0): o espinossauro vadeia ate
  // ~2,07 m de profundidade; cardume so no centro fundo era inalcancavel
  // p/ ele (Lago Espelho: peixe mais perto a 28 m da margem vadeavel).
  // Ancora onde a profundidade e ~1,7 m: ele entra na agua e alcanca.
  for(const L of LAKES){
    const cands=[];
    for(let i=0;i<260;i++){const a=rnd()*6.283,r=L.r*(.35+rnd()*.85);
      const x=L.x+Math.sin(a)*r,z=L.z+Math.cos(a)*r,d=world.depth(x,z);
      if(d<1.15||d>2.35||world.level(x,z)<-50)continue;
      cands.push([Math.abs(d-1.7),x,z])}
    cands.sort((a,b)=>a[0]-b[0]);
    for(const[,x,z]of cands.slice(0,40))if(tryAnchor(x,z,26))break;
    // 2) cardume de centro (plesiossauro) quando cabe longe do de margem
    for(let i=0;i<24&&!tryAnchor(L.x+(rnd()-.5)*L.r*.7,L.z+(rnd()-.5)*L.r*.7,26);i++);
  }
  // 3) ao longo dos rios (trechos fundos o bastante)
  for(let i=0;i<260&&schools.length<SCHOOLS;i++){
    const river=RIVERS[(rnd()*RIVERS.length)|0],seg=(rnd()*(river.length-1))|0,t=rnd();
    const[a,b]=[river[seg],river[seg+1]];
    tryAnchor(a[0]+(b[0]-a[0])*t+(rnd()-.5)*6,a[1]+(b[1]-a[1])*t+(rnd()-.5)*6)}
  // 4) resto da ilha (lagoas/pântano/mar raso), longe do centro demais não
  for(let i=0;i<900&&schools.length<SCHOOLS;i++){
    const a=rnd()*6.283,r=60+rnd()*780;tryAnchor(Math.sin(a)*r,Math.cos(a)*r)}
  f={schools,fish};fields.set(world,f);return f;
}
export const PALETTE=[0x2fb7a5,0xf2b544,0xef7d54,0x5aa7e8,0xe86a92,0x9acd4f,0x38c8c0,0xf28c3c];

// estado no W (viaja no snapshot e no save; save antigo ganha um novo)
export function fillFish(W){W.fish??={ft:0,eaten:{}};
  if(!Number.isFinite(W.fish.ft))W.fish.ft=0;W.fish.eaten??={};return W.fish}
export function stepFish(W,world,dt){const st=fillFish(W);st.ft+=dt;
  for(const id in st.eaten)if(st.ft-st.eaten[id]>3)delete st.eaten[id]; // já renasceu
  return st}
export const fishAlive=(W,id)=>{const st=fillFish(W);return st.eaten[id]===undefined||st.ft>=st.eaten[id]};

// posição pura do peixe no instante ft; threats=[{x,z}] faz fugir devagar
export function fishPos(world,fish,ft,threats=[]){
  const s=fishField(world).schools[fish.school];
  const at=t=>{const ca=s.phase+t*s.w,cx=s.x+Math.cos(ca)*s.R,cz=s.z+Math.sin(ca)*s.R*.72;
    const a=fish.phase+t*fish.orbitW;
    return[cx+Math.cos(a)*fish.orbitR,cz+Math.sin(a)*fish.orbitR*.8]};
  let[x,z]=at(ft);const[x2,z2]=at(ft+.12);
  let fx=0,fz=0,best=1e9;
  for(const t of threats){const d=Math.hypot(x-t.x,z-t.z);
    // predador mergulhando (y fundo) assusta de mais longe
    const R=FISH_FLEE_R+(Number.isFinite(t.y)&&t.y<world.level(x,z)-1?2.5:0);
    if(d<R&&d>.01){const push=Math.pow((R-d)/R,1.4)*2.7; // arranque, nao empurrao
      if(d<best)best=d;
      fx+=(x-t.x)/d*push;fz+=(z-t.z)/d*push}}
  // coesao sob ameaca: foge junto, puxando p/ o centro do cardume
  if(fx||fz){const ca=s.phase+ft*s.w,cx=s.x+Math.cos(ca)*s.R,cz=s.z+Math.sin(ca)*s.R*.72;
    fx+=(cx-x)*.16;fz+=(cz-z)*.16;
    const m=Math.hypot(fx,fz);if(m>3.1){fx*=3.1/m;fz*=3.1/m}}
  // fuga não joga o peixe na margem: encurta o empurrão até voltar p/ a água
  while((fx||fz)&&world.depth(x+fx,z+fz)<.25){fx*=.5;fz*=.5;if(Math.abs(fx)+Math.abs(fz)<.05)fx=fz=0}
  x+=fx;z+=fz;
  const lvl=world.level(x,z),floor=world.H(x,z);
  // profundidade varia por peixe (1.10.0): parte do cardume na superficie
  // (dorso visivel de longe), parte mergulhada p/ pescar nadando fundo
  const deep=((fish.phase*7.13)%1)*Math.min(2.0,Math.max(0,lvl-floor-.5)*.45); // 1.11.0: mais perto da superficie, visivel
  const dive=best<FISH_FLEE_R?Math.min(.45,(FISH_FLEE_R-best)/FISH_FLEE_R*.6):best<1e8?.18:0;
  const y=lvl>-50?Math.max(floor+.3,lvl-.12-deep-dive+Math.sin(ft*1.7+fish.phase*3)*.05):floor+.3;
  const r=best<1e8?Math.atan2(fx+(x2-x)*.6,fz+(z2-z)*.6):Math.atan2(x2-x,z2-z);
  return{x,y,z,r,fleeing:best<1e8};
}
// peixe vivo mais perto (p/ IA, tutorial e faro); null se nenhum no raio
export function nearestFish(W,world,x,z,maxD=1e9,threats=[]){
  const st=fillFish(W);let best=null,bd=maxD;
  for(const f of fishField(world).fish){if(!fishAlive(W,f.id))continue;
    const s=fishField(world).schools[f.school];
    if(Math.hypot(s.x-x,s.z-z)>bd+12)continue; // longe demais p/ valer a conta
    const p=fishPos(world,f,st.ft,threats),d=Math.hypot(p.x-x,p.z-z);
    if(d<bd){bd=d;best={...p,id:f.id,size:f.size,dist:d}}}
  return best;
}
// peixe capturavel mais perto (sem comer): mesma regra p/ ataque, botao
// Comer/Beber e o indicador "ao alcance" do HUD — o que o anel verde
// promete e exatamente o que a mordida pega. Alcance generoso (1.11.0):
// horizontal reach+3,4 m, vertical 3,4 m (superficie x mergulho, filhote
// idem) e cone largo (colado pega em qualquer direcao).
export function findCatch(W,world,eater,{reach:range,threats}={}){
  if(!FISH_EATERS.includes(eater.k)||eater.h<=0)return null;
  const st=fillFish(W),maxD=range??reach(eater)+FISH_RANGE_BONUS+((eater.huntT||0)>0?2.5:0);
  const vert=eater.k==7?FISH_VERT_FLY:FISH_VERT;
  let best=null,bd=1e9;
  for(const f of fishField(world).fish){if(!fishAlive(W,f.id))continue;
    const s=fishField(world).schools[f.school];
    if(Math.hypot(s.x-eater.x,s.z-eater.z)>maxD+12)continue;
    const p=fishPos(world,f,st.ft,threats||[eater]),d=Math.hypot(p.x-eater.x,p.z-eater.z);
    if(d>maxD)continue;
    const front=(d<5||Math.cos(Math.atan2(p.x-eater.x,p.z-eater.z)-eater.r)>-.2)
      &&(!Number.isFinite(eater.y)||Math.abs(p.y-eater.y)<vert);
    if(front&&d<bd){bd=d;best={...p,id:f.id,size:f.size,dist:d,gain:fishGain(f.size)}}}
  return best;
}
export const fishInRange=(W,world,eater)=>findCatch(W,world,eater);
// dica p/ HUD/anel: peixe mais perto + se ja da p/ morder
export function fishHint(W,world,p){
  if(!FISH_EATERS.includes(p.k)||p.h<=0)return null;
  const near=nearestFish(W,world,p.x,p.z,60,[p]);
  if(!near)return null;
  const c=findCatch(W,world,p);
  const lvl=world.level(near.x,near.z);
  const above=Number.isFinite(p.y)&&lvl>-50?Math.max(0,p.y-lvl):0;
  return{near,catchable:!!c,catchFish:c,above,fly:p.k==7};
}
// captura por ataque: marca o respawn e devolve o ganho.
export function catchFish(W,world,eater,opts={}){
  const best=findCatch(W,world,eater,opts);
  if(!best)return null;
  const st=fillFish(W);
  st.eaten[best.id]=st.ft+respawnDelay(best.id);
  return best;
}
// jogador pescou: fome proporcional ao tamanho (mesma escala da carcaça);
// no evento Lago generoso o peixe vale metade a mais.
export function playerCatch(W,world,p){
  const c=catchFish(W,world,p);if(!c)return null;
  if(W.ev?.k=='lago')c.gain=Math.round(c.gain*1.5);
  p.f=cl(p.f+c.gain/(1+(p.g||0)/150),0,100);
  p.kind='eat';p.act=1;p.ec=Math.max(p.ec||0,1.5);
  p.fishN=(p.fishN||0)+1;p.fishGain=c.gain;if(p.stats)p.stats.fish=(p.stats.fish||0)+1;
  p.fishX=Math.round(c.x*10)/10;p.fishZ=Math.round(c.z*10)/10;
  return c;
}
// selvagem faminto (plesio/espino) caça peixe: hook chamado pelo sim depois
// do ecossistema — guia o bicho até o cardume e captura ao alcance.
// Não atropela fuga/briga: jogador perto ou evento = IA normal manda.
export function wildFishing(W,world,dt){
  const st=fillFish(W),threats=W.p.filter(p=>p&&p.h>0&&!p.off);
  for(const a of W.a){
    if(!FISH_EATERS.includes(a.k)||a.h<=0||a.trexEv||a.nestEv)continue;
    a.fishCd=Math.max(0,(a.fishCd||0)-dt);
    if((a.hu??0)<42||a.fishCd>0)continue;
    if(threats.some(p=>Math.hypot(p.x-a.x,p.z-a.z)<18))continue;
    // espino pesca da margem/raso; plesio só onde nada; ptero desce
    // rasante sobre o cardume (a IA de voo mira surf+3 perseguindo)
    const maxD=a.k==6?55:110;
    const f=nearestFish(W,world,a.x,a.z,maxD,[...threats,a]);
    if(!f)continue;
    if(a.k==6&&world.depth(f.x,f.z)>2.4)continue;
    if(a.k==8&&world.depth(a.x,a.z)<.25&&f.dist>25)continue;
    if(a.k==7&&!a.air&&f.dist>20)continue; // pousado longe nao pesca
    if(f.dist<=reach(a)+2.2){
      const c=catchFish(W,world,a,{reach:reach(a)+1.8,threats:[...threats,a]});
      if(c){a.hu=Math.max(0,a.hu-c.gain*2.4);a.kind='eat';a.act=1;
        a.fishN=(a.fishN||0)+1;a.fishGain=c.gain;a.fishCd=7;a.s='Idle';a.tk=0}
      continue;
    }
    a.s='Chasing';a.to={x:f.x,z:f.z};a.tg=null;a.hunt=0;
    a.tk=Math.max(a.tk||0,.32); // decide() não atropela a pescaria
  }
}

// ---- desenho: 1 InstancedMesh, corpo low-poly colorido, cauda por shader
function fishGeometry(T){
  const pos=[],nor=[],col=[];
  const add=(geo,mat,color,belly)=>{
    const g=geo.toNonIndexed();g.applyMatrix4(mat);
    const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(color);
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));
      nor.push(n.getX(i),n.getY(i),n.getZ(i));
      const b=belly&&p.getY(i)<0?.72:1;col.push(c.r*b,c.g*b,c.b*b)}};
  const M=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(
    new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),
    new T.Vector3(sx,sy,sz));
  // corpo (cabeça +Z), barriga mais clara; cor vem do instanceColor
  add(new T.SphereGeometry(.5,7,5),M(0,0,0,0,0,0,.44,.52,1.18),0xffffff,true);
  // cauda em leque vertical, dorsal e nadadeiras peitorais
  add(new T.ConeGeometry(.30,.55,5),M(0,0,-.74,Math.PI/2,0,0,.16,1,1),0xd8d8d8);
  add(new T.ConeGeometry(.16,.34,4),M(0,.27,-.10,-.55,0,0,.16,1,1),0xd8d8d8);
  add(new T.ConeGeometry(.16,.40,4),M(.18,-.12,.20,0,0,1.9,1,1,.18),0xe2e2e2);
  add(new T.ConeGeometry(.16,.40,4),M(-.18,-.12,.20,0,0,-1.9,1,1,.18),0xe2e2e2);
  // olhos (pretos: o instanceColor multiplica e eles continuam pretos)
  add(new T.SphereGeometry(.06,5,3),M(.17,.09,.40),0x14181c);
  add(new T.SphereGeometry(.06,5,3),M(-.17,.09,.40),0x14181c);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  return g;
}
export function createFishRender(T,S,world){
  const field=fishField(world),total=field.fish.length;
  const geo=fishGeometry(T);
  const phase=new T.InstancedBufferAttribute(new Float32Array(field.fish.map(f=>f.phase)),1);
  geo.setAttribute('aPhase',phase);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const uni={uTime:{value:0}};
  mat.onBeforeCompile=sh=>{sh.uniforms.uTime=uni.uTime;
    sh.vertexShader='attribute float aPhase;uniform float uTime;\n'+sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float tail=smoothstep(.15,-.85,position.z);
       transformed.x+=sin(uTime*7.+aPhase*3.)*.10*tail;
       transformed.x+=sin(uTime*7.+aPhase*3.-1.2)*.03;`)};
  mat.customProgramCacheKey=()=>'bruma-peixe';
  const mesh=new T.InstancedMesh(geo,mat,total);
  mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const c=new T.Color(),o=new T.Object3D();
  field.fish.forEach((f,i)=>{const base=new T.Color(PALETTE[field.schools[f.school].color]);
    base.offsetHSL((f.phase%1-.5)*.05,0,(f.phase%0.7-.35)*.12);
    mesh.setColorAt(i,base)});
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  S.add(mesh);
  // indicador de alcance (1.11.0): anel na superficie + seta sobre o peixe
  // mais perto; amarelo = cardume perto, verde pulsante = pode morder.
  const markMat=new T.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide,fog:false});
  const ring=new T.Mesh(new T.RingGeometry(.82,1,28),markMat);
  ring.rotation.x=-Math.PI/2;
  const arrow=new T.Mesh(new T.ConeGeometry(.42,1.1,4),markMat);
  arrow.rotation.x=Math.PI;
  const marker=new T.Group();marker.add(ring,arrow);marker.visible=false;
  marker.renderOrder=5;S.add(marker);
  let clock=null,shown=[],selT=0,cap=FISH_CAP.med,markState=0;
  const tris=geo.attributes.position.count/3;
  return{
    mesh,
    stats:()=>({total,shown:mesh.count,cap,trisPerFish:tris,calls:1+(marker.visible?2:0),
      schools:field.schools.length}),
    // state: 0 some, 1 cardume perto (amarelo), 2 ao alcance (verde)
    mark(x,y,z,state){markState=state;
      marker.visible=state>0;
      if(state>0){marker.position.set(x,y,z);
        markMat.color.setHex(state==2?0x53e06a:0xffd23a)}},
    field,
    // W pode ser o do anfitrião ou o snapshot do convidado; threats são os
    // pescadores por perto (fuga), focus é o jogador local (corte por perfil)
    update(dt,W,threats,focus,quality){
      cap=FISH_CAP[quality]??FISH_CAP.med;
      const st=W?fillFish(W):{ft:0,eaten:{}};
      if(clock===null||Math.abs(clock-st.ft)>1.5)clock=st.ft; // (re)sincroniza
      else clock+=dt,clock+=(st.ft-clock)*Math.min(1,dt*2);   // extrapola suave
      uni.uTime.value=clock;
      if(marker.visible){const pul=markState==2?2.5+Math.sin(clock*7)*.45:2.1+Math.sin(clock*3)*.2;
        ring.scale.setScalar(pul);arrow.position.y=2.3+Math.sin(clock*4)*.3;
        arrow.rotation.y=clock*2.2}
      selT-=dt;
      if(selT<=0){selT=.25; // escolhe os mais perto do jogador p/ o perfil
        shown=field.fish.filter(f=>fishAlive({fish:st},f.id))
          .map(f=>{const s=field.schools[f.school];
            return[f,Math.hypot(s.x-focus.x,s.z-focus.z)]})
          .sort((a,b)=>a[1]-b[1]).slice(0,cap).map(([f])=>f)}
      let n=0;
      for(const f of shown){
        if(!fishAlive({fish:st},f.id))continue;
        const p=fishPos(world,f,clock,threats);
        if(Math.hypot(p.x-focus.x,p.z-focus.z)>230)continue;
        const born=st.eaten[f.id]!==undefined?cl((clock-st.eaten[f.id])/2,0,1):1;
        o.position.set(p.x,p.y,p.z);
        o.rotation.set(0,p.r+Math.sin(clock*3.5+f.phase*3)*.10,
          Math.sin(clock*2.2+f.phase*5)*.12);
        o.scale.setScalar(f.size*1.3*(.35+.65*born)); // 1.11.0: peixe maior, visivel
        o.updateMatrix();mesh.setMatrixAt(n++,o.matrix);
        // fase da cauda acompanha o peixe desenhado nesta vaga
        phase.setX(n-1,f.phase);
      }
      mesh.count=n;mesh.visible=n>0;
      mesh.instanceMatrix.needsUpdate=true;phase.needsUpdate=true;
    }};
}
