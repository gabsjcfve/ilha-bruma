// Uso: node testes/capturas-particulas.mjs <rotulo> [low|med|high]
// Tarefa 4: meiodia (polen+flores), noite (vaga-lumes), close-flores (camera
// olhando p/ baixo, zoom minimo), close-noite. Mesma base de capturas.mjs.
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
await g.goto(U+'index.html?debug');await g.waitForTimeout(9000);
await g.selectOption('#q',Q);await g.click('#solo');
await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(12000);
const cena=async(nome,t,close)=>{if(!quer(nome))return;
  await g.evaluate(([t,close])=>{const b=bruma(),{W}=b;W.time=t;W.wx='limpo';W.next=999;W.rain=0;W.cloud=0;
    b.rig.targetPitch=close?1.0:.42;b.rig.targetZoom=close?.55:1},[t,close]);
  await g.waitForTimeout(9000);await foto(nome)};
await cena('meiodia',.5,false);
await cena('close-flores',.5,true);
await cena('noite',0,false);
await cena('close-noite',0,true);
fs.writeFileSync(path.join(OUT,'info.json'),JSON.stringify({qualidade:Q,info,erros:errs.slice(0,5)},null,1));
console.log('info',JSON.stringify(info));console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
