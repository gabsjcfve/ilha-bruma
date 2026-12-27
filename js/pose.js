export const SPECIES=['Velociraptor','Parasaurolophus','Triceratops','Trex','Stegosaurus','Apatosaurus'];
export const CLIPS=['Idle','Walk','Run','Attack','Death','Jump'];
export const clipFor=(names,s)=>names.find(n=>n.endsWith('_'+s));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// duração do crossfade por par de estados (s): ataque/pulo entram rápido,
// parar e morrer são suaves; locomover troca sem corte seco
export function fadeTime(from,to){
if(from==to)return 0;
if(to=='Death')return .5;
if(to=='Attack'||to=='Attack2'||to=='Jump')return .14;
if(from=='Attack'||from=='Attack2'||from=='Jump')return .22;
if(to=='Idle')return .38;
if(from=='Idle')return .3;
return .32} // Walk<->Run
// pés sem deslizar: o clipe avança na razão velocidade real / distância por ciclo.
// stride = comprimento visual × fator (passada por ciclo); usa a duração real do clipe.
export function strideScale(speed,visualLen,clip,duration){
if(!(speed>0&&visualLen>0&&duration>0))return 1;
const stride=visualLen*(clip=='Run'?1.9:1.15);
return clamp(speed*duration/stride,.55,clip=='Run'?2.4:2.2)}
// inclinação na curva: proporcional ao giro e à velocidade, com teto por tamanho
export const bankAngle=(angVel,speed,visualLen=5)=>(clamp(-angVel*Math.min(speed,14)*.032,-.3,.3)*clamp(7/Math.max(visualLen,2),.45,1)||0);
// pulo: arco parabólico visual (a posição no chão segue a simulação; não atravessa terreno)
export const jumpDuration=len=>clamp(.62+len*.035,.68,1.05);
export const jumpHeight=(len,scale=1)=>clamp(len*scale*.34,.35,2.4);
export function jumpArc(remaining,len,scale=1){
const d=jumpDuration(len);if(!(remaining>0))return 0;
const t=clamp(1-remaining/d,0,1);return 4*t*(1-t)*jumpHeight(len,scale)}
// clip = animação do pacote; fx = efeito feito por código
export function pose(e,moving){
if(e.h<=0)return{clip:'Death',once:true};
if(e.jump>0)return{clip:'Jump',once:true,key:e.jc||0};
if(e.act>0&&e.kind=='atk')return{clip:'Attack',once:true,key:e.ac};
const fx=e.hurt>0?'hurt':e.act>0&&e.kind=='eat'?'eat':e.act>0&&e.kind=='drink'?'drink':e.rest?'lie':'';
return{clip:moving&&!e.rest?(e.run?'Run':'Walk'):'Idle',fx}}
