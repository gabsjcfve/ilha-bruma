// Sistema central de áudio do Ilha Bruma — 100% sintetizado (WebAudio), sem arquivos.
// Buses: master → compressor → limitador → saída; ambiente / dinossauros /
// efeitos / interface / música, volumes independentes nos Ajustes.
// Posicional com PannerNode (HRTF), oclusão simplificada, abafamento por
// distância e por neblina. Teto de vozes simultâneas e de passos por quadro
// (CPU baixa no celular); nada agenda som com o contexto suspenso (autoplay).
// Melhorias-2 item 6: voz própria por espécie (contorno, rosnado, subgrave
// com harmônicos p/ presença no alto-falante), passo casado com a passada
// medida da animação (item 4), ambiente por bioma/hora/clima com eventos
// posicionais, impactos com peso por tamanho e música que entra/sai do
// perigo de forma perceptível sem irritar. Perfis puros exportados p/ teste:
// os picos somados de cada camada ficam abaixo do teto (mixagem sem clipar).
import {cfg} from './ui.js';
import {line} from './ai.js';
import {strideFactor} from './pose.js';
import {moodAt} from './palette.js'; // etapa 4: abrigo de vento do bioma

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// peso percebido pelo comprimento visual (escala log: filhote ≠ adulto ≠ gigante)
export const heavyOf=len=>clamp(Math.log2(Math.max(len||1,1.2)/1.6)/Math.log2(20/1.6),0,1);

// Perfil vocal por espécie: freq. base, formante, onda, duração, rugosidade,
// teto de brilho (sem estridência), potência, subgrave, rosnado (AM em Hz e
// profundidade), harmônicos e ataque. Bicho grave ganha harmônicos fortes
// porque alto-falante de celular não reproduz 50–70 Hz: a presença vem do
// 2º/3º harmônico e do rosnado, não de volume bruto.
export const VOICE=[
 {f:520,form:1500,wave:'sawtooth',dur:.5,rough:.45,ceil:3200,power:.9,sub:.08,am:26,amd:.35,harm:[1,.5,.22,.08],attack:.12}, // Velociraptor: latido agudo e áspero
 {f:205,form:880,wave:'triangle',dur:1.5,rough:.12,ceil:2300,power:1,sub:.18,am:7,amd:.18,harm:[1,.65,.3,.1],attack:.3},   // Parassauro: trombeta oca que incha
 {f:112,form:500,wave:'sawtooth',dur:1.05,rough:.3,ceil:1500,power:1.05,sub:.3,am:13,amd:.3,harm:[1,.45,.16,.05],attack:.18}, // Tricerátopo: mugido grave
 {f:68,form:330,wave:'sawtooth',dur:1.7,rough:.65,ceil:1050,power:1.25,sub:.42,am:19,amd:.55,harm:[1,.55,.28,.1],attack:.22}, // T-Rex: rugido com rosnado fundo
 {f:138,form:610,wave:'triangle',dur:.95,rough:.38,ceil:1700,power:.95,sub:.24,am:11,amd:.28,harm:[1,.5,.2,.06],attack:.2},  // Estegossauro: sopro/grunhido grave
 {f:54,form:245,wave:'sine',dur:2.4,rough:.08,ceil:760,power:1.15,sub:.5,am:5,amd:.15,harm:[1,.8,.45,.15],attack:.38},  // Apatossauro: onda longa e lenta
 {f:62,form:300,wave:'sawtooth',dur:1.9,rough:.55,ceil:950,power:1.2,sub:.45,am:16,amd:.5,harm:[1,.6,.3,.12],attack:.25}, // Espinossauro: rugido molhado e fundo
 {f:880,form:2400,wave:'sawtooth',dur:.45,rough:.3,ceil:3200,power:.8,sub:.03,am:30,amd:.3,harm:[1,.4,.15,.05],attack:.06}, // Pterodáctilo: grito agudo
 {f:150,form:700,wave:'triangle',dur:1.3,rough:.2,ceil:1800,power:1,sub:.22,am:9,amd:.25,harm:[1,.55,.22,.08],attack:.3}];   // Plesiossauro: chamado oco da água
// intenção: [tom início, meio, fim, duração×, pico×, brilho×, ataque×]
const KIND={curta:[1,1.08,.82,.6,.75,1,1],longa:[.97,1.05,.78,1.7,1,1,1.2],
 alerta:[1.18,1.42,1.05,.5,.9,1.25,.55],dor:[1.35,1.6,.85,.45,1,1.3,.4],
 ameaca:[.82,.88,.66,1.25,1.05,.9,1.1],chamada:[1,1.12,.8,1.5,1,1,1.15],
 respiracao:[.6,.62,.5,.9,.45,.7,1.4],comer:[.72,.78,.6,.35,.5,.8,.8],
 descanso:[.55,.58,.46,1.3,.5,.65,1.6]};
// perfil puro da vocalização (testável): contorno sobe e cai, picos somados
// (corpo + subgrave + sopro) abaixo de 0,95 mesmo no rugido mais forte
export function voiceProfile(k,kind='chamada',peak=.5){
 const v=VOICE[k]||VOICE[0],P=KIND[kind]||KIND.curta,dur=v.dur*P[3];
 const body=Math.min(.72,peak*v.power*P[4]);
 const sub=peak*v.sub*(kind=='ameaca'||kind=='chamada'||kind=='longa'?1:.45);
 const noise=peak*v.rough*.32,harmSum=v.harm.reduce((a,b)=>a+b,0);
 return{f0:v.f*P[0],fMid:v.f*P[1],fEnd:v.f*P[2],dur,peak:body,ceil:v.ceil*P[5],
  sub,noise,am:v.am,amd:clamp(v.amd*(kind=='ameaca'?1.3:kind=='dor'?.6:1),0,.7),
  attack:clamp(dur*v.attack*P[6],.015,.45),
  harm:v.harm.map(a=>a/harmSum*.62),total:body*.74+sub+noise}}
export const VOLCANO_BIOMES=['volcano','vulcao','lava','ash'];
export const volcanoLevel=(biome,prox=0)=>
 Math.max(VOLCANO_BIOMES.includes(biome)?1:0,Math.max(0,Math.min(1,prox||0)));
export const surfaceFor=(biome,depth,slope=0)=>
 depth>.12?'agua':biome=='cave'?'caverna':biome=='beach'?'areia':biome=='swamp'?'lama':
 VOLCANO_BIOMES.includes(biome)?'cinza':
 biome=='jungle'||biome=='forest'||biome=='fernwood'?'vegetacao':slope>.55?'pedra':'terra';
// perfil puro do passo: cada superfície tem assinatura própria; animal maior
// = som mais grave, longo e pesado (peso em escala log, gigante ≠ T-Rex);
// correndo = mais forte e curto. Pico sempre abaixo de 0,55.
export function footstepProfile(surface,len=4,speed=2){
 const heavy=heavyOf(len),run=speed>6;
 const S={agua:[1150,'bandpass',.24],lama:[300,'lowpass',.22],areia:[2600,'highpass',.14],
  vegetacao:[1750,'bandpass',.15],caverna:[720,'bandpass',.13],pedra:[950,'bandpass',.1],
  terra:[430,'lowpass',.15],cinza:[1500,'bandpass',.17]}[surface]||[430,'lowpass',.15];
 return{f:S[0]*(1.22-heavy*.6),type:S[1],dur:S[2]*(run?.85:1)*(1+heavy*.5),
  peak:Math.min(.52,(.07+heavy*.34)*(run?1.25:1)),heavy,
  thump:heavy>.35?.3+heavy*.5:0,thumpF:92-heavy*38,
  verb:surface=='caverna'?.65:0,splash:surface=='agua'||surface=='lama'}}
// distância entre pisadas casada com a animação (item 4): um som por apoio
// dentro do ciclo medido do clipe (bípede 2, quadrúpede 4), na marcha atual
export function stepDistance(k,len,run=false){
 const feet=[0,3,6,7].includes(k)?2:4;
 return clamp(len*strideFactor(k,run?'Run':'Walk')/feet,.35,4.5)}
// impactos com peso por tamanho (puros, testáveis; picos somados < 0,85)
export function impactProfile(kind,len=4){
 const heavy=heavyOf(len);
 if(kind=='mordida')return{snapF:1500-heavy*520,snap:.16+heavy*.17,
  bodyF:240-heavy*115,body:.14+heavy*.23,tear:.04+heavy*.06,
  total:.34+heavy*.46};
 if(kind=='pouso')return{f:360-heavy*165,peak:.13+heavy*.36,total:.13+heavy*.36};
 if(kind=='queda')return{f:120-heavy*45,peak:.3+heavy*.3,total:.3+heavy*.3};
 return{f:180,peak:.25,total:.25}}
// mistura ambiente alvo (0..1 por camada) — pura, testável.
// Etapa 4: assinatura propria por bioma — vento pelo abrigo do mood
// (mata abafa, serra/praia/canion canalizam), gaivotas na costa,
// borbulha no pantano/lago, eco de chamada/pedra no canion/serra,
// sapos/insetos/corujas com janelas proprias. Picos contidos: cada
// camada <=1 e os eventos novos nascem <=.09 (ambienceEvents).
export function ambientMix({biome='clearing',day=1,rain=0,wind=.25,cave=0,waterNear=0,falls=0,volcano=0}={}){
 const vulc=volcanoLevel(biome,volcano)*(1-cave);
 const wooded=biome=='jungle'||biome=='forest'||biome=='river'||biome=='fernwood',open=1-cave;
 const shore=biome=='beach'||biome=='reef'||biome=='sea';
 const dawn=day>.15&&day<.55?1.25:1; // amanhecer/entardecer: coro de pássaros
 const windK=moodAt(biome,vulc).windK;
 const birdK=wooded?1:biome=='clearing'||biome=='plain'?.55:
  biome=='mountain'?.32:biome=='canyon'?.28:shore?.22:biome=='swamp'?.4:0;
 return{
  vento:Math.min(1,(.12+wind*.75+vulc*.25)*open*(wooded?.85:.75)*windK),
  // chuva nas copas soma ao farfalhar (não some): mata molhada soa cheia;
  // mata fechada/samambaias farfalham mais denso que a margem do rio
  folhas:(wooded?Math.min(1,(.22+wind*.55+rain*.45)*
   (biome=='jungle'||biome=='fernwood'?1.15:1))*open:0)*(1-vulc),
  chuva:rain*open, trovao:0,
  agua:Math.max(waterNear,biome=='river'?.55:biome=='swamp'?.3:0)*open,
  cachoeira:falls*open,
  mar:(biome=='beach'?.8:biome=='reef'?.55:biome=='sea'?.9:0)*open*(1-rain*.4),
  caverna:cave,
  insetos:(day<.15&&(wooded||biome=='swamp')?(biome=='fernwood'?.8:.7):
   day<.4&&(biome=='plain'||biome=='clearing')?.35:
   day>.5&&wooded?.25:0)*(1-rain)*open*(1-vulc),
  passaros:day>.35&&birdK>0?
   Math.min(1,(1-rain)*.8*dawn)*birdK*(1-vulc)*open:0,
  sapos:(biome=='swamp'?(day<.45?.85:.3):biome=='river'&&day<.3?.35:0)*(1-rain*.5)*open,
  corujas:day<.18?(wooded?.6:biome=='mountain'?.3:0)*(1-rain)*open:0,
  // costa: gaivotas de dia; pantano/lago: bolhas de gas/peixe;
  // canion/serra: eco (chamada distante repetida, pedra rolando)
  gaivotas:shore&&day>.3?Math.min(1,day)*.75*(1-rain)*open*(1-vulc):0,
  borbulha:(biome=='swamp'?.65:biome=='river'?.3:0)*(1-rain*.4)*open*(1-vulc),
  eco:(biome=='canyon'?.8:biome=='mountain'?.55:0)*open*(1-vulc),
  // vulcao: ronco grave contido (teto .8), sem passaros/insetos por cima
  vulcao:Math.min(.8,vulc*.8)}}
// respiração do jogador (pura): cansado respira rápido e audível;
// correndo com folego ok, só um sopro leve no ritmo da passada
export function breathProfile(stamina=100,run=false){
 const tired=Math.max(0,Math.min(1,(55-stamina)/55));
 return{interval:run?1.5-tired*.65:2.6-tired*1.5,
  peak:run?.028+tired*.05:tired*.075,f:tired>.4?500:420,
  audible:run||stamina<55}}
// perigo para a música (0..1) — puro, testável: predador caçando/atacando
// perto de mim (ou mirando em mim) tensiona; longe ou pastando, não.
export function dangerLevel(list,me){
 let d=0;if(!me)return 0;
 for(const[,e]of list||[]){if(!e||e.h<=0||!e.s)continue;
  const w={Attacking:1,Chasing:.85,Stalking:.6,Alert:.3,Investigating:.22}[e.s]||0;if(!w)continue;
  const pred=[0,3,6,7,8].includes(e.k);if(!pred&&e.s!='Attacking')continue; // herbívoro só atacando
  const dist=Math.hypot(e.x-me.x,e.z-me.z);
  let v=w*Math.pow(Math.max(0,1-dist/75),.8)*(e.alfa?1.15:1);
  if(e.to&&Math.hypot(e.to.x-me.x,e.to.z-me.z)<8)v=Math.max(v,w*.92); // alvo sou eu
  d=Math.max(d,v)}
 return Math.min(1,d)}
// entrada do perigo em ~1 s (perceptível), saída em ~4 s (sem corte seco
// nem tensão eterna); puro e testável
export function dangerSmooth(cur,target,dt){
 if(target<=0&&cur<.03)return 0;
 const rate=target>cur?2.6:.45;
 return clamp(cur+(target-cur)*(1-Math.exp(-dt*rate)),0,1)}
// música: pentatônica de Ré maior (calma) + progressão de acordes suaves
export const MUSIC={scale:[293.66,329.63,369.99,440,493.88,587.33,659.25],
 chords:[146.83,123.47,98,110], // Ré, Si menor, Sol, Lá (fundamentais)
 pulse:d=>1.15-.6*clamp(d,0,1)}; // intervalo do pulso de tensão
// mixagem: tetos e limites num lugar só (testável)
export const MIX={masterTrim:.9,compThreshold:-16,limiterThreshold:-5,
 voiceCap:10,voiceSoftCap:7,stepCap:8};

let au,bus={},noiseBuf,loops={},reverb,seen=new Map(),chirpT=0,callT=6,breathT=0,lastBolt=null,worldRef=null;
let danger=0,dangerTarget=0,noteT=3,padT=1,pulseT=0,noteIdx=3,chordIdx=0,clock=0;
let activeVoices=[],stingT=0,stingArmed=false,heartT=0,resumeT=0,fogNow=0,breathIn=false;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
// contexto tocando (no jogo) ou offline (medição/teste): nos dois pode agendar
const live=()=>!!au&&(au.state=='running'||
 (typeof OfflineAudioContext!=='undefined'&&au instanceof OfflineAudioContext));
export function setVolumes(){if(!au)return;const sq=v=>clamp(v??0,0,1)**2,t=au.currentTime;
 const set=(g,v)=>{if(g.gain.setTargetAtTime)g.gain.setTargetAtTime(v,t,.05);else g.gain.value=v};
 set(bus.master,sq(cfg.vol)*MIX.masterTrim);set(bus.amb,sq(cfg.volAmb));
 set(bus.dino,sq(cfg.volDino));set(bus.fx,sq(cfg.volFx));set(bus.ui,sq(cfg.volUi));
 if(bus.music)set(bus.music,sq(cfg.volMusic??.55))}
export const volume=setVolumes; // compatível com o ui.js antigo
export function initAudio(ctx){if(au)return;au=ctx;
 // compressor musical + limitador no fim: picos somados não clipam
 const limiter=au.createDynamicsCompressor();limiter.threshold.value=MIX.limiterThreshold;
 limiter.knee.value=6;limiter.ratio.value=16;limiter.attack.value=.002;limiter.release.value=.18;
 limiter.connect(au.destination);
 const comp=au.createDynamicsCompressor();comp.threshold.value=MIX.compThreshold;
 comp.knee.value=20;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.28;
 comp.connect(limiter);
 bus.master=au.createGain();bus.master.connect(comp);
 for(const n of['amb','dino','fx','ui','music']){bus[n]=au.createGain();bus[n].connect(bus.master)}
 setVolumes();
 noiseBuf=au.createBuffer(1,au.sampleRate*2,au.sampleRate);const d=noiseBuf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 // reverberação de caverna: impulso gerado (ruído decaindo)
 reverb=au.createConvolver();const ir=au.createBuffer(2,au.sampleRate*1.8,au.sampleRate);
 for(let c=0;c<2;c++){const ch=ir.getChannelData(c);for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/ch.length,2.6)}
 reverb.buffer=ir;const rg=au.createGain();rg.gain.value=.5;reverb.connect(rg).connect(bus.amb);
 const loop=(type,f,q=0.7)=>{const s=au.createBufferSource(),fl=au.createBiquadFilter(),g=au.createGain();
  s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;
  s.connect(fl).connect(g).connect(bus.amb);s.start();return{g,fl}};
 loops.vento=loop('lowpass',420);loops.folhas=loop('bandpass',2600,.4);loops.chuva=loop('highpass',1300);
 loops.agua=loop('bandpass',750,.5);loops.cachoeira=loop('lowpass',900);
 loops.mar=loop('lowpass',480);loops.caverna=loop('lowpass',220);loops.caverna.g.connect(reverb);
 loops.vulcao=loop('lowpass',95); // ronco grave do vulcao (contido)
 const lfo4=au.createOscillator(),lg4=au.createGain();lfo4.frequency.value=.05;lg4.gain.value=.014;
 lfo4.connect(lg4).connect(loops.vulcao.g.gain);lfo4.start();
 // LFO do vento nas copas + rajadas lentas no volume das folhas e do mar
 const lfo=au.createOscillator(),lg=au.createGain();lfo.frequency.value=.07;lg.gain.value=140;
 lfo.connect(lg).connect(loops.vento.fl.frequency);lfo.start();
 const lfo2=au.createOscillator(),lg2=au.createGain();lfo2.frequency.value=.045;lg2.gain.value=.012;
 lfo2.connect(lg2).connect(loops.folhas.g.gain);lfo2.start();
 const lfo3=au.createOscillator(),lg3=au.createGain();lfo3.frequency.value=.09;lg3.gain.value=.02;
 lfo3.connect(lg3).connect(loops.mar.g.gain);lfo3.start();
 // iPhone: retomar o contexto ao voltar para o app (o gesto continua valendo)
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',
  ()=>{if(!document.hidden&&au.state!='running')au.resume().catch(()=>{})})}
function out(busName,pos,me,occluded=false){ // destino posicional ou direto
 if(!pos||!me)return bus[busName];
 const p=au.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';
 p.refDistance=busName=='dino'?11:8;p.maxDistance=280;p.rolloffFactor=1;
 p.positionX.value=pos.x;p.positionY.value=(worldRef?.H(pos.x,pos.z)??0)+2;p.positionZ.value=pos.z;
 // abafamento: longe perde o agudo; tronco/morro e neblina abafam mais
 const dist=Math.hypot(pos.x-me.x,pos.z-me.z);
 const cut=occluded?480:dist>25?Math.max(650,5200-dist*20-fogNow*1800):
  fogNow>.3&&dist>12?2600-fogNow*1200:0;
 if(cut){const f=au.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;
  p.connect(f).connect(bus[busName])}
 else p.connect(bus[busName]);
 return p}
const occluded=(me,pos)=>!!(worldRef&&me&&pos&&Math.hypot(pos.x-me.x,pos.z-me.z)>12&&!line(worldRef,me,pos));
function env(g,t,peak,dur,attack=.03){g.gain.setValueAtTime(.0001,t);
 g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
// voz/tom sustentado: sobe linear, segura e só então cai — com o decaimento
// exponencial puro, chamada curta mal chegava ao pico (medição offline)
function envHold(g,t,peak,dur,attack=.03){g.gain.setValueAtTime(.0001,t);
 g.gain.linearRampToValueAtTime(Math.max(.0002,peak),t+attack);
 g.gain.setValueAtTime(Math.max(.0002,peak),t+Math.max(attack,dur*.55));
 g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
function noiseHit({f=800,type='lowpass',q=.7,dur=.15,peak=.3,busName='fx',pos=null,me=null,delay=0,verb=0,f1=null}){
 if(!live()||peak<.004)return;const t=au.currentTime+delay,s=au.createBufferSource(),fl=au.createBiquadFilter(),g=au.createGain();
 s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f*rnd(.9,1.1),t);
 if(f1)fl.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);
 fl.Q.value=q;
 env(g,t,peak*rnd(.85,1.1),dur,.012);s.connect(fl).connect(g);
 const dest=out(busName,pos,me,occluded(me,pos));g.connect(dest);
 if(verb){const vg=au.createGain();vg.gain.value=verb;g.connect(vg).connect(reverb)}
 s.start(t,rnd(1.5));s.stop(t+dur+.05)}
function tone({f0,f1=f0,dur=.3,peak=.1,type='sine',busName='amb',pos=null,me=null,delay=0,verb=0,attack=null}){
 if(!live()||peak<.003)return;const t=au.currentTime+delay,o=au.createOscillator(),g=au.createGain();
 o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 envHold(g,t,peak,dur,attack??dur*.25);o.connect(g);g.connect(out(busName,pos,me,occluded(me,pos)));
 if(verb){const vg=au.createGain();vg.gain.value=verb;g.connect(vg).connect(reverb)}
 o.start(t);o.stop(t+dur+.05)}
// vocalização por espécie e intenção — contorno de tom (sobe e cai),
 // formantes móveis, vibrato, rosnado (AM) e sopro; variação a cada chamada,
// teto de brilho por espécie e teto de vozes (prioridade p/ dor/ameaça)
export function voice(k,kind,pos=null,me=null,peak=.5){
 if(!live())return;
 const now=au.currentTime;activeVoices=activeVoices.filter(t=>t>now);
 const high=kind=='dor'||kind=='ameaca'||kind=='alerta'||kind=='chamada';
 if(activeVoices.length>=MIX.voiceCap||(!high&&activeVoices.length>=MIX.voiceSoftCap))return;
 const v=VOICE[k]||VOICE[0],p=voiceProfile(k,kind,peak),t=now;
 const dur=p.dur*rnd(.88,1.15),vary=rnd(.93,1.07);
 activeVoices.push(now+dur);
 const dest=out('dino',pos,me,occluded(me,pos)),g=au.createGain(),ceil=au.createBiquadFilter();
 ceil.type='lowpass';ceil.frequency.value=p.ceil;
 envHold(g,t,p.peak,dur,p.attack);
 // rosnado: AM lento na garganta (forte no T-Rex ameaçando, leve no apato)
 const amG=au.createGain();amG.gain.value=1-p.amd*.5;
 const amO=au.createOscillator(),amD=au.createGain();
 amO.frequency.value=p.am*rnd(.9,1.1);amD.gain.value=p.amd*.5;
 amO.connect(amD).connect(amG.gain);amO.start(t);amO.stop(t+dur+.05);
 g.connect(amG).connect(ceil).connect(dest);
 if(pos&&worldRef?.caveAt(pos.x,pos.z)){const vg=au.createGain();vg.gain.value=.45;g.connect(vg).connect(reverb)}
 const vib=au.createOscillator(),vg2=au.createGain();
 vib.frequency.value=rnd(4.5,6.5);vg2.gain.value=p.f0*(kind=='ameaca'||kind=='chamada'?.05:.02);
 vib.connect(vg2);vib.start(t);vib.stop(t+dur+.05);
 [1,2,3.01,4.02].forEach((mult,i)=>{
  const o=au.createOscillator(),og=au.createGain(),fl=au.createBiquadFilter();
  o.type=v.wave;
  o.frequency.setValueAtTime(p.f0*mult*vary,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(24,p.fMid*mult*vary),t+dur*.35);
  o.frequency.exponentialRampToValueAtTime(Math.max(24,p.fEnd*mult*vary),t+dur);
  vg2.connect(o.frequency);
  fl.type='bandpass';fl.Q.value=.8;
  const fm=v.form*(kind=='alerta'||kind=='dor'?1.35:1)*rnd(.94,1.06);
  fl.frequency.setValueAtTime(fm*1.15,t);
  fl.frequency.exponentialRampToValueAtTime(fm*.8,t+dur); // formante "fecha" no fim
  // formante + um pouco do som direto (sem isso o agudo some no filtro)
  og.gain.value=p.harm[i]*.75;const dry=au.createGain();dry.gain.value=p.harm[i]*.45;
  o.connect(fl).connect(og).connect(g);o.connect(dry).connect(g);
  o.start(t);o.stop(t+dur+.05)});
 noiseHit({f:v.form*1.6,type:'bandpass',q:.6,dur,peak:p.noise,busName:'dino',pos,me});
 if(p.sub>.01)tone({f0:p.f0/2,f1:p.fEnd/2,dur,peak:p.sub,type:'sine',busName:'dino',pos,me,attack:p.attack});
 if(kind=='respiracao'||kind=='descanso')
  noiseHit({f:420,type:'bandpass',q:.5,dur:dur*.8,peak:p.peak*.4,busName:'dino',pos,me,delay:dur*.15})}
export const call=(k,pos,me)=>voice(k,'chamada',pos,me,.55);
export function uiSound(kind='click'){if(!au)return;
if(kind=='win'){[587.33,739.99,880,1174.66].forEach((f,i)=>tone({f0:f,f1:f,dur:.34,peak:.12,type:'triangle',busName:'ui',delay:i*.11}));return}
if(kind=='evo'){ // fanfarra de crescimento: sobe, segura e resolve com colchão
[392,523.25,659.25,783.99,1046.5].forEach((f,i)=>tone({f0:f,f1:f,dur:.55,peak:.13,type:'triangle',busName:'ui',delay:i*.13}));
tone({f0:130.81,f1:130.81,dur:1.1,peak:.07,type:'sine',busName:'ui'});
tone({f0:1567.98,f1:1567.98,dur:.7,peak:.05,type:'sine',busName:'ui',delay:.52});return}
if(kind=='alarm'){ // pulso grave de aviso (chegada do T-Rex), sem estridência
[0,.42].forEach(d=>tone({f0:98,f1:65.4,dur:.38,peak:.16,type:'sine',busName:'ui',delay:d,attack:.015}));return}
 tone({f0:kind=='ok'?880:620,f1:kind=='ok'?1170:520,dur:.09,peak:.1,type:'triangle',busName:'ui'})}
function thunder(near=1){if(!au)return;const delay=.3+rnd(1.2),muffle=1-near;
 // estalo só de perto; de longe (ou na caverna) sobra o ronco grave
 if(near>.55)noiseHit({f:2300*(1-muffle*.5),type:'highpass',dur:.45,peak:.13*near,busName:'amb',delay});
 noiseHit({f:480*(1-muffle*.55),type:'lowpass',dur:3.4,peak:.52*near,busName:'amb',delay:delay+.08});
 noiseHit({f:165,type:'lowpass',dur:2.4,peak:.38*near,busName:'amb',delay:delay+.3})}
function footstep(surface,len,speed,pos,me,foot=0){
 const p=footstepProfile(surface,len,speed),alt=foot?.94:1.06; // pés alternam o timbre
 noiseHit({f:p.f*alt,type:p.type,dur:p.dur,peak:p.peak,busName:'fx',pos,me,verb:p.verb});
 if(p.thump)noiseHit({f:p.thumpF,type:'lowpass',dur:.24,peak:p.peak*p.thump,busName:'fx',pos,me});
 if(p.splash)noiseHit({f:1500,type:'bandpass',q:.5,dur:.16,peak:p.peak*.55,busName:'fx',pos,me,delay:.03});
 if(surface=='vegetacao')noiseHit({f:3100,type:'highpass',dur:.09,peak:p.peak*.38,busName:'fx',pos,me,delay:.02});
 if(surface=='pedra')noiseHit({f:2050,type:'bandpass',q:2.2,dur:.06,peak:p.peak*.48,busName:'fx',pos,me,delay:.015});
 if(surface=='areia')noiseHit({f:900,type:'bandpass',q:.5,dur:.1,peak:p.peak*.4,busName:'fx',pos,me,delay:.02})}
function ambienceEvents(mix,biome,dt,me,rain=0){
 if((chirpT-=dt)>0)return;chirpT=rnd(1.1,4.2);
 const near=(r0,r1)=>{const a=rnd(6.28),r=rnd(r0,r1);
  return me?{x:me.x+Math.sin(a)*r,z:me.z+Math.cos(a)*r}:null};
 if(mix.passaros>0&&Math.random()<mix.passaros){ // três "espécies" de canto, ao redor
  // etapa 4: timbre por bioma — mata grave/densa, campo agudo, serra fina
  const kind=Math.random(),pos=near(14,40),
   f=biome=='jungle'||biome=='fernwood'?rnd(1300,2400):
     biome=='mountain'||biome=='canyon'?rnd(2400,3600):rnd(1700,3300);
  if(kind<.45){const n=2+(Math.random()*3|0); // trinados curtos subindo
   for(let i=0;i<n;i++)tone({f0:f,f1:f*rnd(1.15,1.5),dur:.1,peak:.07,delay:i*.15,pos,me})}
  else if(kind<.8){for(let i=0;i<3;i++) // assobio de duas notas
   tone({f0:f*.8,f1:f*1.05,dur:.16,peak:.065,delay:i*.34,attack:.05,pos,me})}
  else tone({f0:f*1.2,f1:f*.7,dur:.4,peak:.06,attack:.08,pos,me})} // chamado longo descendo
 if(mix.corujas>0&&Math.random()<mix.corujas*.5){const pos=near(18,45); // coruja: dois pios graves
  tone({f0:390,f1:340,dur:.28,peak:.09,attack:.07,pos,me});
  tone({f0:365,f1:315,dur:.4,peak:.095,delay:.45,attack:.07,pos,me})}
 if(mix.insetos>0&&Math.random()<mix.insetos){const pos=near(5,14);
  for(let i=0;i<6;i++)tone({f0:rnd(3750,4200),f1:3700,dur:.045,peak:.026,delay:i*.075,pos,me})}
 if(mix.sapos>0&&Math.random()<mix.sapos){const pos=near(7,20);
  for(let i=0;i<3;i++)tone({f0:185,f1:118,dur:.13,peak:.1,type:'square',delay:i*.19,pos,me})}
 if((mix.gaivotas||0)>0&&Math.random()<mix.gaivotas*.7){const pos=near(16,44);
  // gaivota: grito descendente com vibrato, as vezes respondido de longe
  tone({f0:rnd(1350,1650),f1:rnd(780,950),dur:.42,peak:.055,attack:.06,pos,me});
  if(Math.random()<.45)tone({f0:rnd(1250,1500),f1:820,dur:.36,peak:.035,
   delay:rnd(.5,.9),attack:.06,pos:near(24,52),me})}
 if((mix.borbulha||0)>0&&Math.random()<mix.borbulha){const pos=near(4,13);
  // bolha subindo na agua parada (gas do pantano / peixe no lago)
  tone({f0:rnd(160,260),f1:rnd(420,640),dur:.14,peak:.045,attack:.03,pos,me});
  if(Math.random()<.5)tone({f0:rnd(140,220),f1:480,dur:.12,peak:.03,
   delay:rnd(.15,.4),attack:.03,pos:near(4,13),me})}
 if((mix.eco||0)>0&&Math.random()<mix.eco*.55){const pos=near(30,60);
  if(Math.random()<.55){ // chamada distante que volta do paredao
   const f=rnd(1500,2300);
   tone({f0:f,f1:f*1.18,dur:.18,peak:.05,attack:.04,pos,me});
   tone({f0:f,f1:f*1.18,dur:.18,peak:.022,delay:.38,attack:.05,pos,me});
   tone({f0:f,f1:f*1.15,dur:.16,peak:.01,delay:.76,attack:.05,pos,me})}
  else noiseHit({f:rnd(500,900),type:'bandpass',q:1.6,dur:.3, // pedra rolando
   peak:.05,busName:'amb',pos,me,f1:260})}
 if(mix.caverna>.4&&Math.random()<.5+rain*.5){ // goteira (mais com chuva lá fora)
  tone({f0:rnd(1300,2000),f1:520,dur:.16,peak:.05,verb:.8,pos:near(3,10),me});
  if(Math.random()<.35)tone({f0:rnd(1100,1700),f1:480,dur:.14,peak:.035,verb:.8,delay:rnd(.25,.6),pos:near(3,12),me})}
 if((mix.vulcao||0)>.25&&Math.random()<mix.vulcao*.8){ // vulcao respira: ronco + estalos
  noiseHit({f:120,type:'lowpass',dur:2.2,peak:.16*mix.vulcao,busName:'amb'});
  if(Math.random()<.6)noiseHit({f:rnd(900,1900),type:'bandpass',q:2,dur:.07,
   peak:.035*mix.vulcao,busName:'amb',delay:rnd(.2,1.1),pos:near(8,26),me})}
 if(mix.folhas>.45&&Math.random()<.35) // rajada nas copas
  noiseHit({f:2400,type:'bandpass',q:.4,dur:1.1,peak:.03,busName:'amb',f1:1500})}
// música procedural: notas espaçadas + colchão de acordes; no perigo, pulso
// grave e corda tensa entram e a melodia recua. Só agenda notas (CPU mínima).
function pluck(f,peak,dur=2.6){if(!au)return;const t=au.currentTime;
 for(const[mult,amp,type]of[[1,1,'triangle'],[2,.28,'sine']]){
  const o=au.createOscillator(),g=au.createGain(),fl=au.createBiquadFilter();
  o.type=type;o.frequency.value=f*mult;fl.type='lowpass';fl.frequency.value=1900;
  env(g,t,peak*amp,dur,.015);o.connect(fl).connect(g).connect(bus.music);
  o.start(t);o.stop(t+dur+.05)}}
function pad(root,peak){if(!au)return;const t=au.currentTime,dur=9;
 for(const mult of[1,1.5,2]){const o=au.createOscillator(),g=au.createGain(),fl=au.createBiquadFilter();
  o.type='triangle';o.frequency.value=root*mult*rnd(.998,1.002);
  fl.type='lowpass';fl.frequency.value=850;
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*(mult==1?1:.55)),t+2.2);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(fl).connect(g).connect(bus.music);o.start(t);o.stop(t+dur+.05)}}
function music(dt){
 const before=danger;danger=dangerSmooth(danger,dangerTarget,dt);stingT-=dt;
 // entrada do perigo: swell grave curto, uma vez (com trava de 12 s);
 // saída: uma nota de resolução. Perceptível, sem sirene.
 if(before<.38&&danger>=.38&&stingT<=0){stingT=12;stingArmed=true;
  tone({f0:98,f1:73.42,dur:1.7,peak:.07,type:'triangle',busName:'music',attack:.28});
  tone({f0:146.83,f1:110,dur:1.7,peak:.036,type:'sine',busName:'music',attack:.35})}
 if(stingArmed&&danger<.16){stingArmed=false;pluck(587.33,.04,2.2)}
 if((padT-=dt)<=0){padT=rnd(8.5,12);pad(MUSIC.chords[chordIdx++%4],.026*(1-danger*.55))}
 if((noteT-=dt)<=0){noteT=rnd(2.1,4.6)*(1+danger*1.6);
  if(danger<.62&&Math.random()<.88){ // passeio aleatório pela escala, sem loop
   noteIdx=Math.max(0,Math.min(MUSIC.scale.length-1,noteIdx+[-2,-1,-1,1,1,2][Math.random()*6|0]));
   pluck(MUSIC.scale[noteIdx],.055*(1-danger*.65))}}
 if(danger>.22&&(pulseT-=dt)<=0){pulseT=MUSIC.pulse(danger);
  // pulso com harmônico audível no alto-falante (não só o subgrave)
  tone({f0:84,f1:54,dur:.34,peak:.12*danger,type:'sine',busName:'music',attack:.012});
  tone({f0:168,f1:110,dur:.26,peak:.034*danger,type:'triangle',busName:'music',attack:.012});
  if(danger>.5&&Math.random()<.55) // corda tensa: par desafinado batendo devagar
   for(const f of[220,233.08])tone({f0:f,f1:f*.99,dur:.85,peak:.008*danger,type:'triangle',busName:'music',attack:.3})}}
// chamada a cada quadro pelo game.js; env={biome,day,rain,wind,fog,bolt,cave,meId}
export function sfx(dt,list,me,yaw,world,stamina,env={}){
 if(!au)return;
 if(!live()){ // autoplay/iPhone: tenta retomar sem spam
  if((resumeT-=dt)<=0){resumeT=2.5;
   if(typeof document=='undefined'||!document.hidden)au.resume().catch(()=>{})}
  return}
 worldRef=world;clock+=dt;fogNow=clamp(env.fog||0,0,1);
 const L=au.listener,fx=Math.sin(yaw),fz=Math.cos(yaw),my=world.H(me.x,me.z)+2;
 if(L.positionX){L.positionX.value=me.x;L.positionY.value=my;L.positionZ.value=me.z;
  L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}
 const day=env.day??.8,cave=env.cave??(world.caveAt(me.x,me.z)?1:0);
 let waterNear=0;for(const r of[3,9,18])for(let a=0;a<6.28;a+=1.57)
  if(world.depth(me.x+Math.sin(a)*r,me.z+Math.cos(a)*r)>.05)waterNear=Math.max(waterNear,1-r/24);
 const falls=Math.max(0,1-Math.hypot(me.x+140,me.z+120)/170);
 const mix=ambientMix({biome:env.biome,day,rain:env.rain||0,wind:env.wind??.25,cave,waterNear,falls,volcano:env.volcano||0});
 const t=au.currentTime,gain=(loop,v,tau=1.2)=>loop.g.gain.setTargetAtTime(v,t,tau);
 // rajadas: vento e folhas respiram juntos, sem salto de bioma (tau longo)
 const gust=clamp(.78+.42*Math.sin(clock*.13)+.3*Math.sin(clock*.047+1.7),.35,1.5);
 gain(loops.vento,mix.vento*.13*gust);gain(loops.folhas,mix.folhas*.04*(.7+gust*.5));
 gain(loops.chuva,mix.chuva*.085,.8);loops.chuva.fl.frequency.setTargetAtTime(1150+(env.rain||0)*650,t,1);
 gain(loops.agua,mix.agua*.1);gain(loops.cachoeira,mix.cachoeira*.24);
 gain(loops.mar,mix.mar*.11);gain(loops.caverna,mix.caverna*.09);
 gain(loops.vulcao,(mix.vulcao||0)*.17,2.2);
 ambienceEvents(mix,env.biome,dt,me,env.rain||0);
 if(env.bolt!==undefined){if(lastBolt!==null&&env.bolt>lastBolt)thunder(1-cave*.7);lastBolt=env.bolt}
 dangerTarget=dangerLevel(list,me);music(dt);
 // eventos das entidades (jogadores + animais), por diferença de estado
 // sincronizado — os dois aparelhos derivam os mesmos sons do estado, sem
 // duplicar: quem chama é o contador e.call, mordida é e.ac, etc.
 const steps=[];let myHp=100;
 for(const[id,e,len]of list){const s=seen.get(id)||{x:e.x,z:e.z,walk:0,eat:0,ac:e.ac,h:e.h,call:e.call||0,st:e.s,restT:rnd(4,9),jc:e.jc||0,jump:e.jump||0,sp:0,foot:0,voiceT:0};
  seen.set(id,s);const d=Math.hypot(e.x-me.x,e.z-me.z),m=Math.hypot(e.x-s.x,e.z-s.z);
  const speed=dt>0?m/dt:0;s.sp+=(Math.min(speed,20)-s.sp)*Math.min(1,dt*6); // velocidade suavizada
  if(id===env.meId)myHp=e.h;
  const surf=()=>surfaceFor(world.biome(e.x,e.z),world.depth(e.x,e.z),world.slope?.(e.x,e.z));
  const canVoice=gap=>clock-s.voiceT>=gap&&(s.voiceT=clock,true);
  if(m<8&&e.h>0&&!(e.jump>0)){ // passo na cadência da passada animada
   const run=!!e.run||s.sp>7.5;
   if((s.walk+=m)>=stepDistance(e.k,len,run)){s.walk=0;s.foot^=1;
    if(d<35+heavyOf(len)*75)steps.push({d,surf:surf(),len,sp:s.sp,e,foot:s.foot})}}
  else s.walk=0;
  // pulo: impulso (sopro) e pouso (peso por tamanho, respingo se molhado)
  if((e.jc||0)!==s.jc&&d<80)noiseHit({f:900,type:'bandpass',q:.6,dur:.22,peak:.06+heavyOf(len)*.07,busName:'fx',pos:e,me,f1:1600});
  if(s.jump>0&&!(e.jump>0)&&e.h>0&&d<90){const sf=surf(),ip=impactProfile('pouso',len);
   noiseHit({f:sf=='agua'||sf=='lama'?1050:ip.f,type:'lowpass',dur:.26,peak:ip.peak,busName:'fx',pos:e,me,verb:sf=='caverna'?.6:0});
   const fp=footstepProfile(sf,len,8);
   noiseHit({f:fp.f,type:fp.type,dur:fp.dur,peak:fp.peak*.7,busName:'fx',pos:e,me,delay:.02});
   if(sf=='agua'||sf=='lama')noiseHit({f:1550,type:'bandpass',dur:.2,peak:.17,busName:'fx',pos:e,me,delay:.03})}
  if(e.ac!==s.ac&&d<110){ // mordida: sopro do golpe + estalo + corpo + rasgo
   const ip=impactProfile('mordida',len);
   noiseHit({f:1500-heavyOf(len)*700,type:'bandpass',q:.8,dur:.16,
    peak:.05+heavyOf(len)*.05,busName:'fx',pos:e,me,f1:420});
   noiseHit({f:ip.snapF,type:'bandpass',q:1.4,dur:.09,peak:ip.snap,busName:'fx',pos:e,me,f1:ip.snapF*.45});
   noiseHit({f:ip.bodyF,type:'lowpass',dur:.22,peak:ip.body,busName:'fx',pos:e,me});
   noiseHit({f:2500,type:'highpass',dur:.16,peak:ip.tear,busName:'fx',pos:e,me,delay:.05});
   if(Math.random()<.35&&canVoice(2.5))voice(e.k,'ameaca',e,me,.34)}
  if(e.h<s.h-3&&e.h>0&&d<130){if(canVoice(.9))voice(e.k,'dor',e,me,.42);
   if(id===env.meId)noiseHit({f:130,type:'lowpass',dur:.3,peak:.3,busName:'fx'})} // dano em mim: baque
  if(s.h>0&&e.h<=0&&d<160){voice(e.k,'dor',e,me,.55);s.voiceT=clock; // queda e morte
   const ip=impactProfile('queda',len);
   noiseHit({f:ip.f,type:'lowpass',dur:.8,peak:ip.peak,busName:'fx',pos:e,me,delay:.12});
   noiseHit({f:480,type:'bandpass',dur:.4,peak:.16,busName:'fx',pos:e,me,delay:.2})}
  if((e.call||0)>s.call&&d<240){voice(e.k,'chamada',e,me,.55);s.voiceT=clock}
  if(e.s&&e.s!==s.st&&d<150&&canVoice(2.5)){if(e.s=='Alert')voice(e.k,'alerta',e,me,.4);
   else if(e.s=='Chasing'||e.s=='Attacking')voice(e.k,'ameaca',e,me,.45);
   else if(e.s=='Fleeing'&&Math.random()<.5)voice(e.k,'alerta',e,me,.35)}
  if(e.act>0&&(e.kind=='eat'||e.kind=='drink')&&(s.eat-=dt)<=0){s.eat=rnd(.4,.6);
   if(d<70){if(e.kind=='drink'){ // gole: bolha descendo + respingo (+ 2º gole)
     tone({f0:640,f1:240,dur:.16,peak:.085,busName:'fx',pos:e,me,attack:.02});
     noiseHit({f:1400,type:'bandpass',dur:.1,peak:.09,busName:'fx',pos:e,me,delay:.04});
     if(Math.random()<.4)tone({f0:560,f1:220,dur:.14,peak:.06,busName:'fx',pos:e,me,delay:.2,attack:.02})}
    else if([0,3,6,7,8].includes(e.k)){ // carnívoro rasgando carcaça: grave e fibroso
     noiseHit({f:720,type:'bandpass',q:.8,dur:.14,peak:.2,busName:'fx',pos:e,me,f1:420});
     noiseHit({f:240,type:'lowpass',dur:.16,peak:.15,busName:'fx',pos:e,me,delay:.05})}
    else{ // herbívoro: folha rasgando + mastigada
     noiseHit({f:2600,type:'highpass',dur:.1,peak:.12,busName:'fx',pos:e,me});
     noiseHit({f:950,type:'bandpass',q:.8,dur:.11,peak:.16,busName:'fx',pos:e,me,f1:650,delay:.04})}
    if(Math.random()<.25&&canVoice(3))voice(e.k,'comer',e,me,.16)}}
  if((e.rest||e.s=='Resting')&&e.h>0&&d<60&&(s.restT-=dt)<=0){s.restT=rnd(5,10);
   if(canVoice(4))voice(e.k,'descanso',e,me,.15)}
  s.x=e.x;s.z=e.z;s.ac=e.ac;s.h=e.h;s.call=e.call||0;s.st=e.s;s.jc=e.jc||0;s.jump=e.jump||0}
 // passos: só os mais perto soam (teto por quadro, sem estourar o celular)
 steps.sort((a,b)=>a.d-b.d);
 for(const st of steps.slice(0,MIX.stepCap))footstep(st.surf,st.len,st.sp,st.e,me,st.foot);
 // comunicação distante: um animal por vez, sem spam
 if((callT-=dt)<=0){callT=rnd(9,18);const far=list.filter(([,e])=>e.h>0&&e.g===undefined&&
   Math.hypot(e.x-me.x,e.z-me.z)>35&&Math.hypot(e.x-me.x,e.z-me.z)<200);
  if(far.length){const[,e]=far[Math.random()*far.length|0];voice(e.k,Math.random()<.5?'curta':'longa',e,me,.38)}}
 // respiração do jogador por esforço (inspira/expira, pitch varia)
 const meEnt=list.find(([id])=>id===env.meId)?.[1];
 const bp=breathProfile(stamina,!!meEnt?.run);
 if(bp.audible&&(breathT-=dt)<=0){breathT=bp.interval*rnd(.9,1.12);breathIn=!breathIn;
  noiseHit({f:(breathIn?bp.f*1.25:bp.f)*rnd(.94,1.06),type:'bandpass',q:.5,
   dur:breathIn?.34:.46,peak:bp.peak,busName:'fx'})}
 // coração acelerado com vida baixa (só p/ mim, discreto)
 if(myHp>0&&myHp<32&&(heartT-=dt)<=0){heartT=1.05;
  tone({f0:58,f1:46,dur:.16,peak:.11,type:'sine',busName:'fx',attack:.01});
  tone({f0:52,f1:42,dur:.14,peak:.08,type:'sine',busName:'fx',delay:.19,attack:.01})}}
