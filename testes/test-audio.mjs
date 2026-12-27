// Testes do sistema de áudio (lógica pura + grafo com AudioContext falso).
// Rodar da raiz do jogo: node testes/test-audio.mjs
import assert from 'node:assert';
import {VOICE,surfaceFor,ambientMix} from '../js/audio.js';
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
// grafo de áudio com contexto falso: buses, panner, convolver, sem estourar
const nodes=[];
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
const node=kind=>{const o={kind,connect(d){return d},start(){},stop(){},gain:param(),frequency:param(),Q:param(),
 type:'',buffer:null,loop:false,panningModel:'',distanceModel:'',refDistance:0,maxDistance:0,rolloffFactor:0,
 positionX:param(),positionY:param(),positionZ:param(),threshold:param(),ratio:param()};nodes.push(o);return o};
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
audio.uiSound('ok');audio.setVolumes();
ok(true,'som de interface e volumes independentes aplicam sem erro');
console.log('áudio ok —',n,'verificações');
