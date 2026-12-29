// Mistérios da ilha (1.11.0): lugares escondidos que recompensam explorar
// a pé, voando e nadando/mergulhando. Lógica pura (sem DOM) + desenho
// procedural (THREE passado por quem chama, como fish.js).
//
// Estado: p.mys={found:[ids]} por jogador, no anfitrião (viaja no snapshot
// e no save como ach/fishN; protocolo continua 11, campos aditivos).
// Save antigo sem p.mys é completado por fillMysteries(). Descoberta e
// recompensa são uma única vez por jogador (sobrevivem a ovo/morte: rules
// preserva p.mys). No mapa o mistério só aparece depois de descoberto.
//
// Evento dinâmico: na Lua cheia (evento luacheia) as pistas brilham mais
// (raio de descoberta x1,5), a recompensa vale metade a mais e os cristais
// da gruta acendem — sem punir ninguém.
export const MYSTERIES=[
 {id:'ruinas',n:'Ruínas dos Símbolos',x:-40,z:150,mode:'land',r:18,reward:'growth',
  clue:'na Planície dos Gigantes, onde os gigantes pastam'},
 {id:'esqueleto',n:'Esqueleto do Gigante',x:-140,z:790,mode:'land',r:20,reward:'heal',
  clue:'na praia do sul, onde os ossos descansam'},
 {id:'cristais',n:'Gruta dos Cristais',x:-673,z:-380,mode:'cave',r:17,reward:'energy',crystal:1,
  clue:'atrás da cachoeira do noroeste, no fundo da gruta'},
 {id:'naufragio',n:'Naufrágio da Baía Azul',x:-660,z:470,mode:'swim',r:22,reward:'feast',
  clue:'na lagoa azul do sudoeste, sob a água calma'},
 {id:'ninho',n:'Ninho Antigo do Planalto',x:690,z:600,mode:'land',r:20,reward:'growth',
  clue:'entre as samambaias gigantes do sudeste'},
 {id:'altar',n:'Altar do Cânion',x:700,z:-255,mode:'land',r:18,reward:'energy',
  clue:'nos terraços vermelhos do leste'},
 {id:'arco',n:'Arco Submerso',x:78,z:68,mode:'dive',r:20,reward:'growth',
  clue:'no fundo do lago do centro da ilha'},
 {id:'arvore',n:'Árvore Oca Anciã',x:-200,z:60,mode:'land',r:18,reward:'heal',
  clue:'na clareira da árvore mais velha'},
 {id:'circulo',n:'Círculo de Ossos',x:90,z:-785,mode:'land',r:18,reward:'energy',
  clue:'nas ilhotas do norte, além da ponte de areia'}];
export const MYS_TOTAL=MYSTERIES.length;
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
export function fillMysteries(p){
  if(!p.mys||!Array.isArray(p.mys.found))p.mys={found:[]};
  p.mys.found=[...new Set(p.mys.found.filter(id=>MYSTERIES.some(m=>m.id==id)))];
  return p.mys;
}
export const mysCount=p=>fillMysteries(p).found.length;
export const mysFound=(p,id)=>fillMysteries(p).found.includes(id);
export const nextClue=p=>MYSTERIES.find(m=>!mysFound(p,m.id))||null;
export const moonLit=W=>W?.ev?.k=='luacheia';
export const mysRadius=(m,W)=>m.r*(moonLit(W)?1.5:1);
// recompensa (uma vez só): devolve o texto p/ o banner
export function mysReward(p,m,W){
  const k=moonLit(W)?1.5:1;
  if(m.reward=='heal'){p.h=cl(p.h+25*k);return 'vida restaurada'}
  if(m.reward=='energy'){p.e=cl(p.e+45*k);p.en=cl((p.en??100)+45*k);return 'fôlego e energia renovados'}
  if(m.reward=='feast'){p.f=cl(p.f+32*k);p.w=cl(p.w+32*k);return 'banquete: fome e sede aliviadas'}
  p.g=cl(p.g+1.1*k);return 'crescimento extra';
}
// o jogador está perto o bastante (e do jeito certo) p/ descobrir?
export function mysNear(W,world,p,m){
  if(Math.hypot(p.x-m.x,p.z-m.z)>mysRadius(m,W))return false;
  const lvl=world.level(p.x,p.z);
  if(m.mode=='swim')return world.depth(p.x,p.z)>.7&&(!Number.isFinite(p.y)||p.y<=lvl+1.2);
  if(m.mode=='dive')return lvl>-50&&Number.isFinite(p.y)&&p.y<lvl-2.0;
  // terra/caverna: voando alto por cima não descobre; pousado ou rasante sim
  const gy=world.H(m.x,m.z);
  return !Number.isFinite(p.y)||Math.abs(p.y-gy)<=28;
}
// passo do anfitrião (dentro do sim): descobre, recompensa, conquista
export function stepMysteries(W,world){
  const found=[];
  for(const p of W.p){
    if(!p||p.bot||p.off||p.h<=0)continue;
    fillMysteries(p);
    for(const m of MYSTERIES){
      if(p.mys.found.includes(m.id))continue;
      if(!mysNear(W,world,p,m))continue;
      p.mys.found.push(m.id);
      const txt=mysReward(p,m,W);
      p.ach??=[];const achN='Mistério: '+m.n;
      if(!p.ach.includes(achN))p.ach.push(achN);
      if(p.mys.found.length>=MYS_TOTAL&&!p.ach.includes('Todos os mistérios da ilha'))
        p.ach.push('Todos os mistérios da ilha');
      p.qmsg='✦ Mistério descoberto: '+m.n+' ('+p.mys.found.length+'/'+MYS_TOTAL+') — '+txt+
        (moonLit(W)?' (lua cheia!)':'');
      p.qm=7;p.qc=(p.qc||0)+1;p.mysLast=m.id;
      found.push({p,m});
    }
  }
  return found;
}

// ---- desenho procedural: 1 mesh fundida por mistério (cores por vértice),
// feixe de luz instanciado (pista de longe, só p/ não descobertos) e
// pássaros circulando (instanciados). Sem dependência nova.
const VIEW={low:175,med:275,high:385};
function merged(T,parts){
  const pos=[],nor=[],col=[];
  for(const[geo,x,y,z,rx,ry,rz,sx,sy,sz,color]of parts){
    const g=geo.toNonIndexed();
    g.applyMatrix4(new T.Matrix4().compose(
      new T.Vector3(x,y,z),
      new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),
      new T.Vector3(sx??1,sy??1,sz??1)));
    const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(color);
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));
      nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  return g;
}
const STONE=0xaaa08c,STONE_D=0x8a8172,BONE=0xe9e2cc,WOOD=0x6d4a2f,WOOD_D=0x4e3420;
function buildParts(T,m){
  const P=[],box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(r1,r2,h,s=7)=>new T.CylinderGeometry(r1,r2,h,s),
    sph=(r,s=8)=>new T.SphereGeometry(r,s,Math.max(5,s-2)),cone=(r,h,s=6)=>new T.ConeGeometry(r,h,s),
    tor=(r,t,arc)=>new T.TorusGeometry(r,t,6,14,arc);
  const ring=(n,r,fn)=>{for(let i=0;i<n;i++){const a=i/n*6.283;fn(Math.sin(a)*r,Math.cos(a)*r,a,i)}};
  switch(m.id){
   case 'ruinas': // círculo de pedras em pé com símbolos brilhantes + altar
    ring(8,8.5,(x,z,a,i)=>{const h=3.4+((i*37)%3)*1.1;
      P.push([box(1.5,h,1),x,h/2-.3,z,(i%3-1)*.09,a,(i%2?.1:-.08),1,1,1,i%2?STONE:STONE_D]);
      if(i%2==0)P.push([box(.55,.55,.2),x*.88,h*.62,z*.88,0,a,0,1,1,1,0xffd76a])});
    P.push([box(3.6,1.1,2.2),0,.55,0,0,.4,0,1,1,1,STONE_D]);
    P.push([box(2.6,.5,1.6),0,1.35,0,0,.4,0,1,1,1,STONE]);
    P.push([sph(.5),0,2,0,0,0,0,1,1,1,0x7fe3c8]);
    P.push([cyl(.8,.95,2.6),5.5,1,4.5,.5,0,.9,1,1,1,STONE]); // coluna caída
    break;
   case 'esqueleto': // costelas gigantes + crânio + cauda de vértebras
    for(let i=0;i<7;i++){const z=-8+i*2.3,r=3.6-Math.abs(i-3)*.35;
      P.push([tor(r,.34,Math.PI),0,.2,z,0,0,0,1,1.15,1,BONE])}
    P.push([cyl(.4,.4,17),0,3.9,-1,Math.PI/2,0,0,1,1,1,BONE]); // coluna
    P.push([sph(2.1,9),0,1.7,9.5,0,0,0,.85,.8,1.35,BONE]);     // crânio
    P.push([box(2.2,.8,3.4),0,.7,11.6,.18,0,0,1,1,1,BONE]);    // focinho
    P.push([sph(.55),1.15,2.1,10.4,0,0,0,1,1,1,0x2a2419]);
    P.push([sph(.55),-1.15,2.1,10.4,0,0,0,1,1,1,0x2a2419]);
    for(let i=0;i<6;i++)P.push([cyl(.5-i*.06,.5-i*.06,1.5),0,.8-i*.08,-10.5-i*1.7,Math.PI/2.3,0,0,1,1,1,BONE]);
    break;
   case 'cristais': // base de rocha (cristais são mesh emissiva à parte)
    ring(6,3.4,(x,z,a,i)=>P.push([sph(1.1+((i*29)%3)*.4,7),x,.3,z,0,a,0,1,.7,1,0x55506b]));
    P.push([sph(2.2,8),0,.2,0,0,0,0,1,.55,1,0x4a4560]);
    break;
   case 'naufragio': // casco encalhado nas pedras, emergindo da lagoa
    ring(7,5.5,(x,z,a,i)=>P.push([sph(1.6+((i*29)%3)*.7,7),x,-2.6,z,0,a,0,1,.8,1,0x6b7a72]));
    P.push([box(4.4,2.6,15),0,1.6,0,0,0,.22,1,1,1,WOOD_D]);
    P.push([box(3.6,1.8,5),0,2.6,8.6,-.5,0,.22,1,1,1,WOOD]);   // proa levantada
    for(let i=0;i<5;i++)P.push([box(4.7,.4,.8),0,2.9,-6+i*3,0,0,.22,1,1,1,WOOD]);
    P.push([cyl(.22,.3,13),.8,8,-1,0,0,.16,1,1,1,WOOD_D]);     // mastro até a superfície
    P.push([cone(2.6,5.5,4),2.2,10.5,-1,0,.5,2.6,1,1,.12,0xe6dcc4]); // vela
    P.push([cyl(.7,.7,1.4),3.4,1,5.5,.9,0,0,1,1,1,WOOD]);
    P.push([cyl(.7,.7,1.4),-3.2,.9,-4,0,0,1.2,1,1,1,WOOD]);
    P.push([box(1.4,1.4,1.4),2.8,.8,-6.5,.4,.7,0,1,1,1,WOOD]);
    break;
   case 'ninho': // ninho gigante com ovos de pedra
    P.push([tor(5.2,1.5),0,.7,0,Math.PI/2,0,0,1,1,.62,0x7a5a35]);
    P.push([tor(4.2,1.1),0,1.2,0,Math.PI/2,0,0,1,1,.6,0x8a6a40]);
    ring(10,6.3,(x,z,a,i)=>P.push([cone(.32,3.4,5),x,.7,z,1.25,a,0,1,1,1,i%2?WOOD:0x8a6a40]));
    for(const[dx,dz,s]of[[-1.7,.6,1.25],[1.6,-.8,1.45],[.2,1.9,1.05]])
      P.push([sph(s,9),dx,1.5,dz,0,0,0,.82,1.12,.82,0xf0e6cf]);
    break;
   case 'altar': // terraços vermelhos + obelisco com esfera âmbar
    P.push([cyl(6.4,7.2,1.1,9),0,.55,0,0,0,0,1,1,1,0x9a5638]);
    P.push([cyl(4.6,5.3,1.1,9),0,1.6,0,0,.3,0,1,1,1,0xa86240]);
    P.push([cyl(2.9,3.5,1.1,9),0,2.65,0,0,.6,0,1,1,1,0xb46e46]);
    P.push([cyl(.55,1.15,5.6,4),0,6,0,0,.78,0,1,1,1,0x8a4a30]);
    P.push([sph(.85),0,9.4,0,0,0,0,1,1,1,0xffb03a]);
    ring(6,8.6,(x,z,a,i)=>P.push([box(1,2.2+((i*31)%2)*.9,1),x,1,z,0,a,.06,1,1,1,0x9a5638]));
    break;
   case 'arco': // arco de pedra submerso com orbes brilhantes
    P.push([cyl(1.1,1.6,6.4),-3.6,3.2,0,0,0,.1,1,1,1,STONE_D]);
    P.push([cyl(1.1,1.6,6.4),3.6,3.2,0,0,0,-.1,1,1,1,STONE_D]);
    P.push([tor(3.7,.85,Math.PI),0,6.2,0,0,0,0,1,1,1,STONE]);
    for(const dx of[-2.4,0,2.4])P.push([sph(.42),dx,5.4-Math.abs(dx)*.28,0,0,0,0,1,1,1,0x6fe8d8]);
    ring(7,6.5,(x,z,a,i)=>P.push([sph(.8+((i*23)%3)*.35,7),x,.3,z,0,a,0,1,.7,1,STONE_D]));
    break;
   case 'arvore': // raízes em arco + cogumelos brilhantes (oca da Anciã)
    ring(5,5.6,(x,z,a)=>P.push([tor(2.6,.55,Math.PI),x,.1,z,0,a+Math.PI/2,0,1,1.25,1,0x5d4630]));
    ring(9,4.2,(x,z,a,i)=>{P.push([cyl(.14,.2,.7,5),x,.35,z,0,0,0,1,1,1,0xe8e0cc]);
      P.push([cone(.55,.5,7),x,.85,z,0,0,0,1,1,1,i%2?0x59d8b8:0xff9d5c])});
    P.push([sph(1.5,8),0,.5,0,0,0,0,1,.45,1,0x3f6b4a]); // musgo luminoso
    break;
   case 'circulo': // arcos de osso em círculo + crânio central
    ring(7,6.8,(x,z,a)=>P.push([tor(2.2,.3,Math.PI),x,.1,z,0,a+Math.PI/2,0,1,1.3,1,BONE]));
    P.push([sph(1.5,9),0,1,0,0,.6,0,.85,.8,1.3,BONE]);
    P.push([sph(.4),.8,1.3,.9,0,0,0,1,1,1,0x2a2419]);
    P.push([sph(.4),-.8,1.3,.9,0,0,0,1,1,1,0x2a2419]);
    ring(7,3.4,(x,z,a)=>P.push([cyl(.22,.22,1.7,5),x,.8,z,.5,a,0,1,1,1,BONE]));
    break;
  }
  return P;
}
export function createMysteryRender(T,S,world){
  const group=new T.Group();S.add(group);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const items=MYSTERIES.map((m,i)=>{
    const mesh=new T.Mesh(merged(T,buildParts(T,m)),mat);
    const baseY=m.id=='naufragio'?world.H(m.x,m.z)+5.4:m.mode=='swim'||m.mode=='dive'?world.H(m.x,m.z)-.3:world.H(m.x,m.z)-.25;
    mesh.position.set(m.x,baseY,m.z);
    mesh.rotation.y=(i*1.37)%6.283;
    mesh.scale.setScalar({ruinas:1.35,esqueleto:1.15,naufragio:1.25,ninho:1.2,altar:1.15,arvore:1.15,circulo:1.2}[m.id]||1);
    mesh.castShadow=false;mesh.receiveShadow=false;
    group.add(mesh);
    return{m,mesh,baseY,tris:mesh.geometry.attributes.position.count/3};
  });
  // cristais emissivos (acendem à noite / na lua cheia)
  const cryMat=new T.MeshBasicMaterial({vertexColors:true,fog:false}); // brilha na gruta escura
  const cryParts=[];
  for(let i=0;i<9;i++){const a=i/9*6.283,r=i==0?0:1.6+(i%3)*1.1,h=2.2+((i*41)%4)*.9;
    cryParts.push([new T.ConeGeometry(.55,h,6),Math.sin(a)*r,h/2+.4,Math.cos(a)*r,
      Math.sin(a)*.35,0,Math.cos(a)*.35,1,1,1,i%2?0x6fe8ff:0xb48cff])}
  const crystals=new T.Mesh(merged(T,cryParts),cryMat);
  const cm=MYSTERIES.find(m=>m.crystal);
  crystals.position.set(cm.x,world.H(cm.x,cm.z)-.2,cm.z);crystals.scale.setScalar(1.7);
  group.add(crystals);
  // feixe de luz: pista de longe p/ quem ainda não descobriu
  const beamMat=new T.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:.13,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
  const beams=new T.InstancedMesh(new T.CylinderGeometry(1.1,2.2,30,8,1,true),beamMat,MYS_TOTAL);
  beams.frustumCulled=false;group.add(beams);
  // pássaros circulando sobre cada mistério (outra pista)
  const birds=new T.InstancedMesh(new T.ConeGeometry(.5,1.7,4),
    new T.MeshBasicMaterial({color:0x22303a}),MYS_TOTAL*3);
  birds.frustumCulled=false;group.add(birds);
  const o=new T.Object3D();let clock=0,shown=0;
  return{
    group,
    stats:()=>({total:MYS_TOTAL,shown,calls:shown+(beams.count?1:0)+(birds.count?1:0),
      tris:items.reduce((s,i)=>s+i.tris,0)}),
    // W: estado (lua cheia/noite), p: jogador local, found: ids dele
    update(dt,W,p,quality){
      clock+=dt;
      const view=VIEW[quality]??VIEW.med,found=new Set(p?.mys?.found||[]);
      const moon=moonLit(W),night=W&&(W.time<.23||W.time>.72);
      cryMat.color.setScalar(moon?1.35:night?1.1:.75);
      beamMat.opacity=moon?.26:.13;
      shown=0;
      for(const it of items){
        const d=Math.hypot(it.m.x-p.x,it.m.z-p.z);
        it.mesh.visible=d<view;
        if(it.mesh.visible)shown++;
        if(it.m.crystal)crystals.visible=it.mesh.visible;
      }
      let bi=0,di=0;
      for(const it of items){
        const d=Math.hypot(it.m.x-p.x,it.m.z-p.z);
        if(!found.has(it.m.id)&&d<view){
          o.position.set(it.m.x,it.baseY+15,it.m.z);o.rotation.set(0,clock*.4,0);
          o.scale.setScalar(1);o.updateMatrix();beams.setMatrixAt(bi++,o.matrix);
          if(quality!='low'||d<130)for(let k=0;k<3;k++){
            const a=clock*.55+k*2.1+it.m.x;
            o.position.set(it.m.x+Math.sin(a)*13,it.baseY+17+Math.sin(clock*1.3+k)*1.6,
              it.m.z+Math.cos(a)*13);
            o.rotation.set(Math.PI/2,0,-a);o.scale.set(1,1,.35);
            o.updateMatrix();birds.setMatrixAt(di++,o.matrix);
          }
        }
      }
      beams.count=bi;birds.count=di;
      beams.visible=bi>0;birds.visible=di>0;
      beams.instanceMatrix.needsUpdate=true;birds.instanceMatrix.needsUpdate=true;
    }};
}
