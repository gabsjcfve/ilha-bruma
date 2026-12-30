// QA 2.5.2: os 3 jogadores veem o mesmo jogo (cor/luz/horario iguais).
// 3 abas no mesmo lugar/hora, captura dos tres + estado de render de cada um.
// Da raiz: node testes/qa-3preto.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','3preto');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];
const cx=await b.newContext({viewport:{width:480,height:270},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const threeLocal='/tmp/three160';
if(fs.existsSync(path.join(threeLocal,'build/three.module.js')))
 await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(threeLocal,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
async function page(tk,nome,sp,q){const g=await cx.newPage();g.on('pageerror',e=>errs.push(nome+': '+e));
 await g.addInitScript(([t,qq])=>{localStorage.tk=t;localStorage['bruma-tut']='1';if(qq)localStorage['bruma-q']=qq},[tk,q]);
 await g.goto(U+'index.html?debug',{waitUntil:'domcontentloaded',timeout:60000});await g.waitForTimeout(2500);
 await g.evaluate(([n,s])=>{document.getElementById('nome').value=n;document.getElementById('sp').value=s},[nome,sp]);
 return g}
// qualidades diferentes de proposito (3o sem ajuste salvo, como aparelho novo)
const host=await page('tk-h','Gabriel','0','low');
await host.click('#criar');
try{await host.waitForFunction('window.bruma&&bruma().W',null,{timeout:60000})}
catch(e){console.log('host falhou',JSON.stringify(errs),await host.evaluate(()=>({msg:document.getElementById('msg')?.textContent,boot:document.getElementById('boot-txt')?.textContent,bruma:typeof window.bruma})).catch(x=>String(x)));
await host.screenshot({path:path.join(OUT,'host-falha.png')});throw e}
const code=await host.evaluate(()=>bruma().code);
await host.waitForFunction("!document.getElementById('roomcode').hidden&&document.getElementById('rc-code').textContent.length==6",null,{timeout:30000});
console.log('codigo na tela:',await host.evaluate(()=>document.getElementById('rc-code').textContent),'== sala',code);
await host.screenshot({path:path.join(OUT,'codigo-sala.png')});
await host.click('#rc-close');
const g1=await page('tk-1','Bia','1','low');
await g1.evaluate(c=>document.getElementById('cod').value=c,code);await g1.click('#entrar');
await g1.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[1]',null,{timeout:120000});
const g2=await page('tk-2','Caio','7','low'); // pterodactilo, igual a foto
await g2.evaluate(c=>document.getElementById('cod').value=c,code);await g2.click('#entrar');
await g2.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[2]',null,{timeout:120000});
await host.waitForFunction('bruma().W.p.filter(Boolean).length==3',null,{timeout:60000});
console.log('nascem juntos:',JSON.stringify(await host.evaluate(()=>bruma().W.p.map(p=>p&&[Math.round(p.x),Math.round(p.z)]))));
// mesmo lugar, mesmo horario/clima p/ os tres (anfitriao manda)
await host.evaluate(()=>{const W=bruma().W;W.time=.45;W.wx='limpo';W.next=9999;W.cloud=.15;W.rain=0;W.fog=0;
 W.p.forEach((p,i)=>{if(p){p.x=24+i*7;p.z=-20;p.r=0;p.tp=(p.tp||0)+1}})});
await host.waitForTimeout(2500);
for(const[g,nome]of[[host,'anfitriao'],[g1,'convidado1'],[g2,'convidado2-ptero']]){
 await g.evaluate(()=>bruma().look(0,.42));
 await g.waitForTimeout(1200);
 const v=await g.evaluate(()=>{const B=bruma();return{me:B.me,time:B.W.time,wx:B.W.wx,cloud:B.W.cloud,
  quality:B.quality(),gfx:B.gfx().label,exposure:B.R.toneMappingExposure,
  filter:B.R.domElement.style.filter,cam:B.camera.position.toArray().map(x=>Math.round(x)),
  pos:B.W.p.map(p=>p&&[Math.round(p.x),Math.round(p.z),p.k])}});
 console.log(nome,JSON.stringify(v));
 await g.screenshot({path:path.join(OUT,nome+'.png')});
 if(Math.abs(v.time-.45)>.02)throw new Error(nome+' horario diferente: '+v.time);
}
// noite tambem: ninguem pode ficar preto sem cor
await host.evaluate(()=>{bruma().W.time=.95});
await host.waitForTimeout(2500);
for(const[g,nome]of[[host,'anfitriao-noite'],[g1,'convidado1-noite'],[g2,'convidado2-noite']]){
 await g.waitForTimeout(600);
 console.log(nome,JSON.stringify(await g.evaluate(()=>({time:bruma().W.time,exposure:bruma().R.toneMappingExposure}))));
 await g.screenshot({path:path.join(OUT,nome+'.png')});
}
console.log('erros:',JSON.stringify(errs));
await b.close();srv.close();
if(errs.length)process.exit(1);
console.log('QA 3 PRETO OK');
