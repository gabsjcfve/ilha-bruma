// QA Etapa 3: graficos personalizados, diagnostico, limite de FPS, solo.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','etapa3');fs.mkdirSync(OUT,{recursive:true});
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
await g.goto(U+'index.html?debug');await g.waitForTimeout(6000);
await g.evaluate(()=>{localStorage['bruma-tut']='1';localStorage.removeItem('bruma-q')});
await g.click('#solo');await g.waitForFunction('window.bruma&&bruma().W',{timeout:120000});
await g.waitForTimeout(5000);
// abre ajustes, escolhe Personalizado + diagnostico ligado
await g.evaluate(()=>bruma().act('cfg'));await g.waitForTimeout(600);
await g.selectOption('#q2','custom');await g.waitForTimeout(800);
await g.selectOption('#qdiag','1');
const customVisivel=await g.evaluate(()=>!document.getElementById('gfx-custom').hidden);
console.log('personalizado visivel',customVisivel);
await g.evaluate(()=>{const c=document.getElementById('cfg');c.scrollTop=c.scrollHeight});
await g.waitForTimeout(500);
await g.screenshot({path:path.join(OUT,'ajustes-personalizado.png')});
// visao curta + limite 30 FPS pelo proprio controle
await g.evaluate(()=>{const el=document.querySelector('[data-g="view"]');
 el.value=140;el.dispatchEvent(new Event('input',{bubbles:true}));
 const cap=document.querySelector('[data-g="fpsCap"]');
 cap.value='30';cap.dispatchEvent(new Event('input',{bubbles:true}))});
await g.waitForTimeout(1500);
const st=await g.evaluate(()=>({quality:bruma().quality(),gfx:bruma().gfx(),
 diag:document.getElementById('diag').textContent,
 diagVisivel:!document.getElementById('diag').hidden,
 calls:bruma().renderer.info.render.calls,
 tris:bruma().renderer.info.render.triangles,
 models:bruma().models(),pool:bruma().pool()}));
console.log('estado',JSON.stringify(st,null,1));
await g.evaluate(()=>{document.getElementById('cfg').style.display='none'});
await g.waitForTimeout(2500);
await g.screenshot({path:path.join(OUT,'diagnostico-jogando.png')});
// limite de 30 FPS: conta quadros do jogo em 3 s (rAF cru nao serve,
// o jogo segura o quadro; medimos pelo diagnostico/tempo de render)
const frames=await g.evaluate(()=>new Promise(res=>{let n=0;const t0=performance.now();
 const orig=bruma().renderer.render.bind(bruma().renderer);
 bruma().renderer.render=(...a)=>{n++;return orig(...a)};
 setTimeout(()=>{bruma().renderer.render=orig;res({n,seg:(performance.now()-t0)/1000})},3000)}));
console.log('quadros renderizados c/ limite 30:',JSON.stringify(frames));
// automatico nao quebra
await g.evaluate(()=>bruma().act('cfg'));await g.waitForTimeout(400);
await g.selectOption('#q2','auto');await g.waitForTimeout(2000);
console.log('auto',await g.evaluate(()=>bruma().gfx().label));
await g.screenshot({path:path.join(OUT,'automatico.png')});
console.log('erros',JSON.stringify(errs));
await cx.close();await b.close();srv.close();
if(errs.length||!customVisivel||!st.diagVisivel)process.exit(1);
if(frames.n>frames.seg*36)throw new Error('limite de FPS nao segurou: '+frames.n);
console.log('QA ETAPA3 OK');
