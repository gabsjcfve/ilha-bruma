// Testes do sistema de áudio (lógica pura + grafo com AudioContext falso).
// Rodar da raiz do jogo: node testes/test-audio.mjs
import assert from 'node:assert';
import {VOICE,surfaceFor,ambientMix,dangerLevel,footstepProfile,MUSIC} from '../js/audio.js';
let n=0;const ok=(c,m)=>{assert(c,m);console.log('ok',++n,m)};
// 6 espécies, vozes distintas
ok(VOICE.length==6,'seis perfis vocais');
ok(new Set(VOICE.map(v=>v.f)).size==6,'frequência base distinta por espécie');
ok(VOICE[3].f<VOICE[0].f/4,'T-Rex muito mais grave que o raptor');
ok(VOICE[5].dur>VOICE[0].dur*3,'Apatossauro vocaliza por mais tempo');
// superfícies de passo
ok(surfaceFor('beach',0)=='areia','praia = areia');
ok(surfaceFor('swamp',0)=='lama','pântano = lama');
ok(surfaceFor('cave',0)=='caverna','caverna = pedra com eco');
ok(surfaceFor('jungle',0)=='vegetacao','mata = vegetação');
ok(surfaceFor('plain',.5)=='agua','água rasa vence o bioma');
ok(surfaceFor('mountain',0,.8)=='pedra','encosta íngreme = pedra');
// mistura ambiente reage a bioma/horário/clima
const dia=ambientMix({biome:'jungle',day:1,rain:0,wind:.3});
const noite=ambientMix({biome:'jungle',day:0,rain:0,wind:.3});
ok(dia.passaros>0&&noite.passaros==0,'pássaros de dia, silêncio à noite');
ok(noite.insetos>dia.insetos,'insetos dominam a noite');
ok(ambientMix({biome:'swamp',day:0}).sapos>0,'sapos no pântano à noite');
ok(ambientMix({biome:'clearing',rain:1}).chuva==1,'chuva cheia na tempestade');
ok(ambientMix({biome:'cave',cave:1,rain:1}).chuva==0,'dentro da caverna não se ouve a chuva');
ok(ambientMix({biome:'cave',cave:1}).caverna==1,'camada de caverna ativa');
ok(ambientMix({falls:1}).cachoeira==1,'cachoeira perto = camada cheia');
for(const m of[dia,noite])for(const v of Object.values(m))assert(v>=0&&v<=1.01,'camadas entre 0 e 1');
ok(true,'todas as camadas entre 0 e 1');

// Fase 5: perigo para a música
const me0={x:0,z:0};
ok(dangerLevel([['a0',{k:3,x:15,z:0,h:100,s:'Chasing'}]],me0)>.6,'T-Rex caçando perto = perigo alto');
ok(dangerLevel([['a0',{k:3,x:200,z:0,h:100,s:'Chasing'}]],me0)==0,'predador longe não tensiona');
ok(dangerLevel([['a0',{k:1,x:10,z:0,h:100,s:'Grazing'}]],me0)==0,'herbívoro pastando não é perigo');
ok(dangerLevel([['a0',{k:2,x:12,z:0,h:100,s:'Attacking',to:{x:1,z:0}}]],me0)>.8,'herbívoro atacando em mim = perigo');
ok(dangerLevel([['a0',{k:0,x:60,z:0,h:100,s:'Stalking',to:{x:0,z:0}}]],me0)>.5,'raptor me mirando de longe já tensiona');
ok(dangerLevel([['a0',{k:3,x:10,z:0,h:0,s:'Chasing'}]],me0)==0,'predador morto não conta');
ok(dangerLevel([],me0)==0&&dangerLevel(null,me0)==0,'sem animais = sem perigo');
// Fase 5: passos por superfície e peso
const sup=['agua','lama','areia','vegetacao','caverna','pedra','terra'];
ok(new Set(sup.map(x=>footstepProfile(x,4,2).f)).size==7,'cada superfície tem frequência própria');
ok(footstepProfile('terra',11,3).f<footstepProfile('terra',3,3).f,'gigante pisa mais grave que filhote');
ok(footstepProfile('terra',11,8).peak>footstepProfile('terra',3,2).peak,'correndo e pesado = passo mais forte');
ok(footstepProfile('caverna',4,2).verb>0,'passo na caverna tem eco');
ok(footstepProfile('agua',4,2).splash&&footstepProfile('lama',4,2).splash,'água e lama respingam');
// Fase 5: música
ok(MUSIC.scale.length>=5&&MUSIC.chords.length==4,'escala pentatônica e 4 acordes');
ok(MUSIC.pulse(1)<MUSIC.pulse(0),'pulso de tensão acelera com o perigo');
ok(ambientMix({biome:'jungle',day:0}).corujas>0,'corujas na mata à noite');
ok(ambientMix({biome:'jungle',day:1}).corujas==0,'sem coruja de dia');

// grafo de áudio com contexto falso: buses, panner, convolver, sem estourar
const nodes=[];
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){}});
const node=kind=>{const o={kind,connect(d){return d},start(){},stop(){},gain:param(),frequency:param(),Q:param(),
 type:'',buffer:null,loop:false,panningModel:'',distanceModel:'',refDistance:0,maxDistance:0,rolloffFactor:0,
 positionX:param(),positionY:param(),positionZ:param(),threshold:param(),ratio:param(),attack:param(),release:param(),knee:param()};nodes.push(o);return o};
globalThis.AudioContext=class{constructor(){this.sampleRate=44100;this.currentTime=0;this.state='running';
 this.destination=node('destination');this.listener={positionX:param(),positionY:param(),positionZ:param(),
 forwardX:param(),forwardY:param(),forwardZ:param(),upX:param(),upY:param(),upZ:param()}}
 createGain(){return node('gain')}createOscillator(){return node('osc')}createBufferSource(){return node('src')}
 createBiquadFilter(){return node('filter')}createPanner(){return node('panner')}
 createConvolver(){return node('convolver')}createDynamicsCompressor(){return node('comp')}
 createBuffer(c,len){return{getChannelData:()=>new Float32Array(len)}}};
const audio=await import('../js/audio.js');
audio.initAudio(new AudioContext());
ok(nodes.some(x=>x.kind=='comp'),'compressor no master (headroom)');
ok(nodes.some(x=>x.kind=='convolver'),'reverberação de caverna criada');
const world={H:()=>0,depth:()=>0,biome:()=>'jungle',caveAt:()=>null,slope:()=>0,nearby:()=>[]};
const me={x:0,z:0};
for(let k=0;k<6;k++)for(const kind of['curta','longa','alerta','dor','ameaca','chamada','respiracao','comer','descanso'])
 audio.voice(k,kind,{x:10,z:5},me,.5);
ok(nodes.some(x=>x.kind=='panner'),'vocalizações usam áudio posicional (PannerNode)');
const before=nodes.length;
audio.sfx(.016,[['p0',{k:3,x:0,z:0,h:100,ac:0,call:0,act:0},11],
 ['a0',{k:0,x:20,z:0,h:40,ac:1,act:0,s:'Chasing'},4.5]],me,0,world,20,
 {biome:'jungle',day:.8,rain:.4,wind:.6,bolt:1});
audio.sfx(.016,[['p0',{k:3,x:3,z:0,h:100,ac:0,call:1,act:0},11],
 ['a0',{k:0,x:21,z:0,h:0,ac:2,act:0,s:'Dead'},4.5]],me,0,world,20,
 {biome:'jungle',day:.8,rain:.4,wind:.6,bolt:2});
ok(nodes.length>before,'eventos (passo, mordida, chamada, morte, trovão) geram nós sem erro');
const before2=nodes.length;
for(let i=0;i<40;i++)audio.sfx(.25,[['p0',{k:0,x:0,z:0,h:i<20?100:80,ac:0,call:0,act:0,jc:i<5?0:1,jump:i>=5&&i<8?.5:0},4.5],
 ['a1',{k:3,x:14,z:0,h:200,ac:0,act:0,s:'Chasing',to:{x:0,z:0}},11]],me,0,world,90,
 {biome:'jungle',day:.8,rain:0,wind:.3,bolt:2,meId:'p0'});
ok(nodes.length>before2+20,'música/perigo, pulo, pouso e dano em mim geram nós sem erro');
audio.uiSound('ok');audio.setVolumes();
ok(true,'som de interface e volumes independentes aplicam sem erro');
console.log('áudio ok —',n,'verificações');
