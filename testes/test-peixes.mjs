// Peixes comestíveis: cardumes determinísticos em água funda, captura por
// ataque (plesio/espino), fome proporcional, respawn, selvagem pescando,
// save antigo sem W.fish e sincronização só pelo estado pequeno W.fish.
import a from 'node:assert/strict';
import {createWorld,SEED} from '../js/world.js';
import {fishField,fishPos,fishAlive,catchFish,playerCatch,nearestFish,fishHint,fishInRange,
  fillFish,stepFish,wildFishing,fishGain,respawnDelay,FISH_CAP,FISH_EATERS} from '../js/fish.js';
import {LAKES} from '../js/world.js';
import {newW,sim,env,VERSION} from '../js/sim.js';
import {P,action} from '../js/rules.js';
import {Host} from '../js/net.js';
let n=0;const ok=s=>console.log('ok',++n,s);
const world=createWorld(SEED),field=fishField(world);

// cardumes: quantidade, centro em água funda, nado sem sair p/ a margem
a(field.schools.length>=14,'cardumes: '+field.schools.length);
a(field.fish.length>=100,'peixes: '+field.fish.length);
for(const s of field.schools){
  a(world.depth(s.x,s.z)>=1.1,'centro fundo '+s.x+','+s.z);
  a(world.level(s.x,s.z)>-50,'centro tem lâmina de água');
}
let minD=99;
for(const f of field.fish)for(let t=0;t<300;t+=2)
  minD=Math.min(minD,world.depth(...(()=>{const p=fishPos(world,f,t,[]);return[p.x,p.z]})()));
a(minD>=.3,'nado nunca na margem (min '+minD.toFixed(2)+' m)');
ok(field.schools.length+' cardumes, '+field.fish.length+' peixes, sempre em água');

// determinismo: mesma seed+tempo = mesma posição (outro "aparelho")
const world2=createWorld(SEED),field2=fishField(world2);
a.deepEqual(field2.schools,field.schools);
for(const t of[0,17.3,999.9])for(const f of[field.fish[0],field.fish[50],field.fish.at(-1)])
  a.deepEqual(fishPos(world2,field2.fish[f.id],t,[]),fishPos(world,f,t,[]));
ok('determinístico por seed+tempo nos dois aparelhos');

// fuga devagar: peixe se afasta de quem chega, sem teleportar p/ a margem
{const f=field.fish[0],p0=fishPos(world,f,10,[]);
 const p1=fishPos(world,f,10,[{x:p0.x+3,z:p0.z}]);
 a(p1.fleeing&&p1.x<p0.x,'foge p/ longe da ameaça');
 a(Math.hypot(p1.x-p0.x,p1.z-p0.z)<=2.8,'fuga curta (devagar)');
 a(world.depth(p1.x,p1.z)>=.25,'fuga continua na água');
 ok('peixe foge devagar e fica na água')}

// captura do jogador: ataque perto do cardume sacia proporcional ao tamanho
function pescador(k){const W=newW(world,k);const p=W.p[0];
  const f=nearestFish(W,world,field.schools[0].x,field.schools[0].z,60,[]);
  p.x=f.x-Math.sin(0)*0;p.z=f.z;p.r=Math.atan2(f.x-p.x,f.z-p.z)||0;
  // encosta a 3 m do peixe, virado p/ ele
  p.x=f.x-3;p.z=f.z;p.r=Math.PI/2;p.f=40;return{W,p,f}}
for(const k of FISH_EATERS){
  const{W,p}=pescador(k),antes=p.f;
  const ac=p.ac;action(W,p,'atk',env(world));a(p.ac>ac,'ataque disparou');
  const c=playerCatch(W,world,p);
  a(c,'espécie '+k+' capturou');
  a.equal(c.gain,fishGain(c.size));
  a(p.f>antes&&p.f<=antes+c.gain,'fome subiu proporcional: +'+(p.f-antes).toFixed(1));
  a.equal(p.kind,'eat');a.equal(p.fishN,1);
  a(!fishAlive(W,c.id),'peixe comido some do cardume');
  // respawn: volta depois do prazo determinístico
  const volta=W.fish.eaten[c.id];
  a.equal(volta-W.fish.ft,respawnDelay(c.id));
  stepFish(W,world,respawnDelay(c.id)+.1);
  a(fishAlive(W,c.id),'peixe renasceu no cardume');
}
ok('plesio e espino pescam no ataque, fome sobe, cardume repõe');

// quem não pesca não captura; longe/de costas também não
{const{W,p}=pescador(3);a.equal(playerCatch(W,world,p),null,'T-Rex não pesca');
 const q=pescador(8);q.p.x+=80;a.equal(playerCatch(q.W,world,q.p),null,'longe não captura');
 const r=pescador(8);r.p.r+=Math.PI; // 1.11.0: colado (<5 m) morde em qualquer direcao
 for(const f of field.fish)if(f.id!==r.f.id)r.W.fish.eaten[f.id]=1e9; // só ele no lago
 a(catchFish(r.W,world,r.p),'colado de costas captura (alcance generoso)');
 const r2=pescador(8);r2.p.x=r2.f.x-8;r2.p.z=r2.f.z;r2.p.r=-Math.PI/2; // longe e de costas
 for(const f of field.fish)if(f.id!==r2.f.id)r2.W.fish.eaten[f.id]=1e9;
 a.equal(catchFish(r2.W,world,r2.p),null,'longe e de costas nao captura');
 ok('só pescador, ao alcance; colado morde em qualquer direção')}

// selvagem faminto caça peixe sozinho (hook do sim)
{const W=newW(world,0);W.p[0].x=0;W.p[0].z=-20;
 const plesio=W.a.find(x=>x.k==8),s=field.schools[0];
 Object.assign(plesio,{x:s.x+6,z:s.z,hu:90,h:90,fishCd:0});
 let comeu=0;
 for(let t=0;t<60&&!comeu;t+=1/30){sim(W,world,1/30,false,()=>.5);comeu=plesio.fishN||0}
 a(comeu>=1,'plesio selvagem pescou (hu='+Math.round(plesio.hu)+')');
 a(plesio.hu<90,'fome do selvagem caiu');
 ok('plesiossauro selvagem faminto caça peixe')}

// save antigo (sem W.fish) abre e ganha o estado; protocolo continua 10
{const W=newW(world,8);delete W.fish;
 sim(W,world,.1,false,()=>.5);
 a(W.fish&&Number.isFinite(W.fish.ft),'fillFish completou o save antigo');
 a.equal(W.v,VERSION);a.equal(VERSION,14);
 const salvo=JSON.parse(JSON.stringify(W));
 a(salvo.fish&&salvo.fish.eaten!==undefined,'W.fish sobrevive ao save JSON');
 ok('save antigo abre, protocolo 14')}

// sincronização: snapshot leva só {ft,eaten} (pequeno), sem mudar protocolo
{const W=newW(world,8);const{W:_,p}=pescador(8);Object.assign(W.p[0],p);
 playerCatch(W,world,W.p[0]);
 const host=Host({getW:()=>W,join:m=>P(m.k),action:()=>{},maxSpeed:()=>10});
 const snap=JSON.parse(JSON.stringify(host.snapshot()));
 a(snap.w.fish&&Object.keys(snap.w.fish.eaten).length===1,'snapshot leva o peixe comido');
 a(JSON.stringify(snap.w.fish).length<80,'estado de peixes enxuto: '+
   JSON.stringify(snap.w.fish).length+' bytes');
 // convidado reconstrói o mesmo cardume a partir de seed+ft+eaten
 const guestW={fish:snap.w.fish};
 a.equal(field.fish.filter(f=>fishAlive(guestW,f.id)).length,field.fish.length-1);
 ok('multiplayer: host marca, convidado desenha o mesmo cardume')}

// perfis: teto de desenho cresce Baixo<Médio<Alto e cobre o total no Alto
a(FISH_CAP.low<FISH_CAP.med&&FISH_CAP.med<FISH_CAP.high);
a(FISH_CAP.high>=field.fish.length);
ok('tetos por perfil: '+JSON.stringify(FISH_CAP));
// 1.11.0: todo lago tem cardume que o espinossauro alcanca vadeando
// (antes: Lago Espelho/Alto/Garcas/Cratera impossiveis p/ ele)
for(const L of LAKES){
  let okLake=false;
  for(const s of field.schools){
    if(Math.hypot(s.x-L.x,s.z-L.z)>L.r*1.35)continue;
    // ponto vadeavel mais perto do centro do cardume
    let bp=null,bd=1e9;
    for(let x=s.x-45;x<s.x+45;x+=1.5)for(let z=s.z-45;z<s.z+45;z+=1.5){
      if(world.depth(x,z)>2.0||!world.passable(x,z,9))continue;
      const d=Math.hypot(x-s.x,z-s.z);if(d<bd){bd=d;bp=[x,z]}}
    if(!bp)continue;
    // espino filhote parado ali, virado p/ o cardume: pesca em <=60 s de tentativas
    const W=newW(world,6),p=W.p[0];
    p.x=bp[0];p.z=bp[1];p.y=world.H(p.x,p.z);p.r=Math.atan2(s.x-p.x,s.z-p.z);p.f=40;p.g=0;
    for(let t=0;t<60&&!p.fishN;t+=.8){W.fish.ft=t;p.e=100;p.cd=0;
      const ac=p.ac;action(W,p,'atk',env(world));if(p.ac>ac)playerCatch(W,world,p)}
    if(p.fishN>=1){okLake=true;break}
  }
  a(okLake,'espinossauro pesca no '+L.n+' vadeando na margem');
}
ok('cardume de margem alcancavel em todos os lagos (espinossauro)');

// 1.11.0: indicador honesto — fishHint.catchable == morde de verdade;
// superficie e mergulho, filhote e adulto, nos dois pescadores
for(const k of FISH_EATERS)for(const g of[0,100]){
  const W=newW(world,k),p=W.p[0],s=field.schools[0];
  p.x=s.x;p.z=s.z;p.g=g;p.f=40;
  const lvl=world.level(s.x,s.z);
  p.y=k==8?lvl-.55:world.H(p.x,p.z); // superficie / vadeando
  const hint=fishHint(W,world,p);
  a(hint&&hint.near.dist<20,'hint ve cardume k='+k);
  a.equal(hint.catchable,!!fishInRange(W,world,p),'anel verde == alcance real');
  a(hint.catchable,'ao alcance no centro do cardume k='+k+' g='+g);
  const antes=p.f;const c=playerCatch(W,world,p);
  a(c&&p.f>antes,'comeu: fome subiu k='+k+' g='+g);
}
{ // mergulho fundo pega peixe de superficie e vice-versa (vertical generoso)
  const W=newW(world,8),p=W.p[0],s=field.schools[1];
  p.x=s.x;p.z=s.z;p.f=40;const lvl=world.level(s.x,s.z);
  p.y=Math.max(world.H(p.x,p.z)+.45,lvl-3.4); // fundo
  a(fishInRange(W,world,p),'mergulhado alcanca peixe acima');
  p.y=lvl-.55; // superficie sobre cardume fundo
  a(fishInRange(W,world,p),'superficie alcanca peixe abaixo');
}
ok('indicador honesto, superficie/mergulho, filhote/adulto');

// 1.11.0: evento Lago generoso valoriza o peixe; sem evento, ganho normal
{const W=newW(world,8),p=W.p[0],s=field.schools[0];
 p.x=s.x;p.z=s.z;p.y=world.level(s.x,s.z)-.55;p.f=40;W.ev.k='lago';
 const c=playerCatch(W,world,p);
 a(c&&c.gain===Math.round(fishGain(c.size)*1.5),'lago generoso: peixe vale +50%');
 ok('evento Lago generoso valoriza a pesca')}

console.log('\n'+n+' verificações de peixes passaram');
