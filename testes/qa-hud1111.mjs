// Uso: node testes/qa-hud1111.mjs — 1.11.1: menu Mais, painel expandido,
// objetivo expandido e pesca pelo botao real, sem erros de pagina.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','hud-depois');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];const cx=await b.newContext({viewport:{width:915,height:412},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
 r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'index.html?debug');await g.waitForTimeout(6000);
await g.evaluate(()=>{localStorage['bruma-tut']='1';document.getElementById('sp').value='8'});
await g.selectOption('#q','med');await g.click('#solo');
await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(9000);
await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];const s=b.fishField().schools[2];
 b.teleport(s.x,s.z,b.world.level(s.x,s.z));q.f=40;W.time=.45;W.wx='limpo';W.next=99999;
 W.ev={k:'frutas',t:600,next:9999,id:1,x:4,z:-20}});
await g.waitForTimeout(2000);
const fomeAntes=await g.evaluate(()=>bruma().W.p[0].f);
// menu Mais aberto
await g.click('#bt-more');await g.waitForTimeout(600);
await g.screenshot({path:path.join(OUT,'menu-mais.png')});
const menu=await g.evaluate(()=>{const sec=document.getElementById('bt-sec');
 const r=sec.getBoundingClientRect();
 return{aberto:!sec.hidden,botoes:[...sec.querySelectorAll('button')].filter(x=>x.offsetParent).length,
  dentro:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}});
// escolher 1a pessoa fecha o menu e liga
await g.click('[data-a=cam]');await g.waitForTimeout(700);
const cam=await g.evaluate(()=>({menuFechado:document.getElementById('bt-sec').hidden,
 rotulo:document.querySelector('[data-a=cam] .lbl').textContent}));
await g.evaluate(()=>bruma().fp(0));
// painel expandido + objetivo expandido (evento aparece)
await g.click('#panel-more');await g.click('#quest');await g.waitForTimeout(700);
await g.screenshot({path:path.join(OUT,'expandido.png')});
const exp=await g.evaluate(()=>({painel:document.getElementById('panel').classList.contains('open'),
 quest:document.getElementById('quest').classList.contains('open'),
 eventoVisivel:getComputedStyle(document.querySelector('#quest .q-ev')).display!='none',
 detalhe:document.getElementById('st').textContent.includes('Companheiro')||document.getElementById('bars').textContent.includes('Fôlego')}));
await g.click('#panel-more');await g.click('#quest');
// pescar pelo botao Atacar real
await g.waitForTimeout(800);
await g.click('[data-a=atk]');await g.waitForTimeout(1200);
const fomeDepois=await g.evaluate(()=>bruma().W.p[0].f);
console.log(JSON.stringify({menu,cam,exp,fomeAntes,fomeDepois,erros:errs},null,1));
if(errs.length||!menu.aberto||!menu.dentro||!cam.menuFechado||!exp.eventoVisivel||!(fomeDepois>fomeAntes))
 process.exitCode=1;
await b.close();srv.close();
