// Uso (na raiz do jogo): node testes/capturas.mjs <rotulo> [low|med|high]
// Adaptacao do capturas.py: usa o playwright ja instalado em ~/workspace/herk-edit-kit
// e deixa o CDN carregar o three@0.160.0 real. Grava capturas/<rotulo>/*.png + info.json.
// Brilho do chao: medir depois com pillow (crop 220,170,580,320 em tons de cinza).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'base',Q=process.argv[3]||'high';
const so=(process.argv[4]||'').split(',').filter(Boolean);const quer=n=>!so.length||so.includes(n);
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:844,height:390},serviceWorkers:'block',hasTouch:true});
const errs=[];const info={};
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
// o chromium de teste nao alcanca o CDN (proxy): serve os mesmos arquivos
// three@0.160.0 de uma pasta local temporaria (THREE160, padrao /tmp/three160)
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
g.on('pageerror',e=>errs.push(String(e)));
const foto=async n=>{await g.screenshot({path:path.join(OUT,n+'.png')});
  info[n]=await g.evaluate(()=>{try{const i=bruma().R.info.render;return{calls:i.calls,triangles:i.triangles}}catch{return null}}).catch(()=>null)};
await g.goto(U+'index.html?debug');await g.waitForTimeout(9000);if(quer('menu'))await foto('menu');
if(quer('menu_retrato')){await g.setViewportSize({width:390,height:844});await g.waitForTimeout(3000);await foto('menu_retrato')}
await g.setViewportSize({width:844,height:390});
await g.selectOption('#q',Q);await g.click('#solo');
await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(12000);
for(const[nome,t,wx]of[['meiodia',.5,'limpo'],['manha',.3,'limpo'],['entardecer',.74,'limpo'],['noite',0,'limpo'],['chuva',.5,'tempestade']]){
  if(!quer(nome))continue;
  const r=wx=='tempestade'?1:0;
  await g.evaluate(([t,wx,r])=>{const{W}=bruma();W.time=t;W.wx=wx;W.next=999;W.rain=r;W.cloud=r},[t,wx,r]);
  await g.waitForTimeout(8000);await foto(nome)}
await g.evaluate(()=>{const{W}=bruma(),p=W.p[0];W.time=.5;W.wx='limpo';W.rain=0;W.cloud=0;W.a.slice(0,5).forEach((a,i)=>{a.x=p.x+i*7-14;a.z=p.z+18+i*3})});
if(quer('bichos')){await g.waitForTimeout(10000);await foto('bichos')}
if(quer('mapa')){await g.click('[data-a=map]');await g.waitForTimeout(3000);await foto('mapa')}
fs.writeFileSync(path.join(OUT,'info.json'),JSON.stringify({qualidade:Q,info,erros:errs.slice(0,5)},null,1));
console.log('info',JSON.stringify(info));console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
