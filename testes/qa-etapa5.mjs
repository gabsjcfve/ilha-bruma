// QA Etapa 5: solo jogando, manada com filhote, aviso de territorio
// no HUD, herbivoro pastando. Cenas montadas via debug (so QA).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','etapa5');fs.mkdirSync(OUT,{recursive:true});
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
// manada de parassauros com filhote perto do jogador
const herd=await g.evaluate(()=>{const W=bruma().W,p=W.p[0];
const paras=W.a.map((a,i)=>[a,i]).filter(([a])=>a.k==1).slice(0,4);
const fx=Math.sin(p.r),fz=Math.cos(p.r);
paras.forEach(([a,i],j)=>{a.x=p.x+fx*(10+j*3)-fz*(j-1.5)*4;a.z=p.z+fz*(10+j*3)+fx*(j-1.5)*4;a.hu=20;a.th=20;a.s='Idle';a.tk=0});
return paras.map(([a,i])=>({i,sc:a.sc}))});
console.log('manada (sc filhote .58):',JSON.stringify(herd));
await g.waitForTimeout(9000);
await g.screenshot({path:path.join(OUT,'manada-filhote.png')});
// territorio: tricerátopo a 15 m encara e chama -> aviso no HUD
await g.evaluate(()=>{const W=bruma().W,p=W.p[0];
const tri=W.a.find(a=>a.k==2);tri.x=p.x+Math.sin(p.r)*12;tri.z=p.z+Math.cos(p.r)*12;tri.r=Math.atan2(p.x-tri.x,p.z-tri.z);
tri.warnFor=null;tri.warnCd=0;tri.warnT=0;tri.hu=20;tri.th=20;tri.s='Idle';tri.tk=0});
await g.waitForTimeout(2500);
const warn=await g.evaluate(()=>({prompt:document.getElementById('prompt').textContent,
tri:(()=>{const a=bruma().W.a.find(a=>a.k==2);return{s:a.s,kind:a.kind,call:a.call}})()}));
console.log('territorio:',JSON.stringify(warn));
await g.screenshot({path:path.join(OUT,'territorio-aviso.png')});
// herbivoro pastando capim (sem arbusto perto)
const graze=await g.evaluate(()=>{const W=bruma().W,p=W.p[0];
const tri=W.a.find(a=>a.k==2);tri.x=p.x+300;tri.z=p.z+300;
const st=W.a.find(a=>a.k==4);st.investCd=99;st.x=p.x+Math.sin(p.r)*11;st.z=p.z+Math.cos(p.r)*11;st.hu=85;st.th=20;st.grazeCd=0;st.s='Idle';st.tk=0;
return{hu:st.hu}});
await g.waitForTimeout(4000);
console.log('pasto:',JSON.stringify(await g.evaluate(()=>{const a=bruma().W.a.find(a=>a.k==4);
return{s:a.s,bush:a.bush,src:a.grazeSrc,hu:Math.round(a.hu)}})));
await g.screenshot({path:path.join(OUT,'herbivoro-pastando.png')});
console.log('erros:',JSON.stringify(errs));
await b.close();srv.close();
if(errs.length)process.exitCode=1;
