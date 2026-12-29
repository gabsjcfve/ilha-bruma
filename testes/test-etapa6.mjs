// Etapa 6 — crescimento/sobrevivência + pterodáctilo pescando.
// Estágios distintos, habilidade por espécie c/ recarga, estatísticas/
// histórico/cor, filhote jogável ao lado do adulto, save antigo intacto,
// protocolo 13 (ação 'abil' nova) testado dos dois lados.
import a from 'node:assert/strict';
import {createWorld,SEED} from '../js/world.js';
import {fishField,nearestFish,fishHint,fishInRange,playerCatch,FISH_EATERS} from '../js/fish.js';
import {newW,sim,env,VERSION} from '../js/sim.js';
import {P,action,SP} from '../js/rules.js';
import {Host,Guest,ACTIONS} from '../js/net.js';
import {normalize} from '../js/save.js';
import {stageScale,stagePower,stageResist,abilityState,fillGrowth,
  ABILITIES,TINTS,STAGE_LOOK} from '../js/growth.js';
import {needs,wound,stage} from '../js/survival.js';
import {hit} from '../js/ai.js';
let n=0;const ok=s=>console.log('ok',++n,s);
const world=createWorld(SEED),field=fishField(world);

// estágios claramente diferentes: tamanho, força, resistência, aparência
a(stageScale(0)<.4&&stageScale(25)>.5&&stageScale(50)>.8&&stageScale(100)>1.05,
  'escala filhote→ancião: '+[0,25,50,75,100].map(g=>stageScale(g).toFixed(2)).join('/'));
a(stageScale(0)*20<stageScale(100)*20*.4,'filhote de apato bem menor que adulto na tela');
a(stagePower(0)<stagePower(50)&&stagePower(50)<stagePower(100),'força cresce com estágio');
a(stageResist(0)>1&&stageResist(100)<.8,'resistência cresce com estágio');
a.equal(STAGE_LOOK.length,4);a(STAGE_LOOK[0].light>0&&STAGE_LOOK[3].sat<-.15,
  'filhote claro, ancião acinzentado');
a.equal(TINTS.length,3);a(TINTS.every(t=>Math.abs(t.light)<=.05),'cores dentro do natural');
ok('4 estágios distintos em tamanho/força/resistência/aparência');

// pterodáctilo pesca: rasante sobre o cardume, anel verde honesto, fome sobe
a(FISH_EATERS.includes(7),'ptero é pescador');
{const W=newW(world,7),p=W.p[0],s=field.schools[0],lvl=world.level(s.x,s.z);
 p.x=s.x;p.z=s.z;p.r=0;p.f=40;p.air=1;p.y=lvl+1.6; // rasante
 const hint=fishHint(W,world,p);
 a(hint&&hint.fly,'hint sabe que é o voador');
 a(hint.catchable&&fishInRange(W,world,p),'anel verde no rasante == alcance real');
 const antes=p.f;const ac=p.ac;action(W,p,'atk',env(world));
 a(p.ac>ac,'ataque disparou voando');
 const c=playerCatch(W,world,p);
 a(c&&p.f>antes,'fisgou voando: fome +'+(p.f-antes).toFixed(1));
 a.equal(p.stats.fish,1,'estatística contou o peixe');
 // alto demais: anel não promete, hint manda descer
 const W2=newW(world,7),q=W2.p[0];
 q.x=s.x;q.z=s.z;q.air=1;q.y=lvl+14;q.f=40;
 const h2=fishHint(W2,world,q);
 a(h2&&!h2.catchable&&h2.above>10,'alto demais não promete peixe');
 a.equal(playerCatch(W2,world,q),null,'alto demais não captura');
 // pousado na margem também pesca
 const W3=newW(world,7),r=W3.p[0];
 const f=nearestFish(W3,world,s.x,s.z,60,[]);
 r.x=f.x-3;r.z=f.z;r.r=Math.PI/2;r.air=0;r.y=world.H(r.x,r.z);r.f=40;
 a(playerCatch(W3,world,r),'pousado na margem pesca');
 ok('pterodáctilo pesca rasante e pousado; alto não promete')}

// selvagem voador faminto desce e pesca sozinho
{const W=newW(world,0);W.p[0].x=0;W.p[0].z=-20;
 const ptero=W.a.find(x=>x.k==7),s=field.schools[0];
 Object.assign(ptero,{x:s.x+8,z:s.z,y:world.level(s.x,s.z)+5,air:1,hu:92,h:35,fishCd:0,s:'Wander',tk:0});
 let comeu=0;
 for(let t=0;t<90&&!comeu;t+=1/30){sim(W,world,1/30,false,()=>.5);comeu=ptero.fishN||0}
 a(comeu>=1,'ptero selvagem pescou (hu='+Math.round(ptero.hu)+')');
 ok('pterodáctilo selvagem faminto pesca')}

// habilidade: bloqueada no filhote, desbloqueia no Jovem, recarga e custo
for(let k=0;k<9;k++){
  const W=newW(world,k),p=W.p[0];fillGrowth(p);
  p.g=10;p.e=100;action(W,p,'abil',env(world));
  a.equal(p.abSeq||0,0,SP[k].n+' filhote não usa habilidade');
  a(!abilityState(p).unlocked&&abilityState(p).falta==15,'falta p/ desbloquear');
  p.g=30;p.e=100;const e0=p.e;
  // alvo na frente p/ habilidades de dano
  const t=W.a[0];Object.assign(t,{x:p.x+Math.sin(p.r)*4,z:p.z+Math.cos(p.r)*4,h:200,m:50});
  const h0=t.h;action(W,p,'abil',env(world));
  a.equal(p.abSeq,1,SP[k].n+' usou '+ABILITIES[k].n);
  a(p.abCd>0,'recarga começou: '+p.abCd.toFixed(0)+'s');
  a(p.e<e0||k==0||k==7,'custo de fôlego cobrado');
  a.equal(p.stats.abil,1,'estatística da habilidade');
  action(W,p,'abil',env(world));
  a.equal(p.abSeq,1,'recarga impede repetir');
  if([2,3,4,6,8].includes(k))a(t.h<h0,SP[k].n+' habilidade causou dano');
  // ancião: nível 3, recarga menor
  p.g=80;p.abCd=0;p.e=100;const st=abilityState(p);
  a.equal(st.level,3);a(st.cdMax<ABILITIES[k].cd,'ancião recarrega mais rápido');
}
ok('9 habilidades: desbloqueio, custo, recarga, níveis');

// efeitos específicos: escudo do apato, alerta do para, recon do ptero
{const W=newW(world,5),p=W.p[0];p.g=60;p.e=100;action(W,p,'abil',env(world));
 a(p.shieldT>10,'apato com pele dura');
 const W2=newW(world,1),q=W2.p[0];q.g=60;q.e=100;
 const herb=W2.a.find(x=>x.k==4);Object.assign(herb,{x:q.x+10,z:q.z,h:90});
 action(W2,q,'abil',env(world));
 a(q.revealT>0&&herb.s=='Fleeing','para alertou: herbívoro fugiu');
 const W3=newW(world,7),r=W3.p[0];r.g=60;r.e=50;r.air=1;
 action(W3,r,'abil',env(world));
 a(r.revealT>0&&r.e>50,'ptero reconheceu e recuperou fôlego');
 const W4=newW(world,8),u=W4.p[0];u.g=60;u.e=100;u.br=20;
 action(W4,u,'abil',env(world));
 a(u.br==100&&u.huntT>0,'plesio mergulho/caça: fôlego cheio');
 ok('efeitos por espécie conferidos')}

// filhote ao lado do adulto: protegido, gasta menos, cresce mais rápido
{const mk=buddy=>{const p=P(0);fillGrowth(p);p.g=5;p.f=p.w=90;p.h=90;p.buddy=buddy?1:0;
   for(let t=0;t<600;t++)needs(p,1,{time:.5,buddy:!!buddy});return p};
 const solo=mk(false),junto=mk(true);
 a(junto.g>solo.g,'cresce mais rápido junto: '+junto.g.toFixed(1)+' vs '+solo.g.toFixed(1));
 a(junto.f>=solo.f,'gasta menos junto do companheiro');
 const alvo=P(0);alvo.g=5;alvo.h=100;alvo.buddy=1;
 const pred={k:3,x:alvo.x+2,z:alvo.z,alfa:0,ac:0};
 hit(pred,alvo,()=>0);
 const alvo2=P(0);alvo2.g=5;alvo2.h=100;alvo2.buddy=0;
 hit({...pred,ac:0},alvo2,()=>0);
 a(alvo.h>alvo2.h,'filhote protegido apanha menos: '+alvo.h.toFixed(0)+' vs '+alvo2.h.toFixed(0));
 ok('multiplayer: filhote jogável ao lado do adulto')}

// ferimento/descanso sem obrigação: descanso cura, sangramento estanca
{const p=P(0);p.g=50;p.f=p.w=90;p.h=70;p.inj={leg:60,body:0,head:0};p.bl=30;p.rest=1;
 for(let t=0;t<180;t++)needs(p,1,{time:.5});
 a(p.bl==0&&p.inj.leg<25,'descansando curou: perna '+p.inj.leg.toFixed(0));
 const q=P(0);q.g=50;q.f=q.w=90;q.h=70;q.bl=20;q.rest=0;
 for(let t=0;t<120;t++)needs(q,1,{time:.5});
 a(q.bl==0,'sem descansar o sangramento também estanca');
 ok('ferimento/descanso revisados sem obrigação')}

// estatísticas/histórico acumulam no sim; save antigo mantém crescimento
{const W=newW(world,7),p=W.p[0];p.g=63;p.x=10;p.z=10;
 for(let t=0;t<120;t++){p.x+=.2;sim(W,world,.5,false,()=>.5)}
 a(p.stats.time>50&&p.stats.dist>5,'tempo/distância contados');
 const salvo=JSON.parse(JSON.stringify({W,names:['A','B']}));
 delete salvo.W.p[0].stats;delete salvo.W.p[0].hist;delete salvo.W.p[0].tint;
 const v=normalize(salvo);
 a(v&&v.W.p[0].g>=63,'save antigo manteve crescimento: '+v.W.p[0].g.toFixed(0));
 a(v.W.p[0].stats&&Array.isArray(v.W.p[0].hist),'stats/hist ganharam padrão');
 a(v.W.p[0].tint>=0&&v.W.p[0].tint<=2,'cor natural com padrão');
 ok('estatísticas/histórico + save antigo intacto')}

// protocolo 13: convidado usa habilidade pelo host; snapshot leva o estado
a.equal(VERSION,13);a(ACTIONS.includes('abil'),'ação abil no protocolo');
{const W=newW(world,3);W.p[1]=P(3);const q=W.p[1];
 q.g=60;q.e=100;q.x=W.p[0].x+20;q.z=W.p[0].z;
 const host=Host({getW:()=>W,join:m=>P(m.k),action:(p,a)=>action(W,p,a,env(world)),maxSpeed:()=>20});
 const guest=Guest();guest.act('abil');
 host.receive(guest.pending(),()=>{});
 a.equal(q.abSeq,1,'habilidade do convidado executou no host');
 const snap=JSON.parse(JSON.stringify(host.snapshot()));
 a.equal(snap.w.v,13);a.equal(snap.w.p[1].abSeq,1,'snapshot leva habilidade');
 a(snap.w.a[0].sc!==undefined,'snapshot leva escala do filhote selvagem');
 ok('protocolo 13 dos dois lados')}
console.log('ETAPA6 OK',n,'verificações');
