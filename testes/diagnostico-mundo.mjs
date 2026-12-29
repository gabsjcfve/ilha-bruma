// Diagnostico do mundo (world overhaul): mede terreno, agua, margens,
// assentamento de objetos, inclinacao, spawns e reprodutibilidade da seed.
// Uso: node testes/diagnostico-mundo.mjs [seed ...]
// Sem DOM; importa so js/world.js (deterministico).
import {createWorld,SEED,N,CELL,HALF,RIVERS,LAKES,LANDMARKS,groundY,spot,SWIM_MIN} from '../js/world.js';

export function auditWorld(w){
 const{H0,WL}=w,r={fingerprint:w.fingerprint(),solids:w.solids.length,props:w.props.length};
 // agua doce: celulas, borda suspensa (vizinho seco bem abaixo do nivel),
 // terreno acima do nivel onde ha nivel (agua "seca" no shader)
 r.wet=0;r.suspended=0;r.dryWater=0;
 for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i,l=WL[k];if(l<=0)continue;r.wet++;
  if(H0[k]>l+.05)r.dryWater++;
  for(const q of[k-1,k+1,k-N,k+N])if(WL[q]<-50&&H0[q]<l-.4){r.suspended++;break}}
 // rios: amostras na linha central (fora do trecho da queda, gradiente alto)
 r.riverDry=0;r.riverBankLow=0;r.riverSamples=0;
 for(const river of RIVERS)for(let s=1;s<river.length;s++){const a=river[s-1],b=river[s];
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),grad=Math.abs(b[2]-a[2])/L;
  for(let t=0;t<=1;t+=4/L){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
   const lvl=a[2]+(b[2]-a[2])*t,wid=a[3]+(b[3]-a[3])*t;
   if(lvl<.6||grad>.35)continue;r.riverSamples++;
   // canal meandra +-4 m da linha: seco de verdade e nao haver agua
   // funda em 6 m ao redor da amostra
   let near=0;for(const[dx,dz]of[[0,0],[4,0],[-4,0],[0,4],[0,-4],[3,3],[-3,-3],[3,-3],[-3,3]])
    near=Math.max(near,w.depth(x+dx,z+dz));
   if(near<.25)r.riverDry++;
   const px=-(b[1]-a[1])/L,pz=(b[0]-a[0])/L;
   for(const sg of[-1,1]){const bx=x+px*sg*(wid+4),bz=z+pz*sg*(wid+4);
    // margem baixa que ja e agua (lago, foz, juncao, pantano) nao e vazamento
    if(w.H(bx,bz)<lvl-.6&&w.depth(bx,bz)<.3)r.riverBankLow++}}}
 // lagos: borda abaixo do nivel (anel 1.18r, fora da saida do rio)
 r.lakeRimLow=0;r.lakeRimTotal=0;
 for(const l of LAKES)for(let a=0;a<6.283;a+=.03){const x=l.x+Math.cos(a)*l.r*1.18,z=l.z+Math.sin(a)*l.r*1.18;
  r.lakeRimTotal++;if(w.H(x,z)<l.level-.2&&w.depth(x,z)<.05)r.lakeRimLow++}
 // solidos: dentro d'agua por tipo, encosta forte, afundados
 r.solidWet={};r.solidSteep=0;r.solidSunk=0;
 for(const o of w.solids){const d=w.depth(o.x,o.z);
  if(d>.1)r.solidWet[o.kind]=(r.solidWet[o.kind]||0)+1;
  if(w.slope(o.x,o.z)>.9&&!o.kind.startsWith('rock')&&o.kind!='spire')r.solidSteep++;
  if(w.H(o.x,o.z)-groundY(w.H,o)>1.45)r.solidSunk++}
 r.propWet=w.props.filter(o=>!o.hidden&&w.depth(o.x,o.z)>.15).length;
 r.bushWet=w.bushes.filter(([x,z])=>w.depth(x,z)>.1).length;
 // plantas (amostra de blocos): nao-aquatica em agua funda, encosta forte
 r.plants=0;r.plantWet=0;r.plantSteep=0;
 for(let cx=-14;cx<14;cx+=2)for(let cz=-14;cz<14;cz+=2)
  for(const p of w.plants(cx,cz,32,2.6)){r.plants++;
   if(w.depth(p.x,p.z)>.3&&!['lily','reeds','pebbles'].includes(p.kind))r.plantWet++;
   if(w.slope(p.x,p.z)>1&&p.kind!='pebbles')r.plantSteep++}
 // biomas e praia longe do mar
 r.biomes={};r.beachInland=0;
 for(let x=-780;x<780;x+=6)for(let z=-780;z<780;z+=6){const b=w.biome(x,z);
  r.biomes[b]=(r.biomes[b]||0)+1;
  if(b=='beach'){let sea=false;
   for(const[dx,dz]of[[40,0],[-40,0],[0,40],[0,-40],[28,28],[-28,-28],[28,-28],[-28,28]])
    if(w.level(x+dx,z+dz)===0&&w.H(x+dx,z+dz)<0)sea=true;
   if(!sea)r.beachInland++}}
 // inclinacao do terreno em terra e marcos
 const slopes=[];for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;
  if(H0[k]>0)slopes.push(Math.hypot(H0[k+1]-H0[k-1],H0[k+N]-H0[k-N])/4)}
 slopes.sort((a,b)=>a-b);
 r.slopeP90=+slopes[Math.floor(.9*slopes.length)].toFixed(2);
 r.slopeP99=+slopes[Math.floor(.99*slopes.length)].toFixed(2);
 r.landmarks=LANDMARKS.map(l=>({n:l.n,biome:w.biome(l.x,l.z),depth:+w.depth(l.x,l.z).toFixed(2)}));
 // rede navegavel do plesiossauro: componentes de celulas com
 // profundidade>=SWIM_MIN, tamanho da rede principal (a do Lago
 // Espelho, w.NAV) e quais lagos estao nela
 r.navCells=0;r.navMain=0;const seen=new Uint8Array(N*N);r.navComps=0;r.navLargest=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;
  if(WL[k]<=-50||WL[k]-H0[k]<SWIM_MIN)continue;r.navCells++;if(w.NAV[k])r.navMain++;
  if(seen[k])continue;r.navComps++;let sz=0;const st=[k];seen[k]=1;
  while(st.length){const c=st.pop();sz++;const ci=c%N,cj=(c/N)|0;
   for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=ci+di,nj=cj+dj;
    if(ni<0||nj<0||ni>=N||nj>=N)continue;const q=nj*N+ni;
    if(!seen[q]&&WL[q]>-50&&WL[q]-H0[q]>=SWIM_MIN){seen[q]=1;st.push(q)}}}
  r.navLargest=Math.max(r.navLargest,sz)}
 r.navMainShare=+(100*r.navMain/r.navCells).toFixed(1);
 r.lakesInNet=LAKES.map(l=>({n:l.n,net:w.inSwimNet(l.x,l.z),depth:+w.depth(l.x,l.z).toFixed(2)}));
 // spawns validos
 let s=12345;const rnd=()=>{s=(Math.imul(s,1103515245)+12345)>>>0;return s/4294967296};
 r.spotBad=0;for(let i=0;i<200;i++){const[x,z]=spot(w,rnd,null,0);
  if(w.depth(x,z)>.2||w.slope(x,z)>.6)r.spotBad++}
 return r}

if(process.argv[1]&&process.argv[1].endsWith('diagnostico-mundo.mjs')){
 const seeds=process.argv.slice(2).map(Number);if(!seeds.length)seeds.push(SEED);
 for(const seed of seeds){const r=auditWorld(createWorld(seed));
  console.log('seed',seed,JSON.stringify(r,null,1))}}
