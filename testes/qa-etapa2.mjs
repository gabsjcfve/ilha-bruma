// QA Etapa 2: carregamento com progresso, erro com nova tentativa, solo jogando.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','etapa2');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];
// 1) erro de carregamento: three bloqueado -> mensagem + tentar de novo
{const cx=await b.newContext({viewport:{width:915,height:412},serviceWorkers:'block'});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.abort());
const g=await cx.newPage();await g.goto(U);await g.waitForTimeout(4000);
const st=await g.evaluate(()=>({txt:document.getElementById('boot-txt').textContent,retry:!document.getElementById('boot-retry').hidden}));
console.log('erro-carregamento',JSON.stringify(st));
await g.screenshot({path:path.join(OUT,'erro-carregamento.png')});await cx.close();
if(!st.retry)throw new Error('botao tentar de novo nao apareceu')}
// 2) carregamento normal + solo jogando
{const cx=await b.newContext({viewport:{width:915,height:412},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
r.fulfill({path:path.join('/tmp/three160',rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'index.html?debug');await g.waitForTimeout(7000);
const boot=await g.evaluate(()=>({oculto:document.getElementById('boot').hidden,txt:document.getElementById('boot-txt').textContent}));
console.log('boot',JSON.stringify(boot));
await g.screenshot({path:path.join(OUT,'menu-carregado.png')});
await g.evaluate(()=>{localStorage['bruma-tut']='1'});
await g.click('#solo');await g.waitForFunction('window.bruma&&bruma().W',{timeout:120000});
await g.waitForTimeout(6000);
await g.screenshot({path:path.join(OUT,'solo-jogando.png')});
console.log('solo ok, erros',JSON.stringify(errs));await cx.close()}
await b.close();srv.close();
if(errs.length)process.exit(1);
console.log('QA ETAPA2 OK');
