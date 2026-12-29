// Saves no navegador, sem DOM (testável no Node).
// Solo: chave própria, sem prazo. Sala multiplayer: chave antiga, vale 6 h.
// Antes os dois dividiam a mesma chave, e o solo expirava junto com a sala.
import {fresh} from './net.js';
export const ROOM='bruma-sala4',SOLO='bruma-solo',SOLO_MAP='bruma-mapa-SOLO';
const parse=s=>{try{return JSON.parse(s)}catch{return null}};
const sound=v=>!!v?.W&&v.W.seed!==undefined&&!!v.W.p?.[0]&&Array.isArray(v.W.a)&&Array.isArray(v.W.b);
// leva um solo gravado na chave antiga para a chave nova (mesmo "expirado")
export function migrate(st){const v=parse(st[ROOM]);if(v?.code!='SOLO')return;
if(!st[SOLO]&&sound(v))st[SOLO]=st[ROOM];delete st[ROOM]}
export function loadSolo(st){try{migrate(st);const v=parse(st[SOLO]);return sound(v)?v:null}catch{return null}}
export function loadRoom(st,now){try{migrate(st);const v=parse(st[ROOM]);if(v&&sound(v)&&fresh(v,now))return v;if(v)delete st[ROOM]}catch{}return null}
export function write(st,solo,data){try{st[solo?SOLO:ROOM]=JSON.stringify(data);return true}catch{return false}}
export function eraseSolo(st){try{delete st[SOLO];delete st[SOLO_MAP]}catch{}}
