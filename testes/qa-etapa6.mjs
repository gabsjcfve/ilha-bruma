// QA Etapa 6: pterodáctilo pescando em voo rasante (Atacar real),
// habilidade de 3 espécies, filhote x adulto lado a lado. Cenas via debug.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','etapa6');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];
const cx=await b.newContext({viewport:{width:915,height:412},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
r.fulfill({path:path.join('/tmp/three160',rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'index.html?debug');await g.waitForTimeout(4000);
await g.evaluate(()=>{localStorage['bruma-tut']='1';localStorage.removeItem('bruma-q');
 document.getElementById('sp').value='7'});
await g.click('#solo');await g.waitForFunction('window.bruma&&bruma().W',{timeout:120000});
await g.waitForTimeout(3000);
// --- pesca em voo rasante: sobre o cardume, anel verde, Atacar real
const setup=await g.evaluate(()=>{const B=bruma(),W=B.W,p=W.p[0];
 const s=B.fishField().schools[0],lvl=B.world.level(s.x,s.z);
 p.g=60;p.f=40;p.e=100;p.air=1;p.vert=0;
 B.teleport(s.x,s.z,lvl+1.6);p.r=0;p.vy=0;
 if(W.p[1]){W.p[1].x=s.x+30;W.p[1].z=s.z+30}
 return{sx:s.x,sz:s.z,lvl,f:p.f}});
console.log('rasante sobre cardume:',JSON.stringify(setup));
await g.waitForTimeout(2500);
const hint=await g.evaluate(()=>({hint:bruma().fishHint(),
 prompt:document.getElementById('prompt').textContent,
 abil:document.querySelector('[data-a=abil] .lbl')?.textContent}));
console.log('anel/prompt:',JSON.stringify(hint));
await g.screenshot({path:path.join(OUT,'ptero-rasante-anel-verde.png')});
await g.evaluate(()=>{const B=bruma(),p=B.W.p[0],s=B.fishField().schools[0];
 p.air=1;p.vy=0;B.teleport(s.x,s.z,B.world.level(s.x,s.z)+1.6)});
await g.waitForTimeout(700);
console.log('hint2:',JSON.stringify(await g.evaluate(()=>({hint:bruma().fishHint(),
 prompt:document.getElementById('prompt').textContent}))));
await g.screenshot({path:path.join(OUT,'ptero-rasante-anel-verde.png')});
await g.click('[data-a=atk]');
await g.waitForTimeout(1500);
const pescou=await g.evaluate(()=>{const p=bruma().W.p[0];
 return{fishN:p.fishN||0,f:Math.round(p.f),stats:p.stats?.fish,air:p.air,
 found:document.getElementById('found').textContent}});
console.log('pescou voando:',JSON.stringify(pescou));
await g.screenshot({path:path.join(OUT,'ptero-peixe-comido.png')});
// --- habilidade do ptero (reconhecimento)
await g.evaluate(()=>{const p=bruma().W.p[0];p.e=80;p.abCd=0});
await g.click('[data-a=abil]');await g.waitForTimeout(1200);
console.log('habilidade ptero:',JSON.stringify(await g.evaluate(()=>{
 const p=bruma().W.p[0];return{abSeq:p.abSeq,revealT:Math.round(p.revealT||0),
 found:document.getElementById('found').textContent}})));
// --- habilidade do T-Rex (devastadora) trocando a espécie via debug
await g.evaluate(()=>{const B=bruma(),W=B.W,p=W.p[0];
 p.k=3;p.g=60;p.e=100;p.abCd=0;p.air=0;B.teleport(8,-20);
 const t=W.a[0];Object.assign(t,{x:p.x,z:p.z+5,h:200,m:50,s:'Idle',tk:99});
 if(W.p[1]){W.p[1].k=3;W.p[1].x=p.x+25;W.p[1].z=p.z}});
await g.waitForTimeout(4000);
const antes=await g.evaluate(()=>bruma().W.a[0].h);
await g.click('[data-a=abil]');await g.waitForTimeout(1200);
console.log('habilidade trex:',JSON.stringify({antes,
 depois:await g.evaluate(()=>Math.round(bruma().W.a[0].h)),
 found:await g.evaluate(()=>document.getElementById('found').textContent)}));
await g.screenshot({path:path.join(OUT,'trex-habilidade.png')});
// --- filhote x adulto lado a lado (tricerátopo)
await g.evaluate(()=>{const B=bruma(),W=B.W,p=W.p[0];
 p.k=2;p.g=0;p.e=100;p.air=0;B.teleport(8,-20);p.r=0;
 const tri=W.a.find(x=>x.k==2);
 Object.assign(tri,{x:p.x+5.5,z:p.z+7,r:Math.PI+.4,h:100,sc:1,s:'Resting',rest:1,tk:99,hu:5,th:5});
 if(W.p[1]){W.p[1].x=p.x-40;W.p[1].z=p.z-40}
 B.look(Math.PI,.35)});
await g.evaluate(()=>{const B=bruma(),p=B.W.p[0],ad=B.W.p[1];
 if(ad){ad.k=2;ad.g=90;ad.h=100;ad.on=1;
  window.__pin=setInterval(()=>Object.assign(ad,{x:p.x-4,z:p.z-5,r:Math.PI,h:100}),300)}});
await g.waitForTimeout(3000);
await g.screenshot({path:path.join(OUT,'filhote-x-adulto.png')});
await g.evaluate(()=>clearInterval(window.__pin));
console.log('filhote/adulto:',JSON.stringify(await g.evaluate(()=>{
 const p=bruma().W.p[0];return{k:p.k,g:p.g,
 abil:document.querySelector('[data-a=abil] .lbl')?.textContent,
 titulo:document.querySelector('.st-title')?.textContent}})));
console.log('erros:',errs.length,JSON.stringify([...new Set(errs)].slice(0,3)));
await b.close();srv.close();
if(errs.length||!pescou.fishN)process.exitCode=1;
