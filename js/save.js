// Saves no navegador, sem DOM (testável no Node).
// Solo: chave própria, sem prazo. Sala multiplayer: chave antiga, vale 6 h.
// Antes os dois dividiam a mesma chave, e o solo expirava junto com a sala.
import {fresh} from './net.js';
import {fillGrowth} from './growth.js';
import {fillArsenal} from './arsenal.js';
export const ROOM='bruma-sala4',SOLO='bruma-solo',SOLO_MAP='bruma-mapa-SOLO';
const parse=s=>{try{return JSON.parse(s)}catch{return null}};
const sound=v=>!!v?.W&&v.W.seed!==undefined&&!!v.W.p?.[0]&&Array.isArray(v.W.a)&&Array.isArray(v.W.b);
// etapa2: save antigo ganha campos novos com padrao e numeros saos
const num=(v,d)=>Number.isFinite(v)?v:d;
export function normalize(v){if(!sound(v))return null;const W=v.W;
W.time=num(W.time,.3);W.ev??={k:'',t:0,next:150,id:0,x:0,z:0};
W.fish??={ft:0,eaten:{}};W.wet=num(W.wet,0);W.rain=num(W.rain,0);
while(W.p.length<3)W.p.push(null); // 2.5.1: save de 2 jogadores ganha o 3o slot
for(const p of W.p)if(p){p.x=num(p.x,0);p.z=num(p.z,0);p.r=num(p.r,0);
p.h=num(p.h,100);p.f=num(p.f,80);p.w=num(p.w,80);p.e=Math.max(0,num(p.e,100));
p.g=Math.max(0,Math.min(100,num(p.g,0)));p.qn=p.qn||0;p.qc=p.qc||0;
p.mys??=null;p.visited??=[];p.ach??=[];fillGrowth(p);fillArsenal(p)} // 2.6.0: save antigo ganha arsenal do dinossauro atual // etapa6: stats/hist/cor com padrao, crescimento intacto
v.names??=['Jogador','Companheiro (bot)',''];while(v.names.length<3)v.names.push('');return v}
// leva um solo gravado na chave antiga para a chave nova (mesmo "expirado")
export function migrate(st){const v=parse(st[ROOM]);if(v?.code!='SOLO')return;
if(!st[SOLO]&&sound(v))st[SOLO]=st[ROOM];delete st[ROOM]}
export function loadSolo(st){try{migrate(st);return normalize(parse(st[SOLO]))}catch{return null}}
export function loadRoom(st,now){try{migrate(st);const v=parse(st[ROOM]);if(v&&sound(v)&&fresh(v,now))return normalize(v);if(v)delete st[ROOM]}catch{}return null}
export function write(st,solo,data){try{st[solo?SOLO:ROOM]=JSON.stringify(data);return true}catch{return false}}
export function eraseSolo(st){try{delete st[SOLO];delete st[SOLO_MAP]}catch{}}
