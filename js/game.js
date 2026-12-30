import * as T from 'three';
import {makeDino,animate,modelProblems,setDinoQuality,setDinoSun,modelStats} from './models.js';
import {resolveGraphics,detectAuto,autoStep,animEvery,createPool,customFromPreset,GFX_MODES} from './graphics.js';
import {SP,P,modeOf,carcass,moveProfile,action as act_} from './rules.js';
import {createWorld,SEED} from './world.js';
import {stage,STAGES,stageProgress,legs,canRun,alerts,meatOf} from './survival.js';
import {eventInfo,objectiveText} from './quests.js';
import {newW,sim,env,nestsOf,maxSpeed,LIMIT,VERSION} from './sim.js';
import {createScenery,QUALITY} from './scenery.js';
import {createAtmosphere} from './atmosphere.js';
import {createMap} from './map.js';
import * as store_ from './save.js';
import {createCombat} from './combat.js';
import {newTutorial,stepTutorial,tutorialDone,tutorialText,STEPS,HIGHLIGHT} from './tutorial.js';
import {canLay} from './legacy.js';
import {createLegacyUI} from './legacyui.js';
import {createStats,report} from './perf.js';
import {WEATHER} from './weather.js';
import {Host,Guest,MAXQ} from './net.js';
import {cfg,initUI,toggleCfg,initSpeciesMenu} from './ui.js';
import {icon} from './icons.js';
import {createPreview} from './preview.js';
import {initAudio,sfx,volume,uiSound,voice} from './audio.js';
import {bot} from './bots.js';
import {createLife} from './life.js';
import {createRig,desiredDistance,freeDistance,minDistance,eyeHeight,shoulder,damp,clampZoom,fpEye} from './camera.js';
import {ensureMotion,stepFly,stepSwim,flyCollide,surfaceAt} from './motion.js';
import {createParticles} from './particles.js';
import {jumpDuration} from './pose.js';
import {stepSurface,stepBurst,motionFactor,fovFor,volcanoK} from './palette.js';
import {createFishRender,playerCatch,nearestFish,fishHint,fishInRange,FISH_EATERS} from './fish.js';
import {createMysteryRender,MYS_TOTAL,nextClue,mysCount} from './mysteries.js';
import {stageScale,abilityState,tintOf,STAGE_LOOK} from './growth.js';
import {arsenalList,swapBlock,swapDino} from './arsenal.js';
const $=i=>document.getElementById(i),say=t=>$('msg').textContent=t;window.__brumaBoot?.(60,'Motor do jogo carregado');
let peer,conn,host,code,me=0,on=false,got=0,W,names=['','',''];const conns=new Map(); // 2.5.1: slot->conexao (anfitriao)
const token=localStorage.tk||(localStorage.tk=crypto.randomUUID());
// cena
const R=new T.WebGLRenderer({antialias:localStorage['bruma-q']!='low',powerPreference:'high-performance'});document.body.prepend(R.domElement);
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1; // item 12: exposicao dinamica por horario (gradeAt)R.shadowMap.type=T.PCFSoftShadowMap; // sombra suave (melhorias-2 item 1)
const S=new T.Scene(),C=new T.PerspectiveCamera(58,1,.5,1400);
const uni={time:{value:0},wind:{value:.25},wet:{value:0},rain:{value:0},flash:{value:0},haze:{value:0},light:{value:1},sky:{value:new T.Color()},sunCol:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},fogColor:{value:new T.Color()},fogNear:{value:30},fogFar:{value:200},env:{value:null}};
const size=()=>{R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};addEventListener('resize',size);
// qualidade gráfica: só muda o desenho, nunca o estado nem as colisões
const store=(k,v)=>{try{if(v===undefined)return localStorage[k];localStorage[k]=v}catch{}};
let quality=GFX_MODES.includes(store('bruma-q'))?store('bruma-q'):'med',maxPr=1,pr=1; // 2.5.2: todo aparelho novo ve o mesmo jogo bonito
// etapa3: modo (preset/personalizado/automatico) resolve num pacote so;
// subsistemas recebem o degrau base + o pacote. Qualidade so muda desenho.
let autoLevel=detectAuto({deviceMemory:navigator.deviceMemory,cores:navigator.hardwareConcurrency,dpr:devicePixelRatio,mobile:matchMedia('(pointer:coarse)').matches});
let gfx=resolveGraphics(quality,cfg.gfx,autoLevel,QUALITY);
let world,scenery,atmo,map,env_,life,fishRender,mysteryRender,solo=false,hp=100,gradeKey='';const particles=createParticles(S);
function setQuality(n){quality=GFX_MODES.includes(n)?n:'med';store('bruma-q',quality);
if(quality=='custom'&&!cfg.gfx){cfg.gfx=customFromPreset(gfx.q);store('bruma-cfg',JSON.stringify(cfg))}
gfx=resolveGraphics(quality,cfg.gfx,autoLevel,QUALITY);
$('fx').classList.toggle('speedblur',gfx.base=='high');gradeKey='';
maxPr=Math.min(devicePixelRatio,gfx.pr);pr=maxPr;R.setPixelRatio(pr);size();
scenery?.setQuality(gfx.base,gfx);atmo?.setQuality(gfx.q,R,gfx.base,gfx);
particles.setQuality(gfx.base,gfx.particles);life?.setQuality?.(gfx.base,gfx.vegetation);
setDinoQuality(gfx.base);$('q').value=quality;const q2=$('q2');if(q2)q2.value=quality}
function build(seed){if(world?.seed===seed)return;world=createWorld(seed);env_=env(world);
atmo=createAtmosphere(S,C,world,uni);setDinoSun(uni);scenery=createScenery(S,world,uni);life=createLife(S,world);fishRender?.mesh.removeFromParent();fishRender=createFishRender(T,S,world);mysteryRender?.group.removeFromParent();mysteryRender=createMysteryRender(T,S,world);map=createMap(world,$('map'),$('compass'),'bruma-mapa-'+code);setQuality(quality)}
const H=(x,z)=>world.H(x,z);
const WAYS=['à frente','à frente-esquerda','à esquerda','atrás-esquerda','atrás','atrás-direita','à direita','à frente-direita'];
const heading=(p,x,z)=>WAYS[((Math.round((Math.atan2(x-p.x,z-p.z)-yaw)/.785)%8)+8)%8]+' · '+Math.round(Math.hypot(x-p.x,z-p.z))+' m';
const meState=()=>W?.p[me];
const scale=p=>stageScale(p.g); // etapa6: filhote bem menor que adulto
const action=(p,a)=>{
// 2.6.0 arsenal: troca so na sala multiplayer, executada pelo anfitriao
if(/^swap[0-8]$/.test(a)){if(!solo)swapDino(p,+a[4],world);return}
// Comer/Beber tambem pesca (1.11.0): peixe ao alcance e sem carcaca por
// perto; com sede de verdade e agua doce ao alcance, bebe primeiro.
if(a=='use'&&W&&world&&FISH_EATERS.includes(p.k)&&p.h>0&&(p.ec||0)<=0
 &&!carcass(W,p)&&(p.w>=70||!env_.drink(p))&&fishInRange(W,world,p)){
  if(playerCatch(W,world,p))return}
const ac=p.ac||0,abSeq=p.abSeq||0;act_(W,p,a,env_);
if(a=='atk'&&(p.ac||0)>ac&&W&&world)playerCatch(W,world,p);
// etapa6: habilidade de caca (espino/ptero/plesio) tambem fisga na hora
if(a=='abil'&&(p.abSeq||0)>abSeq&&W&&world&&FISH_EATERS.includes(p.k))playerCatch(W,world,p)};
// rede
let net,retry,closed=false,paused=false,guestTp=-1,ownName='Jogador';
// 2.6.1 servidor: ICE completo p/ redes diferentes (4G/CGNAT/firewall).
// STUN publicos + TURN PeerJS (UDP 3478) + Open Relay/Metered gratuito
// (UDP/TCP 80 e 443 + TURNS 443, credencial derivada do segredo publico
// documentado do projeto). TURN proprio opcional: localStorage bruma-turn
// = JSON [{urls,username,credential}]. Sem custo/chave paga.
async function iceConfig(relayOnly){const exp=Math.floor(Date.now()/1000)+86400,user=exp+':ilhabruma';let cred='';
try{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode('openrelayprojectsecret'),{name:'HMAC',hash:'SHA-1'},false,['sign']);
cred=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(user)))))}catch{}
// 2.6.2: lista enxuta (coleta ICE mais rapida em rede lenta) e sem
// iceCandidatePoolSize (pool pre-coletado atrasava a 1a tentativa no celular)
const ice=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},
{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];
if(cred)ice.push({urls:['turn:staticauth.openrelay.metered.ca:80','turn:staticauth.openrelay.metered.ca:443','turn:staticauth.openrelay.metered.ca:443?transport=tcp','turns:staticauth.openrelay.metered.ca:443?transport=tcp'],username:user,credential:cred});
try{const extra=JSON.parse(localStorage['bruma-turn']||'[]');if(Array.isArray(extra))ice.push(...extra)}catch{}
const cfg={iceServers:ice,bundlePolicy:'max-bundle',rtcpMuxPolicy:'require'};
// rota de reserva: so retransmissao (TURN), p/ NAT que nao aceita direto
if(relayOnly)cfg.iceTransportPolicy='relay';
return cfg}
let tries=0,joinAt=0,peerCfg=null,relayMode=false,peerRelay=false,joinTries=0;
const backoff=()=>Math.min(15000,1000*2**Math.min(tries++,4));
const saved=()=>store_.loadRoom(localStorage),savedSolo=()=>store_.loadSolo(localStorage);
let saveFailed=false;
const save=()=>{if(host&&on&&!closed)saveFailed=!store_.write(localStorage,solo,{at:Date.now(),code,W,token:net.token,tokens:net.tokens,done:net.done,dones:net.dones,names})};
const send=m=>{if(m&&conn?.open)conn.send(m)};
// anfitriao: snapshot p/ cada convidado (ack do slot dele + nomes dos 3)
const sendSnap=(c,slot)=>{if(c?.open&&W)c.send({...net.snapshot(slot),names})};
const broadcast=()=>{for(const[slot,c]of conns)sendSnap(c,slot)};
function hook(c,slot){if(host)conns.set(slot,c);else conn=c;got=Date.now();c.on('data',m=>{got=Date.now();
if(host){if(c!==conns.get(slot))return;if(m.t=='tchau')return net.bye(slot);if(m.t=='ping')return c.send({t:'pong'});
if(m.t=='oi')names[slot]=String(m.name||'Jogador').slice(0,12);
net.receive(m,x=>c.send({...x,host:names[0],names}),slot);if(m.t=='oi')sendSnap(c,slot)} // 2.5.2 estado completo na hora p/ quem entra (mesma tela)
else{if(c!==conn)return;
if(m.t=='cheio'||m.t=='fim'){closed=true;say(m.t=='cheio'?'Sala cheia (3 pessoas).':'O anfitrião encerrou a sala.');$('menu').style.display='block';$('hud').style.display='none';on=false;return peer.destroy()}
const v=net.receive(m);if(!v||v.t=='pong')return;
if(v.t=='ok'){if(v.v!==VERSION){closed=true;say('Versões diferentes do jogo. Atualizem todos os aparelhos (feche e abra de novo).');return peer.destroy()}
me=v.me??1;if(v.names)names=v.names;names[0]=v.host??names[0];Object.assign(mine,v.p);guestTp=v.p.tp;build(v.seed);start()}
else{if(v.names)names=v.names;W=v.w;paused=v.paused;
if(!on&&v.me&&!W.p[v.me]){me=v.me;send({t:'oi',k:mine.k,name:ownName});return} // oi chegou antes do mundo existir: reenvia
if(!on&&v.me){me=v.me;const q0=W.p[me];if(q0)Object.assign(mine,q0);guestTp=q0?.tp??-1;build(W.seed);start()}
const q=W.p[me];if(q){if(q.tp!==guestTp){guestTp=q.tp;Object.assign(mine,q)}mine.tp=q.tp;mine.g=q.g}}}});
c.on('open',()=>{if(!host)c.send({t:'oi',k:mine.k,name:ownName})});
c.on('close',()=>{if(host){if(conns.get(slot)===c)conns.delete(slot);net.bye(slot)}
else if(c===conn&&!closed)scheduleJoin(300)});
c.on('error',()=>{if(!host&&c===conn&&!closed)scheduleJoin(500)});
const pc=c.peerConnection;if(pc)pc.oniceconnectionstatechange=()=>{const st=pc.iceConnectionState;
if(st=='checking'||st=='connected'||st=='completed')got=Date.now(); // progresso: vigia nao mata
if(st=='connected'||st=='completed'){tries=0;joinTries=0}
else if(st=='failed'){if(host){try{c.close()}catch{}}else if(c===conn)retryJoin()}
else if(st=='disconnected'&&!host&&c===conn)setTimeout(()=>{if(c===conn&&pc.iceConnectionState=='disconnected')retryJoin()},6000)}}
let mine=P(0);
function scheduleJoin(delay){if(closed||host)return;clearTimeout(retry);retry=setTimeout(join,delay??backoff())}
// 2.6.2: falhou/timeout alterna rota (direta <-> so retransmissao TURN);
// trocar de rota exige Peer novo (config ICE e fixa por Peer)
function retryJoin(){if(closed||host)return;joinTries++;
relayMode=!relayMode;
say(relayMode?'Tentando pela rota de reserva (retransmissão)…':'Tentando de novo…');
if(peerRelay!==relayMode)return reopenPeer();
scheduleJoin(500)}
function join(){if(closed||host)return;joinAt=Date.now();
if(!peer||peer.destroyed||peerRelay!==relayMode)return reopenPeer();
if(peer.disconnected){peer.reconnect();scheduleJoin(1500);return}
if(!on)say(joinTries?'Conectando com o anfitrião… (tentativa '+(joinTries+1)+')':'Conectando com o anfitrião… em outra rede pode levar até 30 s');
try{conn?.close()}catch{}
hook(peer.connect('ilhabruma-'+code,{reliable:true,metadata:token}))}
function reopenPeer(){if(closed)return;const h=host,old=on?{code,W,names}:null;clearTimeout(retry);
retry=setTimeout(()=>open(h,old,true),backoff())}
function playSolo(old){solo=host=true;closed=false;me=0;code='SOLO';names=[$('nome').value||old?.names?.[0]||'Jogador','Companheiro (bot)',''];if(!old)store_.eraseSolo(localStorage);net=Host({getW:()=>W,join:m=>P(m.k),action,maxSpeed,token:old?.token,tokens:old?.tokens,done:old?.done,dones:old?.dones});say('Gerando a ilha…');
setTimeout(()=>{if(on)return;build(old?old.W.seed:SEED);W=old?old.W:newW(world,+$('sp').value);if(!old&&$('fauna').value=='1')W.a.push(...newW(world,0).a.slice(8));mine=W.p[0];document.querySelector('[data-a=share]').style.display='none';document.querySelector('[data-a=trocar]').style.display='none';start();save()},30)}
async function open(h,old,keep){solo=false;host=h;closed=false;me=h?0:1;mine=P(+$('sp').value);ownName=names[me]=$('nome').value||'Jogador';
if(keep&&on&&h&&W)mine=W.p[0];code=old?.code||(h?Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join(''):$('cod').value.trim().toUpperCase());
if(code.length!=6)return say('O código tem 6 caracteres.');say('Conectando…');clearTimeout(retry);peer?.destroy();
if(!keep){relayMode=false;joinTries=0;tries=0}
peerRelay=relayMode;peerCfg=await iceConfig(relayMode);if(closed&&!keep)return;peer=new Peer(h?'ilhabruma-'+code:undefined,{config:peerCfg,pingInterval:3000});
net=(keep&&net)?net:h?Host({getW:()=>W,join:(m,slot)=>{const p=ensureMotion(P(m.k),world,modeOf(m.k)),h0=W?.p[0];
if(h0&&!(SP[m.k].swim&&world.depth(h0.x,h0.z)<.4)){p.x=h0.x+(slot==2?-7:7);p.z=h0.z+3;p.r=h0.r;ensureMotion(p,world,modeOf(m.k))}return p},action,maxSpeed,limit:LIMIT,valid:(x,z,p)=>world.passable(x,z,Math.min(9,SP[p.k].len),SP[p.k].fly&&!p.air&&world.depth(x,z)<=.25?undefined:modeOf(p.k)),validY:(y,p)=>SP[p.k].fly?y>=surfaceAt(world,p.x,p.z)-6&&y<=240:SP[p.k].swim?y>=world.H(p.x,p.z)-1&&y<=world.level(p.x,p.z)+6:Math.abs(y-world.H(p.x,p.z))<3,paused:()=>document.hidden,token:old?.token,tokens:old?.tokens,done:old?.done,dones:old?.dones}):Guest();
peer.on('open',()=>{tries=0;if(!h)return join();if(on)return broadcast();say('Gerando a ilha…');setTimeout(()=>{if(on)return;build(old?old.W.seed:SEED);W=old?old.W:newW(world,mine.k);if(old){names=old.names;while(names.length<3)names.push('')}while(W.p.length<3)W.p.push(null);mine=W.p[0];start();broadcast()},30)});
peer.on('connection',c=>{const slot=net.accept?.(c.metadata);if(!slot)return c.on('open',()=>{c.send({t:'cheio'});setTimeout(()=>c.close(),500)});conns.get(slot)?.close();hook(c,slot)});
peer.on('disconnected',()=>{if(closed)return;try{peer.reconnect()}catch{}if(!h)scheduleJoin(2000)});
peer.on('error',e=>{if(closed)return;
if(e.type=='unavailable-id'){if(on){say('Reabrindo a sala…');return reopenPeer()}
say(old?'Reabrindo a sala…':'Gerando outro código…');retry=setTimeout(()=>open(h,old),old?3000:0);return}
if(e.type=='peer-unavailable'){say('Procurando a sala '+code+'… (confira o código e se o anfitrião está no jogo)');return scheduleJoin()}
if(['network','server-error','socket-error','socket-closed'].includes(e.type)){say('Conexão instável — tentando de novo sozinho…');return reopenPeer()}
say('Falha de conexão: '+e.type+' — tentando de novo…');if(!h)scheduleJoin()})}
const full=()=>{const d=document.documentElement;if(!document.fullscreenElement)d.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})};
$('solo').onclick=()=>{if(savedSolo()&&!confirm('Começar um jogo novo apaga o progresso solo salvo. Continuar?'))return;full();playSolo()};
if(savedSolo()){$('continuar').hidden=false;$('menu').classList.add('has-solo');$('continuar').onclick=()=>{const v=savedSolo();if(v){full();playSolo(v)}else say('Não foi possível ler o progresso salvo.')}}$('criar').onclick=()=>{full();open(true)};$('entrar').onclick=()=>{full();open(false)};
if(!document.documentElement.requestFullscreen)$('tela').hidden=true;$('tela').onclick=full;
if(saved()){$('retomar').hidden=false;$('retomar').onclick=()=>{const v=saved();v?open(true,v):say('A sala salva expirou (6 h).')}}
function leave(){if(!confirm(solo?'Voltar ao menu? Seu progresso solo fica salvo.':host?'Encerrar a sala para todos?':'Sair da sala?'))return;
if(solo){save();if(saveFailed&&!confirm('Não consegui salvar neste aparelho. Sair mesmo assim?'))return}
closed=true;if(host&&!solo)for(const c of conns.values())if(c.open)c.send({t:'fim'});else send({t:'tchau'});if(host&&!solo)localStorage.removeItem(store_.ROOM);setTimeout(()=>location.reload(),solo?0:400)}
document.addEventListener('visibilitychange',()=>{if(!on)return;t0=performance.now();if(host){net.resume();broadcast();save()}else if(!document.hidden)got=0});
addEventListener('pagehide',save);
$('cod').value=new URLSearchParams(location.search).get('sala')||'';
// controles
let ax=0,ay=0,rawX=0,rawY=0,run=0,jid,au;const keys={};
const rig=createRig({zoom:clampZoom(parseFloat(store('bruma-zoom'))||1,5),pitch:Math.max(-.55,Math.min(1.25,parseFloat(store('bruma-pitch'))||.42)),fp:!!cfg.fp});let yaw=0,pitch=.35,vertHold=0,under=0,hintFly=0,hintSwim=0;
function showRoomCode(){if(solo||!host)return;$('rc-code').textContent=code;$('roomcode').hidden=false;
const sh=document.querySelector('[data-a=share] .lbl');if(sh)sh.textContent='Convidar · '+code}
$('rc-close').onclick=()=>$('roomcode').hidden=true;
$('rc-copy').onclick=()=>navigator.clipboard?.writeText(code).then(()=>$('rc-copy').textContent='Copiado!').catch(()=>{});
$('rc-share').onclick=()=>act('share');
function start(){if(on)return;on=true;showRoomCode();combat.reset();preview?.stop();say('');$('menu').style.display='none';$('hud').style.display='block';if(!au){au=new AudioContext();initAudio(au)}awake();
// tutorial só na primeira vez e em quem ainda não jogou
if(!store('bruma-tut')){const p=meState()||mine;if((p.g||0)<3&&!p.qc)startTutorial();else store('bruma-tut','1')}}
const awake=()=>on&&!document.hidden&&navigator.wakeLock?.request('screen').catch(()=>{});document.addEventListener('visibilitychange',awake);
R.domElement.addEventListener('webglcontextlost',()=>save());
// chamada vocal: disparada pelo contador sincronizado p.call dentro de audio.sfx (sem duplicar)
let arsSel=null;
function openArsenal(){if(solo){found='Trocar de dinossauro é só na sala multiplayer.';foundT=4;return}
 const p=meState();if(!p)return;arsSel=null;renderArsenal();$('arsenal').hidden=false}
function renderArsenal(){const p=meState();if(!p)return;
 $('ars-grid').innerHTML=arsenalList(p).map(s=>
  `<button type="button" class="ars-sp${s.atual?' atual':''}${arsSel===s.k?' sel':''}" data-k="${s.k}" ${s.atual?'disabled':''}><b>${s.n}</b><small>${s.atual?'Você agora · ':''}${s.rotulo}</small></button>`).join('');
 const msg=$('ars-msg');
 if(arsSel===null)msg.textContent=swapBlock(p,(p.k+1)%9)&&p.swapCd>0?'Troca recarregando: '+Math.ceil(p.swapCd)+' s.':'Toque num dinossauro p/ trocar.';
 else{const erro=swapBlock(p,arsSel);
  msg.innerHTML=erro?erro:`Trocar para <b>${SP[arsSel].n}</b>? Você nasce aqui mesmo e o ${SP[p.k].n} descansa no arsenal com o progresso guardado. <button id="ars-go" type="button">Confirmar troca</button>`;
  const go=$('ars-go');if(go)go.onclick=()=>{const k=arsSel;$('arsenal').hidden=true;request('swap'+k);
   found='Trocando para '+SP[k].n+'…';foundT=3}}}
$('ars-grid').onclick=e=>{const b=e.target.closest('.ars-sp');if(!b||b.disabled)return;arsSel=+b.dataset.k;renderArsenal()};
$('ars-close').onclick=()=>$('arsenal').hidden=true;
// aviso p/ todos quando alguem troca (swapSeq viaja no estado)
const swapSeen=[0,0,0];
function swapNotices(){if(!W||solo)return;W.p.forEach((q,i)=>{if(!q)return;
 if((q.swapSeq||0)>swapSeen[i]){const first=swapSeen[i]===0&&!on;swapSeen[i]=q.swapSeq;
  if(on&&q.swapTo!==undefined){found=(i===me?'Você trocou':(names[i]||'Jogador')+' trocou')+' para '+SP[q.swapTo].n+'!';foundT=4;uiSound('ok')}}})}
function act(a){au?.resume();uiSound(a=='cfg'||a=='map'?'ok':'click');if(a=='run'){run^=1;return document.querySelector('[data-a=run]').classList.toggle('on',!!run)}if(a=='cfg')return toggleCfg();if(a=='faro')return faro();if(a=='sair')return leave();if(a=='share'){const u=location.origin+location.pathname+'?sala='+code;return navigator.share?navigator.share({text:'Vem pra Ilha Bruma (sala p/ 3): '+code,url:u}).catch(()=>{}):navigator.clipboard.writeText(u)}
if(a=='map')return toggleMap();
if(a=='trocar')return openArsenal();
if(a=='cam'){cfg.fp=cfg.fp?0:1;rig.fp=!!cfg.fp;store('bruma-cfg',JSON.stringify(cfg));found=rig.fp?'Primeira pessoa: arraste p/ olhar, V volta.':'Terceira pessoa.';foundT=2.5;return}
if(a=='ctr'){rig.recenter((host?W.p[0]:mine).r);store('bruma-pitch',rig.targetPitch);return}
if(a=='up'||a=='down')return; // segurar: tratado no pointerdown/up
{const e=meState()?.e;
if(a=='abil'&&on){const st=abilityState(meState());
 if(!st.unlocked){found='Habilidade '+st.ab.n+' desbloqueia no Jovem (faltam '+st.falta+'% de crescimento).';foundT=4;return}
 if(st.cdLeft>0){found=st.ab.n+' recarregando: '+Math.ceil(st.cdLeft)+' s.';foundT=2;return}
 if(e<st.ab.cost){found='Sem fôlego p/ '+st.ab.n+' (custa '+st.ab.cost+').';foundT=2.5;return}}
if(a=='atk'&&on)combat.pressed(e,performance.now()/1000);if(a=='atk'&&e<=10||a=='jump'&&e<=5){found='Sem fôlego: pare de correr um instante.';foundT=2}}if(host)action(W.p[0],a);else{if(a=='jump'&&!(mine.jump>0)){mine.jump=jumpDuration(SP[mine.k].len);mine.jc=(mine.jc||0)+1;if(SP[mine.k].fly&&!mine.air){mine.air=1;mine.vy=4.6}if(SP[mine.k].swim)mine.vy=4.2}if(net.act(a))send(net.pending())}}
// ação sem botão (tutorial, ovo)
const request=a=>{if(host)action(W.p[0],a);else if(net.act(a))send(net.pending())};
// --- combate
const combat=createCombat({hud:$('hud'),button:document.querySelector('[data-a=atk]'),V:()=>new T.Vector3()});
// --- legado
const legacy=createLegacyUI({onLay:k=>request('egg'+k)});
const atNest=p=>!!world&&env_.nest(p);
const openLegacy=()=>{if(!on||!W)return;$('cfg').style.display='none';legacy.open(()=>({p:meState(),atNest:atNest(mine)}))};
// --- tutorial
let tut=null,tutOk=0;const touchUI=matchMedia('(pointer:coarse)').matches;
function startTutorial(){tut=newTutorial();tutOk=0;$('hud').classList.add('tuting');$('cfg').style.display='none'}
function endTutorial(msg){tut=null;store('bruma-tut','1');$('hud').classList.remove('tuting');$('tut').hidden=true;for(const e of document.querySelectorAll('.tut-hl'))e.classList.remove('tut-hl');if(msg){found=msg;foundT=5}}
function tutorialFrame(dt){if(!tut)return;const p=meState();if(!p)return;const at={x:mine.x,z:mine.z};
if(stepTutorial(tut,p,at)){uiSound('ok');tutOk=1.2}
if(tutorialDone(tut))return endTutorial('Tutorial completo! Agora siga a missão no rodapé.');
tutOk-=dt;const step=STEPS[tut.i],[title,text]=tutorialText(step,p.k,touchUI);
const hl=step=='eat'&&FISH_EATERS.includes(p.k)?'[data-a=atk]':HIGHLIGHT[step];
for(const e of document.querySelectorAll('.tut-hl'))if(!e.matches(hl))e.classList.remove('tut-hl');
document.querySelector(hl).classList.add('tut-hl');
if(step=='eat'&&SP[p.k].meat&&!p.tutc&&(tut.asked??0)<performance.now()){tut.asked=performance.now()+2000;request('tut')}
// direção até a água ou a comida (refeita 2x por segundo)
if((tut.wait=(tut.wait||0)-dt)<=0){tut.wait=.5;const q={...p,x:at.x,z:at.z};let to=null;
if(step=='drink'){if(env_.drink(q))to='Água ao alcance!';else{const w=nearWater(q);if(w)to='Água '+heading(q,w[0],w[1])}}
if(step=='eat'){const l=foodList(q);if(l.length){const[x,z]=l.sort((a,b)=>Math.hypot(a[0]-q.x,a[1]-q.z)-Math.hypot(b[0]-q.x,b[1]-q.z))[0];to=(FISH_EATERS.includes(p.k)&&world.depth(x,z)>.4?'Cardume ':SP[p.k].meat?'Carcaça ':'Arbusto ')+heading(q,x,z)}}
tut.to=to||''}
const html=`<small>Tutorial ${tut.i+1}/${STEPS.length}${tutOk>0?' · ✓ Muito bem!':''}</small><b>${title}</b><span>${text}</span>${tut.to?`<em>${tut.to}</em>`:''}`;
$('tut').hidden=false;if(html!==tut.html){tut.html=html;$('tut-body').innerHTML=html}}
$('tut-skip').onclick=()=>endTutorial('Tutorial pulado. Dá para rever em Ajustes.');
$('egg').onclick=openLegacy;
// --- medidor de desempenho
let perf=null,perfText='';const PERF_MIN=10;
function deviceInfo(){const gl=R.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');
return{'Aparelho':navigator.userAgent,'Tela':innerWidth+'x'+innerHeight+' · densidade '+devicePixelRatio,'Memória / núcleos':(navigator.deviceMemory??'?')+' GB / '+(navigator.hardwareConcurrency??'?'),
'GPU':x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'não informada','Gráficos':gfx.label}}
const battery=()=>navigator.getBattery?.().then(b=>({level:Math.round(b.level*100),charging:b.charging})).catch(()=>null)??Promise.resolve(null);
function startPerf(){if(!on)return;$('cfg').style.display='none';perf={s:createStats(),calls:0,tris:0};const run=perf;
battery().then(b=>run.b0=b);$('perf').hidden=false;found='Medindo por '+PERF_MIN+' min: jogue normalmente, sem carregador.';foundT=6}
async function stopPerf(){const run=perf;if(!run)return;perf=null;$('perf').hidden=true;const b1=await battery(),info=deviceInfo();
info['Pico de desenho']=run.calls+' chamadas · '+Math.round(run.tris/1000)+' mil triângulos';
info['Bateria']=run.b0&&b1?run.b0.level+'% → '+b1.level+'%'+(run.b0.charging||b1.charging?' (carregando: não vale)':''):'o navegador não informa';
perfText=report(run.s.summary(),info);store('bruma-perf',perfText);showReport()}
function showReport(){perfText=perfText||store('bruma-perf')||'Nenhuma medição ainda.';$('perf-text').textContent=perfText;$('perf-report').hidden=false}
function perfFrame(ms){if(!perf||document.hidden||ms>2000)return;perf.s.add(ms,pr);perf.calls=Math.max(perf.calls,R.info.render.calls);perf.tris=Math.max(perf.tris,R.info.render.triangles);
const s=perf.s.seconds;if(s>=PERF_MIN*60)return stopPerf();
if((perf.ui=(perf.ui||0)+ms)>500){perf.ui=0;const left=Math.max(0,PERF_MIN*60-s|0);$('perf').textContent=Math.round(1000/ms)+' FPS · '+(left/60|0)+':'+String(left%60).padStart(2,'0')+' · parar'}}
$('perf').onclick=stopPerf;
$('perf-close').onclick=()=>$('perf-report').hidden=true;
$('perf-copy').onclick=()=>(navigator.share&&touchUI?navigator.share({text:perfText}):navigator.clipboard.writeText(perfText).then(()=>{$('perf-copy').textContent='Copiado'})).catch(()=>{});
for(const b of document.querySelectorAll('[data-a]')){let rep;
b.onpointerdown=()=>{act(b.dataset.a);
if(b.dataset.a=='atk'||b.dataset.a=='use'){clearInterval(rep);rep=setInterval(()=>act(b.dataset.a),850)}};
const stop=()=>clearInterval(rep);b.onpointerup=b.onpointerleave=b.onpointercancel=stop}
// Subir/Descer: segurar (toque ou mouse), sem confundir com joystick/camera
for(const[a,v]of[['up',1],['down',-1]]){const b=document.querySelector(`[data-a=${a}]`);
const on2=e=>{e.preventDefault();vertHold=v;b.classList.add('on');au?.resume()};
const off=()=>{if(vertHold===v)vertHold=0;b.classList.remove('on')};
b.addEventListener('pointerdown',on2);b.addEventListener('pointerup',off);
b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off)}
const joy=e=>{const r=$('joy').getBoundingClientRect(),m=r.width*.42;let x=(e.clientX-r.x-r.width/2)/m,y=(e.clientY-r.y-r.height/2)/m,l=Math.hypot(x,y);if(l>1){x/=l;y/=l;l=1}
$('knob').style.transform=`translate(${x*m}px,${y*m}px)`;const k=l>cfg.dead?(l-cfg.dead)/(1-cfg.dead)/l:0;rawX=x*k;rawY=y*k};
const joyEnd=e=>{if(e&&e.pointerId!=jid)return;jid=null;rawX=rawY=0;$('knob').style.transform=''};
$('joy').onpointerdown=e=>{jid=e.pointerId;$('joy').setPointerCapture(jid);joy(e)};$('joy').onpointermove=e=>e.pointerId==jid&&joy(e);$('joy').onpointerup=$('joy').onpointercancel=joyEnd;
// um dedo gira a câmera, dois fazem zoom
const touch=new Map();const gap=()=>{const[a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
const setZoom=z=>{rig.setZoom(z,SP[(host?W?.p[0]:mine)?.k??0].len);store('bruma-zoom',rig.targetZoom)};
R.domElement.ondblclick=()=>{rig.recenter((host?W.p[0]:mine).r);store('bruma-pitch',rig.targetPitch)};
R.domElement.onpointerdown=e=>touch.set(e.pointerId,{x:e.clientX,y:e.clientY});
R.domElement.onwheel=e=>setZoom(rig.targetZoom*(e.deltaY>0?1.12:.89));
addEventListener('pointermove',e=>{const t=touch.get(e.pointerId);if(!t)return;const dx=e.clientX-t.x,dy=e.clientY-t.y,before=touch.size==2?gap():0;t.x=e.clientX;t.y=e.clientY;
if(before)setZoom(rig.targetZoom*before/Math.max(1,gap()));else if(touch.size==1)rig.turn(dx,dy,cfg.sens)});
const lift=e=>{touch.delete(e.pointerId);store('bruma-pitch',rig.targetPitch)};addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
// não deixa o personagem andando sozinho quando o app vai para o fundo
addEventListener('blur',()=>{joyEnd();touch.clear();vertHold=0;for(const k in keys)keys[k]=0});
onkeydown=e=>{keys[e.code]=1;if(e.code=='Space')e.preventDefault();
const a={KeyE:'use',KeyF:'atk',KeyR:'rest',KeyC:'call',KeyM:'map',Space:'jump',KeyV:'cam',KeyG:'ctr',KeyQ:'abil'}[e.code];
if(a&&on&&!e.repeat)act(a)};onkeyup=e=>keys[e.code]=0;
// laço
const meshes=[],ai=[];let t0=performance.now(),acc=0,fr=0,ft=0,hudT=0,biome='clearing',found='',foundT=0,mapOn=false;
function nearWater(p){for(let r=4;r<200;r+=6)for(let a=0;a<6.28;a+=.3){const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(env_.drink({...p,x,z}))return[x,z]}return null}
const foodList=p=>{const l=SP[p.k].meat?W.a.filter(a=>a.h<=0?a.m>0:SP[a.k].len<=SP[p.k].len*1.7).filter(a=>!tut||a.h<=0).map(a=>[a.x,a.z]):world.bushes.filter((b,i)=>W.b[i]>0);
if(FISH_EATERS.includes(p.k)&&W){const f=nearestFish(W,world,p.x,p.z,400,[p]);if(f)l.push([f.x,f.z])}return l};
function faro(){const p=host?W.p[0]:mine,near=l=>l.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z))[0];
const way=t=>t?heading(p,t[0],t[1]):'longe';
found=`Água ${way(nearWater(p))} · Comida ${way(near(foodList(p)))}`;foundT=6}
function toggleMap(){mapOn=!mapOn;$('map').style.display=mapOn?'block':'none';hudT=1}
$('map').onpointerdown=toggleMap;
// iPhone só libera o som depois de um toque
addEventListener('pointerdown',()=>au?.resume());
$('q').onchange=()=>setQuality($('q').value);setQuality(quality);initUI(()=>quality,setQuality,volume);
// menu: preview 3D da espécie (só no menu; para ao jogar) com fallback elegante
const preview=createPreview($('preview'),st=>{const m=$('preview-msg');
m.textContent=st=='ok'?'':st=='erro'?'Prévia 3D indisponível neste aparelho — a escolha continua valendo.':'Carregando dinossauro…'});
initSpeciesMenu(k=>preview.show(k));preview.show(+$('sp').value||0);window.__brumaBoot?.(100,'Pronto');
let pace=0,runLatch=1,turnErr=0;
function step(dt){if(document.hidden)return;const p=host?W.p[0]:mine;if(!host)mine.jump=Math.max(0,(mine.jump||0)-dt);
ensureMotion(p,world,modeOf(p.k));
ax=damp(ax,rawX,14,dt);ay=damp(ay,rawY,14,dt);if(Math.abs(ax)<.01)ax=0;if(Math.abs(ay)<.01)ay=0;
let x=ax+(keys.KeyD|0)-(keys.KeyA|0)+(keys.ArrowRight|0)-(keys.ArrowLeft|0),y=ay+(keys.KeyS|0)-(keys.KeyW|0)+(keys.ArrowDown|0)-(keys.ArrowUp|0);const l=Math.min(1,Math.hypot(x,y)),sr=W.p[me]||p;
// etapa2: histerese da corrida (reengata so com folego >15, sem oscilar)
if(!canRun(sr))runLatch=0;else if(sr.e>15)runLatch=1;p.run=(run||keys.ShiftLeft||keys.ShiftRight)&&l>.1&&canRun(sr)&&(runLatch||sr.e>15);
const going=l>.1&&sr.h>0&&!paused;
// entrada vertical: botoes Subir/Descer segurados ou Espaco/X
const vert=paused||sr.h<=0?0:vertHold||(keys.Space?1:0)||(keys.KeyX?-1:0);
p.vert=vert;
// curva suave (bicho grande e voo em velocidade viram mais devagar)
if(going){const want=Math.atan2(-x,-y)+yaw;
const mp0=moveProfile(p.k,sr.g),turnRate=mp0.turn*(SP[p.k].fly&&!p.air?.8:1);
const diff=Math.atan2(Math.sin(want-p.r),Math.cos(want-p.r));turnErr=Math.abs(diff);
// etapa2: teto angular por massa (gigante nao gira instantaneo)
const cap=(2.8-1.6*mp0.mass)*dt;
p.r+=Math.max(-cap,Math.min(cap,diff*(1-Math.exp(-dt*turnRate))));p.rest=0}else turnErr=0
// velocidades por modo: voo cruzeiro/impulso, pousado devagar, nado fundo
const dep=world.depth(p.x,p.z);
const modeK=SP[p.k].fly?(p.air?(p.run?2.15:1.45):.55):SP[p.k].swim?(dep>.4?(p.run?1.55:1.18):.8):1-Math.min(.45,dep*.3);
const catchUp=(()=>{const ds=W.p.filter((o,i)=>o&&i!=me&&!o.off).map(o=>Math.hypot(o.x-p.x,o.z-p.z));return ds.length&&stage(sr.g)<2&&Math.min(...ds)>26?1.18:1})();
const top=going?SP[p.k].v*(.7+sr.g*.003)*(SP[p.k].fly||SP[p.k].swim?1:p.run?1.7:1)*legs(sr)*l*modeK*Math.max(.35,Math.cos(turnErr))*((sr.boostT||0)>0?1.45:1)*catchUp:0; // etapa2: freia na curva, como a IA
{const mp=moveProfile(p.k,sr.g);pace+=(top-pace)*(1-Math.exp(-dt*(top>pace?mp.accel*.75:mp.brake*.75)))} // etapa2: inercia de verdade por massa
if(sr.h<=0||paused||(!going&&pace<.4&&!p.air))pace=0;
if(pace>0){const nx=p.x+Math.sin(p.r)*pace*dt,nz=p.z+Math.cos(p.r)*pace*dt;
if(SP[p.k].fly&&p.air){const[fx,fz,hit]=flyCollide(p,world,nx,nz,1.1);p.x=fx;p.z=fz;
if(hit)pace*=.55}
else world.move(p,nx,nz,Math.min(9,SP[p.k].len),
SP[p.k].fly&&dep<=.25?undefined:modeOf(p.k))}
// vertical real do jogador (anfitriao e convidado, validado na rede)
if(SP[p.k].fly){const ev=stepFly(p,world,dt,{vert,forward:pace>2?1:0,stamina:sr.e});
if(ev.tookOff&&!hintFly){hintFly=1;found='Voando! Segure Subir p/ ganhar altura, Descer p/ pousar.';foundT=4}
if(ev.landed){found=ev.water?'Pousou na água. Subir decola de novo.':'Pousou.';foundT=2.5}
if(ev.ceiling&&foundT<.5){found='Altura máxima do voo.';foundT=2}}
else if(SP[p.k].swim){const ev=stepSwim(p,world,dt,{vert});
if(ev.submerged&&!hintSwim){hintSwim=1;found='Mergulhando! Subir volta à superfície p/ respirar.';foundT=4}
if(ev.breathUp&&foundT<.5){found='Sem fôlego de mergulho: subindo p/ respirar.';foundT=2.5}}
else p.y=H(p.x,p.z);
if(solo)bot(W,world,dt,env_);if(host)sim(W,world,dt,solo?true:[true,net.online(1),net.online(2)]);if((acc+=dt)>.08){acc=0;if(host)broadcast();else{send(net.move(p));send(net.pending())}}}
setInterval(()=>{if(closed||solo)return;
if(!host&&peer&&!document.hidden){if(conn?.open){send({t:'ping'});
 // ja dentro: silencio de 12 s = queda, retoma o slot
 if(got&&Date.now()-got>12000){got=Date.now();join()}}
 // 2.6.2: ainda conectando, NAO mata a negociacao ICE (em outra rede/4G
 // ela passa de 12 s; o vigia antigo reiniciava em loop e nunca entrava).
 // So desiste apos 45 s sem abrir, alternando a rota.
 else if(joinAt&&Date.now()-joinAt>45000){joinAt=Date.now();retryJoin()}}
if(!on)return;map.save();if(host){broadcast();save()}},1000);
let lastCall=0,focus=null,fishSeen={},abSeen={},fishHintState=null,fishSplashT=0,prevPos=null,atmoDay=.8,lastQc=null,lastEv=null,lastEvo=null,ambT=0,ambTree=null,motionF=0,motionShown=-1,motionT=0;
function camera(m,q,dt){const len=SP[q.k].len,g=scale(q),cave=world.caveAt(m.position.x,m.position.z),eye=eyeHeight(len,g);
rig.fp=!!cfg.fp;
if(rig.fp){ // 1a pessoa: olho na cabeca, corpo escondido (loop), olhar livre
rig.update(dt,desiredDistance({len,growth:g,dist:cfg.dist,zoom:rig.zoom,aspect:C.aspect,cave:!!cave}));
yaw=rig.yaw;pitch=rig.fpPitch;
const e=fpEye(len,g),fx=Math.sin(q.r),fz=Math.cos(q.r);
const ex=m.position.x+fx*e.fwd,ez=m.position.z+fz*e.fwd,ey=m.position.y+e.up;
C.position.set(ex,ey,ez);
const lx=Math.sin(yaw)*Math.cos(rig.fpPitch),lz=Math.cos(yaw)*Math.cos(rig.fpPitch);
C.lookAt(ex+lx*10,ey+Math.sin(rig.fpPitch)*10,ez+lz*10);
motionF=damp(motionF,0,3.4,dt);particles.setStretch(motionF);
if(Math.abs(C.fov-58)>.03){C.fov=damp(C.fov,58,4,dt);C.updateProjectionMatrix()}
return}
const desired=desiredDistance({len,growth:g,dist:cfg.dist,zoom:rig.zoom,aspect:C.aspect,cave:!!cave});
const pt=cave?Math.min(rig.pitch,.3):rig.pitch;
// foco suavizado com leve antecipação do movimento (não treme, não atrasa)
if(!focus||focus.distanceTo(m.position)>10){focus=m.position.clone();prevPos=m.position.clone();rig.dist=desired}
const vx=dt>0?(m.position.x-prevPos.x)/dt:0,vz=dt>0?(m.position.z-prevPos.z)/dt:0;prevPos.copy(m.position);
const vl=Math.hypot(vx,vz)||1,lead=Math.min(1.6,desired*.18,vl*.22);
const tx=m.position.x+vx/vl*lead,tz=m.position.z+vz/vl*lead;
const k=1-Math.exp(-dt*9);focus.x+=(tx-focus.x)*k;focus.z+=(tz-focus.z)*k;focus.y+=(m.position.y-focus.y)*k;
const px=focus.x,pz=focus.z,base=focus.y+eye;
// colisão: encolhe rápido se terreno/tronco/pedra tapar, volta devagar
const free=freeDistance({x:px,z:pz,base,yaw:rig.yaw,pitch:pt,desired,minDist:minDistance(len,g),
 heightAt:(x,z)=>H(x,z),obstaclesAt:(x,z)=>world.nearby(x,z,3)}); // sem trava na superficie: camera mergulha junto
rig.update(dt,free);yaw=rig.yaw;pitch=rig.pitch;
const fx=Math.sin(yaw),fz=Math.cos(yaw),sh=shoulder(len,g);
// ombro: câmera levemente ao lado, mira à frente do dino (vê o caminho)
const cx=px-fx*rig.dist*Math.cos(pt)+fz*sh,cz=pz-fz*rig.dist*Math.cos(pt)-fx*sh;
let cy=Math.max(H(cx,cz)+.6,base+rig.dist*Math.sin(pt));
if(cave)cy=Math.min(cy,cave.floor+6.5);
C.position.set(cx,cy,cz);
// tarefa 2: mira um pouco mais p/ baixo com a câmera mais alta — o
// dinossauro fica no centro contra o chão, caminho continua visível
C.lookAt(px+fx*len*g*.35,base-rig.dist*.13,pz+fz*len*g*.35);
// Cinema item 11: sensacao de velocidade sem pos-processamento —
// fator suavizado pela velocidade real; FOV abre proporcional,
// particulas alongam e a vinheta radial aperta nas bordas (blur de
// borda so no Alto, via CSS). Parado, tudo volta a zero.
const target=rig.dist>3?motionFactor({speed:Math.hypot(vl,q.vy||0),max:SP[q.k].v*2.2,run:q.run,quality:gfx.base}):0;
motionF=damp(motionF,target,target>motionF?2.6:3.4,dt);
if(motionF<.01)motionF=0;
particles.setStretch(motionF);
if(Math.abs(motionF-motionShown)>.015){motionShown=motionF;
const fx=$('fx');fx.style.setProperty('--speed',motionF.toFixed(3));
fx.classList.toggle('on',motionF>.05)}
const fov=fovFor(motionF);
if(Math.abs(C.fov-fov)>.03){C.fov=damp(C.fov,fov,4,dt);C.updateProjectionMatrix()}
// riscos de poeira atras das pernas/cauda correndo (peso, sem tapar)
motionT-=dt;
if(motionF>.35&&motionT<=0){motionT=.13;const p=host?W.p[0]:mine;
const fx2=Math.sin(p.r),fz2=Math.cos(p.r),dep=world.depth(p.x,p.z);
particles.burst(p.x-fx2*SP[q.k].len*.3,H(p.x,p.z)+.15,p.z-fz2*SP[q.k].len*.3,
dep>.08?'splash':'dust',.8,3,-fx2*vl*.35,-fz2*vl*.35)}}
const dinoPool=createPool(2);let frameNo=0;
function dino(list,i,e,k,dt,sc,show,dist=0){let d=list[i];
if(d&&d.k!==k){S.remove(d.o);dinoPool.give(d.k,d);d=list[i]=null}
// etapa3: longe alem da visao, a malha volta p/ o pool da especie
// (teto 2) em vez de ficar na cena invisivel; perto de novo, reusa.
if(d&&!show&&dist>gfx.view*1.25&&list===ai){S.remove(d.o);
 if(!dinoPool.give(k,d))d.o.traverse(n=>{for(const m of[n.material].flat())m?.dispose?.()});
 d=list[i]=null;return}
if(!d){if(!show)return;const pooled=dinoPool.take(k);
 d=list[i]=pooled||{k,o:makeDino(S,k,SP[k].len)};
 if(pooled){S.add(d.o);d.o.userData.first=true;d.o.visible=true}
 d.o.position.set(e.x,H(e.x,e.z),e.z);
d.o.userData.fx=(type,o,ent,u)=>{const dep=world.depth(o.position.x,o.position.z),wet=dep>.08,sc=Math.max(.5,SP[k].len*.16);
const x=o.position.x,z=o.position.z,gy=H(x,z),fx=Math.sin(ent.r),fz=Math.cos(ent.r);
// cinema item 9: superficie da pisada decide poeira x lama x respingo
const surf=stepSurface({depth:dep,biome:world.biome(x,z),wet:W?.wet||0});
const groundFx=surf=='splash'?'splash':surf;
const printSize=Math.max(.22,SP[k].len*.085*(ent.g?(.5+ent.g/100):1));
const nearCam=Math.hypot(x-C.position.x,z-C.position.z)<75;
if((type=='step'||type=='run')&&nearCam){u.printSide=(u.printSide||1)*-1;
scenery?.stamp(x,z,ent.r,printSize,u.printSide,type=='run'?1.15:1)}
if(type=='land'){particles.burst(x,gy,z,groundFx,sc*1.5,wet?22:16,-fx*u.v*.12,-fz*u.v*.12);
if(nearCam){scenery?.stamp(x,z,ent.r,printSize*1.15,1,1.3);scenery?.stamp(x,z,ent.r,printSize*1.15,-1,1.3)}}
else if(type=='takeoff')particles.burst(x,gy,z,groundFx,sc*1.2,wet?16:12,-fx*1.2,-fz*1.2);
else if(type=='skid')particles.burst(x,gy,z,groundFx,sc*1.3,14,fx*1.6,fz*1.6);
else if(type=='death')particles.burst(x,gy,z,groundFx,sc*1.8,20);
else if(type=='bite')particles.burst(x+fx*SP[k].len*.42,gy+SP[k].len*.16,z+fz*SP[k].len*.42,groundFx,sc*.9,8,fx*1.4,fz*1.4);
else if(type=='hit')particles.burst(x,gy+SP[k].len*.18,z,'hit',sc*1.1,12,-fx*1.2,-fz*1.2);
else if(type=='eat')particles.burst(x+fx*SP[k].len*.4,gy+SP[k].len*.1,z+fz*SP[k].len*.4,'leaf',sc,5);
else if(type=='drink'){if(wet)particles.burst(x+fx*SP[k].len*.4,world.level(x,z),z+fz*SP[k].len*.4,'splash',sc*.7,6)}
else if(type=='step'||type=='run'){if(!nearCam)return;
// pisada com peso: especie x crescimento x velocidade (palette)
const b=stepBurst({len:SP[k].len,growth:stageScale(ent.g||0),speed:u.v,
run:type=='run',surface:surf});
const y=surf=='splash'?world.level(x,z):gy;
particles.burst(x-fx*sc*.6,y,z-fz*sc*.6,b.type,b.scale,b.count,
-fx*u.v*.16,-fz*u.v*.16)}}}
if(d.o.visible=show){const dep=world.depth(e.x,e.z),wetF=dep>.04?.85:Math.min(1,W.wet*.75+W.rain*.35);
// etapa3: animacao em faixas — perto todo quadro, meio a cada 2, longe a
// cada 4, sempre com o dt acumulado (sem salto nem teleporte visual)
const u0=d.o.userData;u0.animAcc=(u0.animAcc||0)+dt;
if(frameNo%animEvery(dist)===(i%animEvery(dist))||u0.first){
 animate(d.o,e,Math.min(.12,u0.animAcc),sc,H,wetF,dep);u0.animAcc=0}
// cinema item 7: borrao de reflexo na agua esticado p/ a camera
const u=d.o.userData;
if(u.refl){const lvl=world.level(e.x,e.z),on=dep>.05&&lvl>-50&&gfx.water>0;
u.refl.visible=on;
if(on){const ang=Math.atan2(C.position.x-e.x,C.position.z-e.z),dd=ang-d.o.rotation.y;
const L=SP[k].len*(gfx.water>1?2.1:1.7);
u.refl.rotation.y=dd;
u.refl.position.set(Math.sin(dd)*SP[k].len*.18,(lvl+.04-d.o.position.y)/Math.max(sc,.2),Math.cos(dd)*SP[k].len*.18);
u.refl.scale.set(SP[k].len*.62,1,L);
u.refl.material.opacity=(gfx.water>1?.42:.34)*Math.min(1,dep*2.2)*
(.82+.18*Math.sin(performance.now()*.004+e.x))}}const cast=Math.hypot(e.x-C.position.x,e.z-C.position.z)<55;
if(d.o.userData.d&&d.cast!==cast){d.cast=cast;d.o.traverse(n=>{if(n.isSkinnedMesh)n.castShadow=cast})}}}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lastQuest='';
function hud(q,others){swapNotices();const o=others[0]?.p;const n=v=>Math.round(v);
// botoes contextuais + indicador de altitude/profundidade
{const p=host?W.p[0]:mine,vert2=!!(SP[q.k].fly||SP[q.k].swim);
for(const a of['up','down'])document.querySelector(`[data-a=${a}]`).style.display=vert2?'':'none';
const camB=document.querySelector('[data-a=cam]');
camB.classList.toggle('on',!!cfg.fp);
{const abB=document.querySelector('[data-a=abil]'),st=abilityState(q);
 if(abB){const lbl=abB.querySelector('.lbl');
  const txt=!st.unlocked?'★ '+st.falta+'%':st.cdLeft>0?'★ '+Math.ceil(st.cdLeft)+'s':'★ '+st.ab.n.split(' ')[0];
  if(lbl&&lbl.textContent!==txt)lbl.textContent=txt;
  abB.title=st.ab.n+' — '+st.ab.desc+(st.unlocked?' (tecla Q)':' Desbloqueia no Jovem.');
  abB.classList.toggle('abil-ready',st.ready);
  abB.classList.toggle('abil-locked',!st.unlocked)}}
camB.querySelector('.lbl').textContent=cfg.fp?'3ª pessoa':'1ª pessoa';
const alt=$('alt');let txt='';
if(SP[q.k].fly&&Number.isFinite(p.y)){const agl=Math.max(0,p.y-surfaceAt(world,p.x,p.z));
txt=p.air?'Altitude '+Math.round(agl)+' m':'Pousado · segure Subir p/ decolar'}
else if(SP[q.k].swim&&Number.isFinite(p.y)){const lvl=world.level(p.x,p.z),dep=lvl>-50?Math.max(0,lvl-p.y):0;
txt=dep>1.7?'Profundidade '+dep.toFixed(1).replace('.',',')+' m · respiração '+Math.round(q.br??100)+'%':'Na superfície · segure Descer p/ mergulhar'}
alt.hidden=!txt;if(txt&&alt.textContent!==txt)alt.textContent=txt}
// 1.11.1 aviso unico (#notice) com prioridade, nunca dois sobrepostos:
// peixe ao alcance > aviso temporario > cardume por perto
{const pr=$('prompt'),fd=$('found'),fh=fishHintState;
// etapa5: aviso de territorio (animal encarando e chamando) no aviso
// unico, abaixo do peixe ao alcance e acima do cardume
const terrWarn=W.a?.some(a=>a.h>0&&a.s=='Alert'&&a.kind=='call'&&[2,3,4,6,8].includes(a.k)&&Math.hypot(a.x-q.x,a.z-q.z)<48);
const ptxt=fh&&fh.catchable?(fh.fly?'🐟 Peixe ao alcance! Toque em ATACAR p/ fisgar no rasante':'🐟 Peixe ao alcance! Toque em ATACAR para pescar')
 :terrWarn?'⚠ Território defendido — recue ou prepare-se'
 :fh&&fh.near.dist<((q.revealT||0)>0?70:26)?(fh.fly&&fh.above>5?'🐟 Cardume abaixo a '+Math.round(fh.near.dist)+' m — desça rasante sobre a água até o anel ficar verde':'🐟 Cardume a '+Math.round(fh.near.dist)+' m — chegue perto até o anel ficar verde'):'';
const mostraPrompt=!!ptxt&&(!!fh?.catchable||terrWarn||foundT<=0);
pr.hidden=!mostraPrompt;pr.classList.toggle('ready',!!(fh&&fh.catchable));
if(mostraPrompt&&pr.textContent!==ptxt)pr.textContent=ptxt;
fd.textContent=!mostraPrompt&&foundT>0?found:'';
document.querySelector('[data-a=atk]').classList.toggle('fish-ready',!!(fh&&fh.catchable))}
const stg=stage(q.g),age=STAGES[stg],hour=(W.time*24)|0,min=((W.time*24%1)*6|0)*10;
const p=host?W.p[0]:mine,water=q.h>0&&env_.drink({...p});
// painel resumido (item 5): título, progresso+companheiro, lugar/hora/clima;
// sala/status só no multiplayer ou quando há problema; coordenadas ficam no mapa
const prog=stg<3?'faltam '+Math.ceil((stg+1)*25-q.g)+' p/ '+STAGES[stg+1]:'estágio máximo';
const comp=others.length?others.map(({p:o,name})=>esc(name||'Jogador')+' '+n(Math.hypot(o.x-p.x,o.z-p.z))+' m · vida '+n(o.h)+(o.off?' (fora)':'')).join(' · ')
 :'Aguardando jogadores… (sala p/ 3, compartilhe o código)';
const status=solo?'':host?(()=>{const onl=[1,2].filter(i=>net.online(i)).length,
 fora=others.filter(({p:o})=>o.off).map(({name})=>name||'Jogador');
 return 'Conectado · '+(1+onl)+'/3 jogadores'+(onl<2?' (cabe mais '+(2-onl)+')':'')+(fora.length?' · '+fora.join(', ')+' desconectado':'')})()
 :(!conn?.open?'Reconectando…':net.seen&&Date.now()-net.seen>60000?'Conexão perdida':paused?'Anfitrião fora do jogo: mundo pausado':Date.now()-got>3000?'Reconectando…':'Conectado · '+(W.p.filter(Boolean).length)+'/3 jogadores');
const alertas=[modelProblems(),saveFailed?'Não foi possível salvar o progresso neste aparelho.':'',!host&&net.q.length>=MAXQ?'Fila de ações cheia: aguarde a conexão.':'',
 water&&!fishHintState?.catchable?'Água ao alcance: Comer/Beber.':'',q.h<=0?'Você morreu. Toque em Comer/Beber para renascer.':''].filter(Boolean);
// tarefa 5: painel compacto — vida/fome/sede sempre; o resto (progresso,
// companheiro, lugar/hora/clima, energia, fôlego/crescimento/corpo) só
// expandido, quando muda de verdade ou quando fica baixo. Alertas sempre.
const corpo=100-Math.max(0,...Object.values(q.inj||{}));
const extra={energia:q.en??100,folego:q.e,corpo,cresc:stageProgress(q.g)*100,stg};
const aberto=$('panel').classList.contains('open');
const statusRuim=!solo&&status&&(!/^Conectado/.test(status)||/desconectado/.test(status));
// 1.11.1: essencial sempre (titulo + 4 barras finas); detalhe so no toque
// na setinha. Ferimento/folego baixo viram chip de alerta, nao painel grande.
const showExtra=aberto;
$('st').innerHTML=`<div class="st-title">${esc(SP[q.k].n)} · ${age} ${n(q.g)}%</div>`+
(showExtra?`<div>${prog} · ${comp}</div>`:'')+
(aberto?`<div>${esc(map.name(biome))} · ${String(hour).padStart(2,'0')}:${String(min).padStart(2,'0')} · ${esc(WEATHER[W.wx].n)}</div>`:'')+
(aberto?`<div>★ ${esc(abilityState(q).ab.n)}${abilityState(q).unlocked?' nv.'+abilityState(q).level:' (desbloqueia no Jovem)'} · cor ${esc(tintOf(q).n.toLowerCase())}, ${esc(STAGE_LOOK[stg].nome)}</div>`:'')+
((aberto||statusRuim)&&!solo?`<div class="st-status">Sala ${esc(code)} · ${status}</div>`:'')+
alertas.map(a=>`<div class="st-alert">${esc(a)}</div>`).join('');
const pct=v=>n(Math.max(0,Math.min(100,v)));
const bar=([ic,l,v,c])=>`<div class="bar" title="${l} ${pct(v)}%" role="img" aria-label="${l} ${pct(v)}%">${icon(ic)}<i><b style="width:${pct(v)}%;background:${v<20?'#ff5a3c':c}"></b></i><em>${pct(v)}</em></div>`;
const mini=([ic,l,v,c])=>`<div title="${l} ${pct(v)}%"><label>${icon(ic)}<span>${l}</span></label><i><b style="width:${pct(v)}%;background:${v<20&&ic!='cresc'?'#ff5a3c':c}"></b></i></div>`;
const al=[...alerts(q),...(q.e<25&&q.h>0?['Fôlego baixo']:[])];
$('bars').innerHTML=[['vida','Vida',q.h,'#e0604a'],['fome','Fome',q.f,'#e8a33d'],['sede','Sede',q.w,'#4db2e8'],['energia','Energia',extra.energia,'#ffd23a']].map(bar).join('')+
(showExtra?
`<div class="mini">${[['folego','Fôlego',q.e,'#a5d66d'],['cresc',stg<3?'p/ '+STAGES[stg+1]:'Crescido',extra.cresc,'#8fce62'],['corpo','Corpo',corpo,'#c9a0e8']].map(mini).join('')}</div>`:'')+
(al.length?`<em class="alerts">${esc(al.join(' · '))}</em>`:'');
document.documentElement.style.setProperty('--panelh',$('panel').offsetHeight+'px');
const wayTo=t=>heading(p,t.x,t.z);
const layer=meState(),ready=canLay(layer);$('egg').hidden=!(ready&&atNest(p))||!!tut;
const ev=eventInfo(W),qq=q.q;
// cadeia de missões (item 7): passo atual no resumo; T-Rex/ninho com
// direção, distância e estado (ovos) sempre visíveis numa linha
const qTxt=qq?(qq.chain?'Missão '+((q.qs||0)+1)+'/7: ':'Objetivo: ')+(qq.kind=='explore'?'Explore: ':'')+objectiveText(qq)+(qq.x!==undefined?' · '+wayTo(qq):qq.kind=='companion'&&o?' · '+wayTo(o):''):'';
const nest=ready&&!ev&&nestsOf(world).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
const eTxt=!ev?(nest?'Linhagem: ponha um ovo num ninho · '+wayTo(nest):''):ev.k=='trex'?'⚠ T-Rex se aproximando · '+wayTo(ev)+' · fuja ou se prepare':
ev.k=='ninho'?'Ninho em perigo: ovos '+(ev.eggs??3)+'/3 · '+wayTo(ev)+' · '+Math.ceil(ev.t)+' s':
'Evento: '+ev.n+' — '+ev.txt+' · '+wayTo(ev)+' · '+Math.ceil(ev.t/60)+' min';
$('quest').classList.toggle('danger',ev?.k=='trex');
const mysN=mysCount(q),clue=nextClue(q);
const mysTxt=clue?'✦ Mistérios '+mysN+'/'+MYS_TOTAL+' · pista: '+clue.clue:'✦ Todos os '+MYS_TOTAL+' mistérios descobertos!';
const urgente=ev&&(ev.k=='trex'||ev.k=='ninho');
const html=(qTxt?`<span class="q-main">${esc(qTxt)}</span>`:'')+(eTxt?`<small class="q-ev${urgente?' urgent':''}">${esc(eTxt)}</small>`:'')+`<small class="q-mys">${esc(mysTxt)}</small>`+
 '<span class="q-more" aria-hidden="true">⌄</span>';
// só reescreve quando muda (direção/distância mudam andando): mede se cortou
// para mostrar a setinha; texto completo fica no title/aria-label e ao tocar
if(html!==lastQuest){lastQuest=html;const el=$('quest');el.innerHTML=html;
 const full=[qTxt,eTxt,mysTxt].filter(Boolean).join('. ');
 el.title=full;el.setAttribute('aria-label',full?full+'. Toque para expandir ou recolher.':'Objetivo');
 el.classList.toggle('trunc',[...el.querySelectorAll('.q-main,small')].some(x=>x.scrollHeight>x.clientHeight+1))}}
// etapa3: diagnostico opcional + automatico em jogo
let diagT=0,fpsEma=60,fpsSum=0,fpsN=0,pingMs=null,pingT=0,autoT=0,autoCool=0,autoSum=0,autoN=0;
async function readPing(){try{const pc=conn?.peerConnection;if(!pc?.getStats){pingMs=null;return}
 const st=await pc.getStats();pingMs=null;
 st.forEach(r=>{if(r.type=='candidate-pair'&&(r.nominated||r.state=='succeeded')&&Number.isFinite(r.currentRoundTripTime))pingMs=Math.round(r.currentRoundTripTime*1000)})}catch{pingMs=null}}
function diagFrame(real){if(real>0&&real<1){fpsEma+=(1/real-fpsEma)*.05;fpsSum+=1/real;fpsN++;autoSum+=1/real;autoN++}
 if(quality=='auto'&&on){autoT+=real;autoCool-=real;
  if(autoT>4){const avg=autoN?autoSum/autoN:60;autoT=0;autoSum=0;autoN=0;
   const next=autoCool<=0?autoStep(autoLevel,avg):null;
   if(next){autoLevel=next;autoCool=10;setQuality('auto')}}}
 const el=$('diag');if(!el)return;el.hidden=!cfg.diag;if(!cfg.diag)return;
 diagT-=real;pingT-=real;if(pingT<=0){pingT=2;readPing()}
 if(diagT>0)return;diagT=.5;
 const info=R.info.render,active=ai.filter(d=>d&&d.o.visible).length,ms=modelStats();
 el.textContent=`FPS ${Math.round(fpsEma)} (média ${fpsN?Math.round(fpsSum/fpsN):'—'}) · ping ${pingMs===null?(solo?'solo':host?'anfitrião':'—'):pingMs+' ms'}\n`+
 `${info.calls} chamadas · ${Math.round(info.triangles/1000)}k triângulos · res ${pr.toFixed(2)}x\n`+
 `animais ativos ${active}/${W?.a.length??0} · pool ${dinoPool.size()} · ${gfx.label}\n`+
 `modelos ${ms.loaded}/${ms.total} (${(ms.bytesLoaded/1048576).toFixed(1)}/${(ms.bytesTotal/1048576).toFixed(1)} MB)`}
function loop(now){requestAnimationFrame(loop);
// etapa3: limite de FPS do personalizado (30/45/60) segura o quadro inteiro
if(gfx.fpsCap&&now-t0<1000/gfx.fpsCap-1)return;
const real=(now-t0)/1000,dt=Math.min(.05,real);t0=now;frameNo++;
if(on&&W&&world){step(dt);
const p=host?W.p[0]:mine,view=gfx.view;
W.p.forEach((q,i)=>{if(!q)return;const e=i==me&&!host?{...q,x:mine.x,z:mine.z,r:mine.r,run:mine.run,jump:mine.jump,jc:mine.jc,y:mine.y,vy:mine.vy,air:mine.air,br:mine.br}:q;dino(meshes,i,e,q.k,dt,scale(q),i==me||Math.hypot(q.x-p.x,q.z-p.z)<view)});
// só carrega, anima e desenha os animais por perto
const behind=(a,d)=>d>30&&((a.x-p.x)*Math.sin(yaw)+(a.z-p.z)*Math.cos(yaw))/d<0;
W.a.forEach((a,i)=>{const d=Math.hypot(a.x-p.x,(a.y??p.y)-(p.y??0),a.z-p.z);dino(ai,i,a,a.k,dt,(a.alfa?1.28:1)*(a.k==1?.8:1)*(a.sc??youngScale(i,a.k))*(a.h<=0?.7+.3*Math.min(1,a.m/meatOf(SP[a.k].hp)):1),d<view*.75&&!behind(a,Math.hypot(a.x-p.x,a.z-p.z)),d)});
if(meshes[me]?.o)meshes[me].o.visible=!cfg.fp; // 1a pessoa esconde o proprio corpo
const m=meshes[me]?.o,q=W.p[me],others=W.p.map((o,i)=>o&&i!=me?{p:o,name:names[i],slot:i}:null).filter(Boolean).sort((a,b)=>Math.hypot(a.p.x-p.x,a.p.z-p.z)-Math.hypot(b.p.x-p.x,b.p.z-p.z)),o=others[0]?.p;
life(dt,p,W.time);particles.update(dt);
{const threats=[...W.p.filter(Boolean),...W.a.filter(a=>FISH_EATERS.includes(a.k)&&a.h>0)];
fishRender?.update(dt,W,threats,p,gfx.base);
mysteryRender?.update(dt,W,W.p[me]||p,gfx.base);
// pesca obvia (1.11.0): anel no peixe mais perto, verde = pode morder
fishHintState=FISH_EATERS.includes(p.k)?fishHint(W,world,p):null;
if(fishHintState&&fishHintState.near.dist<((W.p[me]?.revealT||0)>0?90:34)){
  const f=fishHintState.catchFish||fishHintState.near;
  const lvl=world.level(f.x,f.z);
  fishRender?.mark(f.x,(lvl>-50?lvl:f.y)+.18,f.z,fishHintState.catchable?2:1);
  fishSplashT-=dt;
  if(fishSplashT<=0&&fishHintState.near.dist<32){fishSplashT=1.3;
    const n=fishHintState.near,nl=world.level(n.x,n.z);
    if(nl>-50&&nl-n.y<1.3)particles.burst(n.x,nl+.12,n.z,'splash',.8,7)}
}else fishRender?.mark(0,0,0,0);
for(const[id,e]of[...W.p.map((e,i)=>['p'+i,e]).filter(([,e])=>e),...W.a.map((e,i)=>['a'+i,e])]){
const seen=fishSeen[id]??(fishSeen[id]=e.fishN||0);
if((e.fishN||0)>seen){fishSeen[id]=e.fishN;
const fx=e.fishX??e.x,fz=e.fishZ??e.z;
if(Math.hypot(fx-p.x,fz-p.z)<90)particles.burst(fx,world.level(fx,fz)+.1,fz,'splash',1.3,16);
if(e===W.p[me]){found='Peixe! Fome +'+(e.fishGain||0);foundT=2.5;uiSound('ok');navigator.vibrate?.(30)}}}}
for(const[id,e]of W.p.map((e,i)=>['p'+i,e]).filter(([,e])=>e)){
const seenAb=abSeen[id]??(abSeen[id]=e.abSeq||0);
if((e.abSeq||0)>seenAb){abSeen[id]=e.abSeq;
particles.burst(e.x,(e.y??H(e.x,e.z))+1.2,e.z,'spark',Math.max(1,SP[e.k].len*.3),36);
if(e===W.p[me]){found='★ '+abilityState(e).ab.n+'!';foundT=2.5;uiSound('evo');navigator.vibrate?.([40,40,80])}}}
// cinema item 9: polen na luz + folhas caindo (arvore perto, cache 0,5 s)
ambT-=dt;if(ambT<=0){ambT=.5;const t=world.nearby(p.x,p.z,20)
.find(o=>['tall','tall2','ancient','small','palm','araucaria','swamp'].includes(o.kind));
ambTree=t?[t.x,t.z]:null}
particles.ambient(dt,{x:p.x,z:p.z,biome,day:atmoDay,wind:W.wind,H,
nearTree:!!ambTree,tree:ambTree,volcano:volcanoK(p.x,p.z)});
{const qq=W.p[me],ev=eventInfo(W);
if(qq){if(lastEvo===null)lastEvo=qq.evo||0;
else if((qq.evo||0)>lastEvo){lastEvo=qq.evo;lastQc=qq.qc||0; // crescer: celebração maior
found=qq.qmsg||'Você cresceu!';foundT=7;uiSound('evo');voice(qq.k,'chamada',p,p,.5);
navigator.vibrate?.([60,50,60,50,120]);
const sc=Math.max(1.2,SP[qq.k].len*.3);
particles.burst(p.x,H(p.x,p.z)+1,p.z,'spark',sc,64);
particles.burst(p.x,H(p.x,p.z)+2.2,p.z,'spark',sc*.8,40);
particles.burst(p.x,H(p.x,p.z)+.4,p.z,'leaf',sc,22)}
else if(lastQc===null)lastQc=qq.qc||0;else if((qq.qc||0)>lastQc){lastQc=qq.qc;
found=qq.qmsg||'Objetivo cumprido!';foundT=5;uiSound('win');navigator.vibrate?.([40,60,40]);
particles.burst(p.x,H(p.x,p.z)+1,p.z,'spark',Math.max(1,SP[qq.k].len*.22),42)}}
if(lastEv===null)lastEv=W.ev?.id||0;else if(ev&&ev.id>lastEv){lastEv=ev.id;
if(ev.k=='trex'){found='⚠ Rugido distante… um T-Rex vem nesta direção!';foundT=7;
uiSound('alarm');voice(3,'longa',{x:ev.x,z:ev.z},p,.85);navigator.vibrate?.([90,60,90])}
else if(ev.k=='ninho'){found='Ninho em perigo! Predadores rondam os ovos — defenda o ninho.';foundT=7;
uiSound('ok');navigator.vibrate?.([50,50,50])}
else{found='Evento na ilha: '+ev.n+' — '+ev.txt;foundT=6;uiSound('ok')}}}if(q){if(q.h<hp-2){$('fx').classList.add('hit');setTimeout(()=>$('fx').classList.remove('hit'),250);navigator.vibrate?.(60)}hp=q.h}
sfx(dt,[...W.p.flatMap((c,i)=>c?[['p'+i,i==me&&!host?{...c,x:mine.x,z:mine.z}:c,SP[c.k].len*scale(c)]]:[]),...W.a.map((a,i)=>['a'+i,a,SP[a.k].len])],p,yaw,world,q?.e,{biome,time:W.time,day:atmoDay,rain:W.rain,wind:W.wind,fog:W.fog,bolt:W.bolt,volcano:volcanoK(p.x,p.z),meId:'p'+me});
// 2.5.3: atmosfera/luz roda TODO quadro p/ anfitriao e convidado, fora do
// if(m&&q) — convidado nunca fica com luz/ceu do estado inicial (preto)
biome=world.biome(p.x,p.z);
{const lvl=world.level(C.position.x,C.position.z);
const target=lvl>-50&&C.position.y<lvl-.15?1:0;
under+=(target-under)*Math.min(1,dt*5);if(Math.abs(under-target)<.02)under=target;
$('fx').classList.toggle('uw',under>.4)}
const atmoOut=atmo.update(W,p,biome,dt,under);atmoDay=atmoOut.day;
{const gr=atmoOut.grade,key=gfx.base+gr.exposure+'/'+gr.saturation+'/'+gr.vignette;
if(key!==gradeKey){gradeKey=key;R.toneMappingExposure=gr.exposure;
R.domElement.style.filter=`saturate(${gr.saturation}) contrast(${gr.contrast})`; // cor igual p/ todos
$('fx').style.setProperty('--vig',gr.vignette)}}
if(m&&q){camera(m,q,dt);
scenery.update(p.x,p.z,yaw,W.b,dt,{size:SP[q.k].len*scale(q),swimming:world.depth(p.x,p.z)>.35&&!p.air,y:p.y}); // etapa4: esteira exata por porte
foundT-=dt;const f=map.explore(p.x,p.z);if(f&&foundT<1){found='Descoberto: '+f;foundT=4}for(const{p:o}of others)if(!o.off)map.explore(o.x,o.z); // descoberta não atropela banner fresco
if((hudT+=dt)>.2){hudT=0;hud(q,others);map.drawCompass(yaw,p,others);if(mapOn)map.draw(p,others,null,W.p[me]?.mys?.found||[])}}}
R.render(S,C);if(!(on&&W&&world))diagFrame(real);
if(on&&W&&world){const p=meState();if(p){tutorialFrame(dt);combat.update(dt,{W,p,C,mine:meshes[me]?.o,meshes:ai.map(d=>d&&d.o.visible?d:null),H,now:now/1000,host,world})}
perfFrame(real*1000);diagFrame(real)}
// resolução adaptativa
fr++;ft+=Math.min(1,real);if(ft>3){const f=fr/ft;pr=Math.max(Math.min(.6,maxPr),Math.min(maxPr,pr+(f<28?-.2:f>52?.1:0)));R.setPixelRatio(pr);size();fr=ft=0}}
$('bt-legacy').onclick=openLegacy;
$('bt-tut').onclick=()=>{if(on)startTutorial()};
$('bt-perf').onclick=startPerf;$('bt-report').onclick=()=>{$('cfg').style.display='none';showReport()};
if(location.search.includes('debug'))window.bruma=()=>({solo,host,me,names,code,tut,save,W,meshes,ai,world,scenery,atmo,map,R,renderer:R,mine,particles,preview,fish:()=>fishRender?.stats(),fishField:()=>fishRender?.field,fishHint:()=>fishHintState,mysteries:()=>mysteryRender?.stats(),dropConn:()=>{try{conn?.close()}catch{}},netInfo:()=>({tries,joinAt,got,peerId:peer?.id,disconnected:peer?.disconnected,connOpen:!!conn?.open,ice:conn?.peerConnection?.iceConnectionState,conns:[...conns.keys()]}),get motion(){return motionF},get yaw(){return yaw},get under(){return under},look(y,p){rig.targetYaw=y;if(p!=null)rig.targetPitch=p},rig,camera:C,quality:()=>quality,gfx:()=>gfx,pool:()=>dinoPool.size(),models:modelStats,act,vert:v=>vertHold=v,fp:v=>{cfg.fp=v?1:0;rig.fp=!!v},teleport:(x,z,y)=>{const p=host?W.p[0]:mine;p.x=x;p.z=z;if(y!==undefined)p.y=y;if(host)for(const q of W.p.slice(1))if(q)q.tp=(q.tp||0)+1}});requestAnimationFrame(loop);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
let ip;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('inst').hidden=false});$('inst').onclick=()=>ip.prompt();
addEventListener('offline',()=>say('Sem internet: a partida precisa de conexão.'));
