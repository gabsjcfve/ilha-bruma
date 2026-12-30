// 2.7.0 servidor refeito: relay WSS/MQTT sem P2P/ICE/TURN (protocolo 16)
import fs from 'node:fs';import assert from 'node:assert';
import {BROKERS,encodeConnect,encodeSubscribe,encodePublish,decodePackets,parsePublish,
 packMessage,unpackMessage,validEnvelope,slimNumbers,roomTopic,MAX_PAYLOAD} from '../js/relay.js';
import {VERSION} from '../js/sim.js';
assert.equal(VERSION,16,'protocolo 16 (transporte novo)');
assert(BROKERS.length>=2&&BROKERS.every(u=>u.startsWith('wss://')),'2+ brokers WSS (fallback)');
const c=decodePackets(encodeConnect('ib-teste'));assert.equal(c.packets[0].type,0x10);
const sub=decodePackets(encodeSubscribe('ib3/x/up',7));assert.equal(sub.packets[0].type,0x82);
const payload=new TextEncoder().encode('ola ilha');
const p0=parsePublish(decodePackets(encodePublish('ib3/x/down',payload,0)).packets[0]);
assert.equal(p0.topic,'ib3/x/down');assert.equal(new TextDecoder().decode(p0.payload),'ola ilha');
const p1=parsePublish(decodePackets(encodePublish('ib3/x/up',payload,1,42)).packets[0]);
assert.equal(p1.qos,1);assert.equal(p1.pid,42);
const big=encodePublish('t',new Uint8Array(9000).fill(65),0);
const half=decodePackets(big.slice(0,4000));assert.equal(half.packets.length,0,'fatiado espera o resto');
const whole=decodePackets(new Uint8Array([...half.rest,...big.slice(4000)]));
assert.equal(parsePublish(whole.packets[0]).payload.length,9000);
const two=decodePackets(new Uint8Array([...encodePublish('a',payload),...encodePublish('b',payload)]));
assert.equal(two.packets.length,2,'dois pacotes colados separam');
assert(validEnvelope({v:16,f:'tk',d:{t:'oi',k:1}},16));
assert(!validEnvelope({v:15,f:'tk',d:{t:'oi'}},16),'versao antiga fora');
assert(!validEnvelope({v:16,f:'tk',d:{t:'hack'}},16),'tipo desconhecido fora');
assert(!validEnvelope({v:16,f:'',d:{t:'oi'}},16));
assert(!validEnvelope(null,16));assert(!validEnvelope({v:16,f:'tk',d:null},16));
assert.equal(slimNumbers(123.456),123.46);assert.equal(slimNumbers(0.123456),0.12346);
assert.equal(slimNumbers(1798654563792),1798654563792,'ep intacto');
const env={v:16,f:'host',d:{t:'s',w:{a:Array.from({length:31},(_,i)=>({k:i%9,x:i*13.123456,z:-i*7.654321,r:1.23456,h:87.654}))}}};
const packed=await packMessage(env);
const back=await unpackMessage(packed.bytes);
assert.equal(back.d.w.a.length,31);assert.equal(back.d.w.a[3].x,39.37);
assert(packed.bytes.length<JSON.stringify(env).length/2,'comprimiu: '+packed.bytes.length);
assert.equal(await unpackMessage(new Uint8Array(MAX_PAYLOAD+1)),null,'payload gigante fora');
assert.equal(await unpackMessage(new Uint8Array([9,1,2,3])),null,'formato desconhecido fora');
const topic=await roomTopic('ABC234');
assert(topic.startsWith('ib3/')&&!topic.includes('ABC234')&&topic.length>20);
assert.equal(topic,await roomTopic('ABC234'),'mesmo codigo, mesmo topico');
assert.notEqual(topic,await roomTopic('ABC235'));
const g=fs.readFileSync(new URL('../js/game.js',import.meta.url),'utf8');
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const x of ['new Peer','iceServers','iceTransportPolicy','peerjs','turn:','stun:'])
 assert(!g.includes(x)&&!idx.includes(x),'P2P voltou: '+x);
for(const x of ['makeRelay','rotateBroker','sendOi','validEnvelope','roomTopic','pingMs'])
 assert(g.includes(x),'falta '+x);
console.log('test-server OK: relay WSS/MQTT, codec, envelope, compressao, topico-hash, sem P2P');
