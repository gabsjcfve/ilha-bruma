// QA headless 1.10.0: joga de verdade (voo, montanha, camera 360/zoom,
// 1a pessoa nos 3 modos, pouso, lugar novo, mapa, mergulho e pesca).
// Uso: node testes/qa-voo-nado.mjs [rotulo]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas',process.argv[2]||'qa-1100');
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
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
 const rel=r.request().url().split('three@0.160.0/')[1];
 r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
const errs=[],info={passos:[]};
g.on('pageerror',e=>errs.push(String(e)));
g.on('dialog',d=>d.accept());
const shot=async nome=>{await g.screenshot({path:path.join(OUT,nome+'.png')});info.passos.push(nome)};
const estado=()=>g.evaluate(()=>{const{W,world,rig,camera,meshes,under}=bruma();
 const p=W.p[0];return{k:p.k,x:+p.x.toFixed(1),z:+p.z.toFixed(1),y:+p.y.toFixed(1),
  chao:+world.H(p.x,p.z).toFixed(1),nivel:world.level(p.x,p.z),air:p.air,vy:+(p.vy||0).toFixed(1),
  br:Math.round(p.br??100),fishN:p.fishN||0,fp:rig.fp,zoom:+rig.targetZoom.toFixed(2),
  yaw:+rig.targetYaw.toFixed(2),pitch:+rig.targetPitch.toFixed(2),under:+under.toFixed(2),
  camY:+camera.position.y.toFixed(1),corpoVisivel:meshes[0]?.o.visible,
  alt:document.getElementById('alt').textContent,
  upVisivel:document.querySelector('[data-a=up]').style.display!=='none'}});
const espera=async(fn,rotulo,ms=90000)=>{const t0=Date.now();
 while(Date.now()-t0<ms){if(await g.evaluate(fn))return true;await g.waitForTimeout(500)}
 throw Error('timeout: '+rotulo)};
async function start(k){
 await g.goto(U+'index.html?debug');await g.waitForTimeout(6000);
 await g.evaluate(()=>{localStorage.clear();localStorage['bruma-tut']='1'});
 await g.goto(U+'index.html?debug');await g.waitForTimeout(6000);
 await g.click(`.sp-card[data-k="${k}"]`);
 await g.selectOption('#q','low');
 await g.click('#solo');
 await g.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[0]');
 await g.waitForTimeout(9000);
 await g.evaluate(()=>{const{W}=bruma();W.time=.42;W.wx='limpo';W.rain=0;W.cloud=0;W.fog=0;
  document.getElementById('tut').hidden=true});
 await g.waitForTimeout(1500);
}
// ---- voo ----
await start(7);
info.inicio=await estado();
await g.keyboard.down('KeyW');
await g.evaluate(()=>bruma().vert(1));
for(let i=0;i<24;i++){await g.waitForTimeout(5000);const e=await estado();
 console.log('voo',i,JSON.stringify(e));
 if(e.air&&e.y>e.chao+17)break;
 if(i==23)throw Error('timeout ganhar altura '+JSON.stringify(e))}
await g.evaluate(()=>bruma().vert(0));
await g.waitForTimeout(2500);await shot('voo-alto');info.vooAlto=await estado();
// montanha: voa p/ a serra subindo com o relevo
await g.evaluate(()=>{const{W,world,look}=bruma();const p=W.p[0];
 p.x=-250;p.z=-80;p.y=world.H(-250,-80)+26;p.air=1;p.r=Math.PI;p.e=100;look(Math.PI,.3)});
await g.evaluate(()=>bruma().vert(1));
await g.waitForTimeout(6000);
await shot('voo-montanha');info.montanha=await estado();
await g.keyboard.up('KeyW');await g.evaluate(()=>bruma().vert(0));
// camera 360 + zoom
await g.evaluate(()=>{const{rig}=bruma();rig.turn(900,120,1);rig.setZoom(2.6,9)});
await g.waitForTimeout(2500);await shot('camera-360-zoom');info.camera=await estado();
await g.evaluate(()=>bruma().act('ctr'));await g.waitForTimeout(1500);
info.recentrado=await estado();
// 1a pessoa voando
await g.evaluate(()=>bruma().fp(true));await g.waitForTimeout(2000);
await shot('primeira-pessoa-voo');info.fpVoo=await estado();
await g.evaluate(()=>bruma().fp(false));
// pouso (baixa a altitude p/ o QA nao esperar o swiftshader)
await g.evaluate(()=>{const{W,world}=bruma();W.p[0].y=world.H(W.p[0].x,W.p[0].z)+10;bruma().vert(-1)});
await espera(()=>!bruma().W.p[0].air,'pousar',120000);
await g.evaluate(()=>bruma().vert(0));await g.waitForTimeout(1500);
info.pouso=await estado();
// lugar novo: Planalto das Samambaias
await g.evaluate(()=>{const{W,world,look,teleport,rig}=bruma();
 teleport(748,-202,world.H(748,-202)+40);W.p[0].air=1;W.p[0].vy=0;W.p[0].r=-2.39;look(-2.39,.5);rig.setZoom(1.6,9);W.time=.42});
await g.waitForTimeout(9000);await shot('lugar-novo-canio');info.planalto=await estado();
// mapa com marcos novos descobertos
await g.evaluate(()=>{const{map}=bruma();
 for(const[x,z]of[[4,-20],[78,68],[690,600],[700,-255],[-612,-402],[-140,790],[-578,412],[90,-785]])
  map.explore(x,z)});
await g.click('[data-a=map]');
await g.evaluate(()=>{const{map,W}=bruma();map.draw(W.p[0],W.p[1],'Companheiro')});
await g.waitForTimeout(1500);
await shot('mapa-1840');
info.mapa=await g.evaluate(()=>({marcos:[...bruma().map.found]}));
await g.click('[data-a=map]');
// ---- nado ----
await start(8);
info.nadoInicio=await estado();
await g.evaluate(()=>{const{W,rig,look}=bruma();W.p[0].r=0;look(0,-.15);rig.setZoom(.55,10)});
await g.evaluate(()=>bruma().vert(-1));
await espera(()=>{const{W,world}=bruma();return world.level(W.p[0].x,W.p[0].z)-W.p[0].y>2.2},'mergulhar');
await g.evaluate(()=>bruma().vert(0));
await g.keyboard.down('KeyW');await g.waitForTimeout(3500);await g.keyboard.up('KeyW');
await shot('submerso');info.submerso=await estado();
// pesca mergulhando: vai ao cardume e ataca na profundidade
info.pesca=await g.evaluate(()=>{const{W,world,fishField}=bruma();const p=W.p[0];
 const s=fishField().schools[0];p.x=s.x;p.z=s.z;p.y=world.level(s.x,s.z)-2;p.br=100;
 return{escola:[Math.round(s.x),Math.round(s.z)],fishN0:p.fishN||0}});
for(let i=0;i<14;i++){await g.evaluate(()=>{const{W,world,act}=bruma();const p=W.p[0];
  p.y=world.level(p.x,p.z)-1.6;p.br=100;p.cd=0;p.e=100;act('atk')});
 await g.waitForTimeout(1100);
 if((await estado()).fishN>info.pesca.fishN0)break}
info.pesca.fishN1=(await estado()).fishN;
await shot('pesca-mergulho');
// 1a pessoa nadando
await g.evaluate(()=>bruma().fp(true));await g.waitForTimeout(2000);
await shot('primeira-pessoa-nado');info.fpNado=await estado();
await g.evaluate(()=>bruma().fp(false));
// volta a superficie
await g.evaluate(()=>bruma().vert(1));
await espera(()=>{const{W,world}=bruma();return world.level(W.p[0].x,W.p[0].z)-W.p[0].y<1},'voltar a superficie');
await g.evaluate(()=>bruma().vert(0));info.superficie=await estado();
// ---- 1a pessoa andando ----
await start(0);
await g.evaluate(()=>bruma().fp(true));
await g.keyboard.down('KeyW');await g.waitForTimeout(3500);await g.keyboard.up('KeyW');
await shot('primeira-pessoa-andar');info.fpAndar=await estado();
info.erros=errs.slice(0,8);
fs.writeFileSync(path.join(OUT,'info-qa.json'),JSON.stringify(info,null,1));
console.log(JSON.stringify(info,null,1));
await b.close();srv.close();
const falhas=[];
if(!(info.vooAlto.air&&info.vooAlto.y>info.vooAlto.chao+14))falhas.push('voo alto');
if(!(info.montanha.y>=info.montanha.chao-1))falhas.push('montanha atravessada');
if(info.camera.zoom<2.5)falhas.push('zoom');
if(info.fpVoo.corpoVisivel!==false||info.fpNado.corpoVisivel!==false||info.fpAndar.corpoVisivel!==false)
 falhas.push('corpo visivel na 1a pessoa');
if(info.pouso.air)falhas.push('pouso');
if(!(info.submerso.nivel-info.submerso.y>1.8))falhas.push('mergulho');
if(!(info.pesca.fishN1>info.pesca.fishN0))falhas.push('pesca mergulhando');
if(errs.length)falhas.push('erros de pagina: '+errs[0]);
if(falhas.length){console.error('QA FALHOU:',falhas.join('; '));process.exit(1)}
console.log('QA OK');
