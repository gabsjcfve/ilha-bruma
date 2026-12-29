export const SPECIES=['Velociraptor','Parasaurolophus','Triceratops','Trex','Stegosaurus','Apatosaurus','Spinosaurus','Pterodactyl','Plesiosaur'];
export const CLIPS=['Idle','Walk','Run','Attack','Death','Jump'];
export const clipFor=(names,s)=>names.find(n=>n.endsWith('_'+s));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// duração do crossfade por par de estados (s): ataque/pulo entram rápido,
// parar correndo derrapa suave, morrer é o mais lento; locomover sem corte
export function fadeTime(from,to){
if(from==to)return 0;
if(to=='Death')return .55;
if(to=='Attack'||to=='Attack2')return .12;
if(to=='Jump')return .16;
if(from=='Attack'||from=='Attack2')return .2;
if(from=='Jump')return .18;
if(from=='Run'&&to=='Idle')return .45;
if(to=='Idle')return .34;
if(from=='Idle'&&to=='Run')return .26;
if(from=='Idle')return .3;
return .3} // Walk<->Run
// Pés sem deslizar, medido nos FBX (melhorias-2 item 4): distância que o
// corpo anda por ciclo completo do clipe, como fração do comprimento visual.
// Medição: velocidade horizontal do pé traseiro na fase de apoio (mediana,
// 240 amostras/clipe) × duração do clipe, no tamanho adulto de cada espécie.
//   espécie        Walk dist/ciclo  Run dist/ciclo   (m, adulto)
//   Velociraptor        4,12             3,48
//   Parassauro          3,52             5,85
//   Tricerátopo         4,37             5,46
//   T-Rex               6,79            11,20
//   Estegossauro        4,26             5,33
//   Apatossauro         7,17             8,62
// O fator genérico antigo (1,15/1,9 × comprimento) era 1,3–3,2× maior que o
// real: a perna girava devagar demais e o pé deslizava para a frente.
export const STRIDE=[{w:.92,r:.77},{w:.50,r:.84},{w:.58,r:.73},{w:.62,r:1.02},{w:.53,r:.67},{w:.36,r:.43},{w:.27,r:.57},{w:.5,r:.7},{w:.45,r:.65}]; // novos: passada/batida/remada autorais
export const strideFactor=(k,clip)=>STRIDE[k]?.[clip=='Run'?'r':'w']??(clip=='Run'?.8:.6);
// timeScale = velocidade real / velocidade autoral do clipe na escala atual.
// Tetos altos o bastante para não saturar no filhote (rápido p/ o tamanho),
// baixos o bastante para a perna não virar borrão.
export function strideScale(speed,visualLen,clip,duration,k){
if(!(speed>0&&visualLen>0&&duration>0))return 1;
const stride=visualLen*strideFactor(k,clip);
return clamp(speed*duration/stride,.5,clip=='Run'?3.2:3)}
// Marcha pela velocidade real, não só pela bandeira "correr": a velocidade de
// andar do jogo é 2–5× a velocidade autoral do Walk, então sem trocar de
// marcha o pé desliza ou a perna gira frenética. Troca quando o Walk passaria
// de ~2,2× a velocidade autoral; histerese p/ não oscilar na fronteira.
export function gaitFor(speed,visualLen,k,walkDur,prev,runFlag){
if(!(speed>0&&visualLen>0&&walkDur>0))return prev=='Run'?'Run':'Walk';
const authWalk=visualLen*strideFactor(k,'Walk')/walkDur; // m/s autoral do Walk
// com a bandeira "correr" (jogador/IA) a troca vem antes: o T-Rex autoral já
// anda rápido e sem isso ele "correria" no clipe Walk acelerado
const up=authWalk*(runFlag?1.35:2.2),down=authWalk*(runFlag?1.15:1.7);
return prev=='Run'?(speed<down?'Walk':'Run'):(speed>up?'Run':'Walk')}
// inclinação na curva: proporcional ao giro e à velocidade, teto por tamanho
// (gigante inclina pouco e devagar; filhote inclina mais)
export const bankAngle=(angVel,speed,visualLen=5)=>(clamp(-angVel*Math.min(speed,14)*.03,-.28,.28)*clamp(7/Math.max(visualLen,2),.4,1)||0);
// pulo: arco visual (a posição no chão segue a simulação; não atravessa
// terreno). Seno elevado: sai e pousa devagar (antecipação/pouso), pico igual.
export const jumpDuration=len=>clamp(.62+len*.035,.68,1.05);
export const jumpHeight=(len,scale=1)=>clamp(len*scale*.34,.35,2.4);
export const jumpPhase=(remaining,len)=>clamp(1-remaining/jumpDuration(len),0,1);
// quanto da elevacao anti-penetracao aplicar: no Idle/Ataque ela levanta o
// corpo inteiro e os pes flutuam (medido: ate 0,5 m no ataque dos bipedes);
// locomocao/morte/pulo mantem integral p/ nao enterrar no chao
export const liftScaleFor=n=>n=='Idle'?.55:n=='Attack'||n=='Attack2'?.65:1;
export function jumpArc(remaining,len,scale=1){
if(!(remaining>0))return 0;
return Math.pow(Math.sin(Math.PI*jumpPhase(remaining,len)),1.25)*jumpHeight(len,scale)}
// agachamento do pulo: comprime no arranque (primeiros 14%) e no pouso
// (últimos 12% + resíduo pós-pouso tratado em models.js); 1 = sem compressão
export function jumpSquash(phase){
if(phase<=0||phase>=1)return 1;
const crouch=phase<.14?Math.sin(phase/.14*Math.PI)*.09:0;
const land=phase>.88?Math.sin((phase-.88)/.12*Math.PI)*.07:0;
return 1-crouch-land}
// impacto da mordida/dano: hitstop só visual e local (congela o mixer do
// bicho por milissegundos; simulação, rede e input não param). Bicho grande
// segura um pouco mais; teto curto p/ nunca parecer travamento.
export const hitstopFor=(visualLen,hit)=>hit?clamp(.045+visualLen*.006,.05,.1):0;
// recuo ao apanhar: fração do comprimento visual, pequeno apanha mais
export const recoilFor=visualLen=>clamp(.16/Math.max(visualLen,1.5),.035,.11);
// clip = animação do pacote; fx = efeito feito por código
export function pose(e,moving){
if(e.h<=0)return{clip:'Death',once:true};
if(e.jump>0)return{clip:'Jump',once:true,key:e.jc||0};
if(e.act>0&&e.kind=='atk')return{clip:'Attack',once:true,key:e.ac};
const fx=e.hurt>0?'hurt':e.act>0&&e.kind=='eat'?'eat':e.act>0&&e.kind=='drink'?'drink':e.rest?'lie':'';
return{clip:e.air?'Run':moving&&!e.rest?(e.run?'Run':'Walk'):'Idle',fx}} // voando: batida de asas mesmo planando
// velocidade pelo ALVO (e não pelo resíduo da interpolação): pacotes de rede
// chegam a cada ~80 ms e faziam a passada acelerar e frear entre eles
export function trackSpeed(s,x,z,dt){
if(s.x===undefined){s.x=x;s.z=z;s.age=0;s.v=0;return 0}
s.age+=dt;const d=Math.hypot(x-s.x,z-s.z);
if(d>1e-4){s.v=d>8?0:d/Math.max(s.age,1e-3);s.x=x;s.z=z;s.age=0}else if(s.age>.2)s.v=0;
return s.v}
// fase do clipe seguidor que casa com a do líder (mesma pata no mesmo ponto)
export const syncPhase=(phase,from,to)=>(((phase-from+to)%1)+1)%1;
