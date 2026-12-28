// Uso: node testes/capturas-mapa.mjs <rotulo>
// Tarefa 7: mapa no inicio (spawn), meio (trilha explorada via map.explore,
// o mesmo estado que o jogo usa) e retrato. Registra % explorado e marcos
// encontrados p/ conferir que nada nao descoberto vaza.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'mapa';
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:844,height:390},serviceWorkers:'block',hasTouch:true});
const errs=[],info={};
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
g.on('pageerror',e=>errs.push(String(e)));
const estado=()=>g.evaluate(()=>{const{map,W}=bruma();
  return{exploradoPct:Math.round(map.seen.reduce((a,v)=>a+v,0)/map.seen.length*1000)/10,
    marcos:[...map.found],jogador:[Math.round(W.p[0].x),Math.round(W.p[0].z)]}});
await g.goto(U+'index.html?debug');await g.waitForTimeout(9000);
await g.selectOption('#q','high');await g.click('#solo');
await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(12000);
await g.evaluate(()=>{const{W}=bruma();W.time=.5;W.wx='limpo';W.rain=0;W.cloud=0});
await g.click('[data-a=map]');await g.waitForTimeout(2500);
await g.screenshot({path:path.join(OUT,'mapa-inicio.png')});info.inicio=await estado();
// meio: caminha (explore) do ninho ate o Lago Espelho e segue p/ sudeste,
// parando longe dos outros marcos; jogador termina no fim da trilha
await g.evaluate(()=>{const{map,W}=bruma();
  const pts=[[4,-20],[40,20],[78,68],[120,110],[160,150]];
  for(let s=0;s<pts.length-1;s++){const[a,c]=[pts[s],pts[s+1]];
    for(let t=0;t<=1;t+=.05)map.explore(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t)}
  W.p[0].x=160;W.p[0].z=150});
await g.waitForTimeout(2500);
await g.screenshot({path:path.join(OUT,'mapa-meio.png')});info.meio=await estado();
await g.evaluate(()=>document.exitFullscreen?.()).catch(()=>{});
await g.waitForTimeout(800);
try{await g.setViewportSize({width:390,height:844})}
catch{const cdp=await cx.newCDPSession(g);
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})}
await g.waitForTimeout(2500);
await g.screenshot({path:path.join(OUT,'mapa-retrato.png')});info.retrato=await estado();
info.erros=errs.slice(0,5);
fs.writeFileSync(path.join(OUT,'info-mapa.json'),JSON.stringify(info,null,1));
console.log(JSON.stringify(info,null,1));
await b.close();srv.close();
