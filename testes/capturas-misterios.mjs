// Capturas dos mistérios (1.11.0) p/ julgamento visual: teleporta p/ perto
// de cada um (debug) e fotografa. Uso: node testes/capturas-misterios.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','qa-1110');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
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
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
 const rel=r.request().url().split('three@0.160.0/')[1];
 r.fulfill({path:path.join(process.env.THREE160||'/tmp/three160',rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
const errs=[];g.on('pageerror',e=>errs.push(String(e)));g.on('dialog',d=>d.accept());
async function start(k,q='med'){
 await g.goto(U+'index.html?debug');await g.waitForTimeout(5000);
 await g.evaluate(()=>{localStorage.clear();localStorage['bruma-tut']='1'});
 await g.goto(U+'index.html?debug');await g.waitForTimeout(5000);
 await g.click(`.sp-card[data-k="${k}"]`);await g.selectOption('#q',q);await g.click('#solo');
 await g.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[0]');
 await g.waitForTimeout(8000);
 await g.evaluate(()=>{const{W}=bruma();W.time=.42;W.wx='limpo';W.rain=0;W.cloud=0;W.fog=0;
  document.getElementById('tut').hidden=true});
 await g.waitForTimeout(1000);
}
async function foto(nome,x,z,dist,ang,yOff=null){
 await g.evaluate(([x,z,d,a,yOff])=>{const{W,world,look}=bruma();const p=W.p[0];if(W.ev.k!='luacheia')W.time=.42;
  p.x=x+Math.sin(a)*d;p.z=z+Math.cos(a)*d;
  p.y=yOff!==null?yOff:(p.k==8?world.level(p.x,p.z)-.55:world.H(p.x,p.z));
  p.r=Math.atan2(x-p.x,z-p.z);look(p.r,.08);const rig=bruma().rig;rig.yaw=p.r;rig.pitch=.08;rig.zoom=1.5;rig.targetZoom=1.5;p.e=100;p.h=100},[x,z,dist,ang,yOff]);
 await g.waitForTimeout(4200);
 await g.screenshot({path:path.join(OUT,nome+'.png')});console.log('shot',nome);
}
await start(0);
await foto('misterio-ruinas-perto',-40,150,20,2.6);
await foto('misterio-esqueleto',-140,790,26,2.2);
await foto('misterio-ninho-planalto',690,600,22,2.8);
await foto('misterio-altar-canion',700,-255,22,2.4);
await foto('misterio-arvore-oca',-200,60,20,2.0);
await foto('misterio-circulo-ossos',90,-785,26,2.6);
await g.evaluate(()=>{const{W}=bruma();W.time=.86;W.ev.k='luacheia';W.ev.t=150});
await foto('misterio-cristais-perto',-673,-380,15,0.6);
await start(8);
await foto('misterio-naufragio-perto',-660,470,26,2.4);
console.log('erros',errs);
await b.close();srv.close();
if(errs.length)throw Error(errs.join('|'));
console.log('CAPTURAS OK');
