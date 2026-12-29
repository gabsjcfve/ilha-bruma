// QA headless 1.11.0: pesca de verdade (botao Atacar e Comer/Beber reais,
// superficie/mergulho, plesiossauro/espinossauro) + misterios descobertos
// andando/nadando/mergulhando + mapa + lua cheia nos cristais.
// Uso: node testes/qa-misterios.mjs [rotulo]   |   modo "antes":
// BRUMA_ROOT=~/workspace/ilha-bruma-backup-pre-misterios node testes/qa-misterios.mjs antes
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const HERE=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ROOT=process.env.BRUMA_ROOT||HERE;
const ANTES=process.argv[2]=='antes';
const OUT=path.join(HERE,'capturas','qa-1110');
fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);
 if(p=='/')p='/index.html';const f=path.join(ROOT,p);
 if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});
 fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
 args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:760,height:360},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(HERE,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
 const rel=r.request().url().split('three@0.160.0/')[1];
 r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
const errs=[],info={passos:[],antes:ANTES};
g.on('pageerror',e=>errs.push(String(e)));
g.on('dialog',d=>d.accept());
const shot=async nome=>{await g.screenshot({path:path.join(OUT,nome+'.png')});info.passos.push(nome);console.log('shot',nome)};
const estado=()=>g.evaluate(()=>{const{W,world,fishHint}=bruma();const p=W.p[0];
 const fh=fishHint?fishHint():null;
 return{k:p.k,x:+p.x.toFixed(1),z:+p.z.toFixed(1),y:+p.y.toFixed(1),
  nivel:world.level(p.x,p.z),prof:+(world.level(p.x,p.z)-p.y).toFixed(1),
  fishN:p.fishN||0,fome:Math.round(p.f),sede:Math.round(p.w),e:Math.round(p.e),
  mys:p.mys?.found||[],qmsg:p.qmsg||'',
  prompt:document.getElementById('prompt')?.textContent||'',
  promptVisivel:!(document.getElementById('prompt')?.hidden??true),
  atkPronto:document.querySelector('[data-a=atk]').classList.contains('fish-ready'),
  hint:fh?{dist:+fh.near.dist.toFixed(1),catchable:fh.catchable}:null}});
const espera=async(fn,rotulo,ms=150000)=>{const t0=Date.now();
 while(Date.now()-t0<ms){if(await g.evaluate(fn))return true;await g.waitForTimeout(600)}
 throw Error('timeout: '+rotulo+' estado='+JSON.stringify(await estado()))};
async function start(k){
 await g.goto(U+'index.html?debug');await g.waitForTimeout(5000);
 await g.evaluate(()=>{localStorage.clear();localStorage['bruma-tut']='1'});
 await g.goto(U+'index.html?debug');await g.waitForTimeout(5000);
 await g.click(`.sp-card[data-k="${k}"]`);
 await g.selectOption('#q','low');
 await g.click('#solo');
 await g.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[0]');
 await g.waitForTimeout(8000);
 await g.evaluate(()=>{const{W}=bruma();W.time=.42;W.wx='limpo';W.rain=0;W.cloud=0;W.fog=0;
  const p=W.p[0];p.f=40;p.w=90;p.e=100;p.h=100;
  document.getElementById('tut').hidden=true});
 await g.waitForTimeout(1200);
}
// posiciona perto do alvo e anda de verdade (W) na direcao dele
async function andarAte(tx,tz,distIni,cond,rotulo){
 await g.evaluate(([tx,tz,d])=>{const{W,world,look}=bruma();const p=W.p[0];
  const dx=p.x-tx,dz=p.z-tz,l=Math.hypot(dx,dz)||1;
  p.x=tx+dx/l*d;p.z=tz+dz/l*d;
  if(p.k==8)p.y=world.level(p.x,p.z)-.55;else p.y=world.H(p.x,p.z);
  p.r=Math.atan2(tx-p.x,tz-p.z);look(p.r,.34);p.e=100},[tx,tz,distIni]);
 await g.waitForTimeout(900);
 await g.keyboard.down('KeyW');
 try{await espera(cond,rotulo)}finally{await g.keyboard.up('KeyW')}
}
if(ANTES){
 // 1.10.0: espinossauro na margem do Lago Espelho tentando pescar
 await start(6);
 await g.evaluate(()=>{const{W,world,look}=bruma();const p=W.p[0];
  p.x=112;p.z=68;p.y=world.H(p.x,p.z);p.r=Math.atan2(73-p.x,61-p.z);look(p.r,.34)});
 await g.waitForTimeout(1500);
 for(let i=0;i<3;i++){await g.click('[data-a=atk]');await g.waitForTimeout(2500)}
 info.antesEspino=await estado();
 await shot('antes-espino-lago-espelho-sem-peixe');
 console.log('ANTES',JSON.stringify(info.antesEspino));
 if(info.antesEspino.fishN!==0)throw Error('antes: pescou?! reavaliar diagnostico');
}else{
// ---- plesiossauro: superficie ----
await start(8);
info.inicioPlesio=await estado();
const escola=await g.evaluate(()=>{const s=bruma().fishField().schools[0];return{x:s.x,z:s.z}});
info.escolaMargem=escola;
// chega nadando: primeiro o aviso amarelo, depois anel verde
await g.evaluate(([x,z])=>{const{W,world,look}=bruma();const p=W.p[0];
 p.x=x-24;p.z=z;p.y=world.level(p.x,p.z)-.55;p.r=Math.PI/2;look(p.r,.34)},[escola.x,escola.z]);
await g.waitForTimeout(1500);
await g.keyboard.down('KeyW');
await espera(()=>{const h=bruma().fishHint();return h&&h.near.dist<22&&!h.catchable},'cardume perto (amarelo)');
await shot('peixe-cardume-perto');
await espera(()=>bruma().fishHint()?.catchable,'anel verde plesio superficie');
await g.keyboard.up('KeyW');
await g.waitForTimeout(700);
info.anelVerde=await estado();
await shot('peixe-anel-verde-prompt');
const fomeAntes=info.anelVerde.fome;
await g.click('[data-a=atk]'); // botao real
await espera(()=>bruma().W.p[0].fishN>=1,'plesio comeu peixe no Atacar',60000);
await g.waitForTimeout(900);
info.plesioComeu=await estado();
await shot('peixe-comido-plesio');
if(!(info.plesioComeu.fome>fomeAntes))throw Error('fome nao subiu');
// ---- plesiossauro: mergulho pescando ----
await g.evaluate(()=>{const{W,world,look}=bruma();const p=W.p[0];
 const s=bruma().fishField().schools[1];p.x=s.x-10;p.z=s.z;p.y=world.level(p.x,p.z)-.55;
 p.r=Math.PI/2;look(p.r,.2);p.e=100;p.br=100});
await g.waitForTimeout(1000);
await g.keyboard.down('KeyX'); // Descer (mergulha)
await g.keyboard.down('KeyW');
await espera(()=>{const{W,world}=bruma();const p=W.p[0];
 return world.level(p.x,p.z)-p.y>2.2&&bruma().fishHint()?.catchable},'mergulhado e ao alcance');
await g.keyboard.up('KeyW');await g.keyboard.up('KeyX'); // flutuacao neutra segura a profundidade
info.mergulho=await estado();
await shot('peixe-pesca-mergulho');
for(let i=0;i<6;i++){await g.click('[data-a=atk]');await g.waitForTimeout(3500);
 if(await g.evaluate(()=>bruma().W.p[0].fishN>=2))break;
 // corrige profundidade/posicao como jogador: sobe um pouco e avanca
 await g.keyboard.down('Space');await g.waitForTimeout(1200);await g.keyboard.up('Space');
 await g.keyboard.down('KeyW');await g.waitForTimeout(1800);await g.keyboard.up('KeyW')}
await espera(()=>bruma().W.p[0].fishN>=2,'plesio comeu mergulhando',30000);
info.plesioMergulhoComeu=await estado();
// ---- misterio submerso: arco (mergulhando de verdade) ----
await g.evaluate(()=>{const{W,world,look}=bruma();const p=W.p[0];
 p.x=78;p.z=44;p.y=world.level(p.x,p.z)-.55;p.r=0;look(0,.2);p.br=100;p.e=100});
await g.waitForTimeout(900);
await g.keyboard.down('KeyX');await g.keyboard.down('KeyW');
await espera(()=>bruma().W.p[0].mys?.found.includes('arco'),'descobriu arco mergulhando');
await g.keyboard.up('KeyW');
await g.waitForTimeout(800);
info.arco=await estado();
await shot('misterio-arco-submerso');
await g.keyboard.up('KeyX');
// ---- misterio nadando: naufragio ----
await andarAte(-660,470,42,()=>bruma().W.p[0].mys?.found.includes('naufragio'),'descobriu naufragio nadando');
await g.waitForTimeout(900);
info.naufragio=await estado();
await shot('misterio-naufragio');
// ---- espinossauro: margem do Lago Espelho ----
await start(6);
await g.evaluate(()=>{const{W,world,look}=bruma();const p=W.p[0];
 const s=bruma().fishField().schools[0];
 p.x=s.x+16;p.z=s.z;p.y=world.H(p.x,p.z);p.r=Math.atan2(s.x-p.x,s.z-p.z);look(p.r,.34);p.e=100});
await g.waitForTimeout(1200);
await g.keyboard.down('KeyW');
await espera(()=>bruma().fishHint()?.catchable,'anel verde espino na margem');
await g.keyboard.up('KeyW');
await g.waitForTimeout(700);
info.espinoAnel=await estado();
await shot('peixe-espino-margem-anel-verde');
await g.click('[data-a=atk]');
await espera(()=>bruma().W.p[0].fishN>=1,'espino comeu peixe no Atacar',60000);
info.espinoComeu=await estado();
await shot('peixe-comido-espino');
// Comer/Beber tambem pesca
await g.evaluate(()=>{const p=bruma().W.p[0];p.f=40;p.w=95;p.e=100;p.ec=0});
await g.keyboard.down('KeyW');
await espera(()=>bruma().fishHint()?.catchable,'anel verde de novo (use)');
await g.keyboard.up('KeyW');
await g.waitForTimeout(600);
await g.click('[data-a=use]');
await espera(()=>bruma().W.p[0].fishN>=2,'espino pescou no Comer/Beber',60000);
info.espinoUse=await estado();
// ---- misterio a pe: ruinas ----
await andarAte(-40,150,44,()=>bruma().W.p[0].mys?.found.includes('ruinas'),'descobriu ruinas andando');
await g.waitForTimeout(900);
info.ruinas=await estado();
await shot('misterio-ruinas');
// ---- cristais na lua cheia (evento dinamico) ----
await g.evaluate(()=>{const{W,world,look}=bruma();const p=W.p[0];
 W.time=.86;W.ev.k='luacheia';W.ev.t=150;W.ev.id=(W.ev.id||0)+1;
 // dentro da gruta, a 26 m dos cristais, andando pelo eixo da caverna
 p.x=-673+14.3;p.z=-380+21.6;p.y=world.H(p.x,p.z);
 p.r=Math.atan2(-673-p.x,-380-p.z);look(p.r,.3);p.e=100});
await g.waitForTimeout(1000);
await g.keyboard.down('KeyW');
await espera(()=>bruma().W.p[0].mys?.found.includes('cristais'),'descobriu cristais na lua cheia');
await g.keyboard.up('KeyW');
await g.waitForTimeout(1000);
info.cristais=await estado();
await shot('misterio-cristais-lua-cheia');
// ---- mapa com descobertos ----
await g.evaluate(()=>{const{W}=bruma();W.time=.42;W.ev.k=''});
await g.click('[data-a=map]');
await g.waitForTimeout(2200);
await shot('mapa-misterios-descobertos');
info.mapa=await estado();
}
info.erros=errs;
fs.writeFileSync(path.join(OUT,ANTES?'info-antes.json':'info-qa.json'),JSON.stringify(info,null,1));
await b.close();srv.close();
console.log(JSON.stringify(info,null,1));
if(errs.length)throw Error('erros de pagina: '+errs.join(' | '));
console.log(ANTES?'QA ANTES OK':'QA OK');
