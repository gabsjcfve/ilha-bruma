// 2.7.0: transporte online refeito do zero — relay por WebSocket seguro
// (WSS porta 443), SEM P2P/ICE/TURN/NAT. O WebRTC direto nao conectava
// nos aparelhos do Gabriel em nenhuma rede (Wi-Fi, dados, mesma rede ou
// outra). Agora todo mundo abre uma conexao de saida p/ um broker MQTT
// publico sobre WSS — igual abrir um site HTTPS — e o broker retransmite.
// Anfitriao continua autoritativo: convidados mandam comandos (topico
// "up"), anfitriao manda o estado (topico "down").
//
// Brokers publicos gratuitos (sem chave/cartao), testados com conexao
// real em 30/12/2026: EMQX global e EMQX CN responderam; HiveMQ,
// Mosquitto e Eclipse nao responderam do ambiente de teste. O anfitriao
// fica nos DOIS brokers ao mesmo tempo; o convidado usa um e troca
// sozinho se nao entrar. Limite honesto: broker publico nao tem SLA e
// quem souber o topico pode ler — por isso o topico e o hash SHA-256 do
// codigo da sala (nao da p/ adivinhar/enumerar topicos) e toda mensagem
// e validada (versao, tipo, tamanho, formato) antes de ser aplicada.
// Cliente MQTT 3.1.1 minimo proprio (sem biblioteca nova): CONNECT,
// SUBSCRIBE, PUBLISH QoS0/QoS1, PUBACK, PINGREQ.
export const BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker-cn.emqx.io:8084/mqtt'];
export const MAX_PAYLOAD=65536;
const TYPES=['oi','ok','s','i','a','ping','pong','cheio','fim','tchau'];
// ---- codec MQTT (puro, testavel no Node) ----
const encLen=n=>{const o=[];do{let b=n%128;n=(n/128)|0;if(n)b|=128;o.push(b)}while(n);return o};
const encStr=s=>{const b=new TextEncoder().encode(s);return[b.length>>8,b.length&255,...b]};
const pkt=(type,body)=>new Uint8Array([type,...encLen(body.length),...body]);
export const encodeConnect=id=>pkt(0x10,[...encStr('MQTT'),4,0x02,0,30,...encStr(id)]);
export const encodeSubscribe=(topic,pid=1,qos=1)=>pkt(0x82,[pid>>8,pid&255,...encStr(topic),qos]);
export const encodePing=()=>new Uint8Array([0xc0,0]);
export const encodePuback=pid=>new Uint8Array([0x40,2,pid>>8,pid&255]);
export function encodePublish(topic,payload,qos=0,pid=1){
 const head=[...encStr(topic)];if(qos)head.push(pid>>8,pid&255);
 const body=new Uint8Array(head.length+payload.length);body.set(head);body.set(payload,head.length);
 return pkt(0x30|(qos<<1),body)}
// fatia um buffer em pacotes completos; devolve o resto incompleto
export function decodePackets(buf){
 const out=[];let i=0;
 while(i<buf.length){let len=0,mult=1,j=i+1,ok=true;
  while(true){if(j>=buf.length){ok=false;break}const b=buf[j++];len+=(b&127)*mult;mult*=128;
   if(mult>128*128*128){ok=false;break}if(!(b&128))break}
  if(!ok||buf.length<j+len)break;
  out.push({type:buf[i],body:buf.slice(j,j+len)});i=j+len}
 return{packets:out,rest:buf.slice(i)}}
export function parsePublish(p){ // -> {topic,payload,qos,pid} | null
 if((p.type&0xf0)!==0x30||p.body.length<2)return null;
 const tl=(p.body[0]<<8)|p.body[1];if(p.body.length<2+tl)return null;
 const topic=new TextDecoder().decode(p.body.slice(2,2+tl));
 const qos=(p.type>>1)&3;let off=2+tl,pid=0;
 if(qos){if(p.body.length<off+2)return null;pid=(p.body[off]<<8)|p.body[off+1];off+=2}
 return{topic,payload:p.body.slice(off),qos,pid}}
// ---- envelope: {v,f,to?,d} validado antes de aplicar ----
export function validEnvelope(e,version){
 return !!e&&typeof e==='object'&&e.v===version&&typeof e.f==='string'&&e.f.length>=1&&e.f.length<=80
  &&(e.to===undefined||(typeof e.to==='string'&&e.to.length<=80))
  &&!!e.d&&typeof e.d==='object'&&TYPES.includes(e.d.t)}
// numeros enxutos: coordenada 2 casas, fracao (hora do dia) 5 casas,
// inteiro grande (ep/ack) intacto. Snapshot 8,5 KB -> ~7 KB JSON -> ~1,2 KB deflate
export function slimNumbers(o){
 if(typeof o==='number'){if(!Number.isFinite(o))return 0;
  if(Number.isInteger(o))return o;
  return Math.abs(o)<1?Math.round(o*1e5)/1e5:Math.round(o*100)/100}
 if(Array.isArray(o))return o.map(slimNumbers);
 if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=slimNumbers(o[k]);return r}
 return o}
// empacota: byte 1 = deflate (CompressionStream), 0 = JSON puro (fallback)
export async function packMessage(env){
 const json=new TextEncoder().encode(JSON.stringify(slimNumbers(env)));
 if(json.length<700||typeof CompressionStream==='undefined')return{bytes:prepend(0,json),compressed:false};
 try{const cs=new CompressionStream('deflate');
  const buf=await new Response(new Blob([json]).stream().pipeThrough(cs)).arrayBuffer();
  return{bytes:prepend(1,new Uint8Array(buf)),compressed:true}}
 catch{return{bytes:prepend(0,json),compressed:false}}}
const prepend=(b,arr)=>{const o=new Uint8Array(arr.length+1);o[0]=b;o.set(arr,1);return o};
export async function unpackMessage(bytes){
 if(!bytes||bytes.length<2||bytes.length>MAX_PAYLOAD)return null;
 try{let json;
  if(bytes[0]===1){if(typeof DecompressionStream==='undefined')return null;
   const ds=new DecompressionStream('deflate');
   json=new Uint8Array(await new Response(new Blob([bytes.slice(1)]).stream().pipeThrough(ds)).arrayBuffer());
   if(json.length>MAX_PAYLOAD*4)return null}
  else if(bytes[0]===0)json=bytes.slice(1);
  else return null;
  return JSON.parse(new TextDecoder().decode(json))}catch{return null}}
// topico nao adivinhavel: hash do codigo (o codigo em si nunca vai no topico)
export async function roomTopic(code){
 try{const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ilhabruma-relay-v3:'+code));
  return 'ib3/'+[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,40)}
 catch{let x=0;for(const c of code)x=(x*31+c.charCodeAt(0))>>>0;return 'ib3/f'+x.toString(16)+code.length}}
// ---- cliente relay com reconexao automatica ----
export class Relay{
 constructor(url,{clientId,onMessage,onOpen,onClose}={}){
  this.url=url;this.id=clientId;this.onMessage=onMessage;this.onOpen=onOpen;this.onClose=onClose;
  this.ws=null;this.open=false;this.dead=false;this.subs=new Set();this.pid=1;this.tries=0;
  this.buf=new Uint8Array(0);this.pingT=null;this.retryT=null}
 connect(){if(this.dead)return;clearTimeout(this.retryT);
  let ws;try{ws=new WebSocket(this.url,'mqtt')}catch{return this._retry()}
  this.ws=ws;ws.binaryType='arraybuffer';this.buf=new Uint8Array(0);
  const giveUp=setTimeout(()=>{if(this.ws===ws&&!this.open){try{ws.close()}catch{}}},12000);
  ws.onopen=()=>{try{ws.send(encodeConnect(this.id))}catch{}};
  ws.onmessage=e=>{const d=new Uint8Array(e.data);
   const nb=new Uint8Array(this.buf.length+d.length);nb.set(this.buf);nb.set(d,this.buf.length);
   const{packets,rest}=decodePackets(nb);this.buf=rest;
   for(const p of packets){
    if(p.type===0x20){ // CONNACK
     if(p.body[1]!==0){try{ws.close()}catch{};continue}
     clearTimeout(giveUp);this.open=true;this.tries=0;
     for(const t of this.subs)this._send(encodeSubscribe(t,this.pid++&0xffff||1));
     clearInterval(this.pingT);this.pingT=setInterval(()=>this._send(encodePing()),20000);
     this.onOpen?.(this)}
    else if((p.type&0xf0)===0x30){const m=parsePublish(p);if(!m)continue;
     if(m.qos===1)this._send(encodePuback(m.pid));
     if(m.payload.length<=MAX_PAYLOAD)this.onMessage?.(m.topic,m.payload,this)}}};
  ws.onclose=()=>{clearTimeout(giveUp);const was=this.open;this.open=false;clearInterval(this.pingT);
   if(this.ws===ws)this.ws=null;
   if(!this.dead){this.onClose?.(this,was);this._retry()}};
  ws.onerror=()=>{try{ws.close()}catch{}}}
 _retry(){if(this.dead)return;clearTimeout(this.retryT);
  const wait=Math.min(10000,1000*2**Math.min(this.tries++,4));
  this.retryT=setTimeout(()=>this.connect(),wait)}
 _send(bytes){if(this.ws&&this.ws.readyState===1)try{this.ws.send(bytes);return true}catch{}return false}
 subscribe(topic){this.subs.add(topic);
  if(this.open)this._send(encodeSubscribe(topic,this.pid++&0xffff||1))}
 publish(topic,bytes,qos=0){return this.open&&this._send(encodePublish(topic,bytes,qos,this.pid++&0xffff||1))}
 get buffered(){return this.ws?.bufferedAmount||0}
 close(){this.dead=true;clearTimeout(this.retryT);clearInterval(this.pingT);
  try{this.ws?.close()}catch{}this.ws=null;this.open=false}}
