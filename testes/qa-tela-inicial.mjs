// QA 2.6.0: nova tela inicial responsiva (retrato/paisagem/pequeno),
// sem corte/sobreposicao, alvos >=44px, botoes funcionando.
// Da raiz: node testes/qa-tela-inicial.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','arsenal');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];
async function tela(nome,w,h,shot){
 const cx=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',hasTouch:true,deviceScaleFactor:3});
 await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
 if(fs.existsSync('/tmp/three160/build/three.module.js'))
  await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
   r.fulfill({path:path.join('/tmp/three160',rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
 const g=await cx.newPage();g.on('pageerror',e=>errs.push(nome+': '+e));
 await g.addInitScript(()=>{localStorage['bruma-tut']='1';localStorage['bruma-q']='low'});
 await g.goto(U+'index.html?debug');await g.waitForTimeout(3500);
 await g.waitForFunction("document.querySelectorAll('.sp-card').length==9",null,{timeout:60000});
 const m=await g.evaluate(()=>{
  const els=[...document.querySelectorAll('#menu button,#menu input,#menu select')]
   .filter(e=>e.offsetParent!==null&&!e.hidden);
  const rects=els.map(e=>{const r=e.getBoundingClientRect();
   return{id:e.id||e.className||e.textContent.trim().slice(0,18),x:r.x,y:r.y,w:r.width,h:r.height,
    right:r.right,bottom:r.bottom}});
  const pequenos=rects.filter(r=>r.h<43.5||r.w<20);
  const fora=rects.filter(r=>r.x<-1||r.right>innerWidth+1);
  let sobre=0;const pares=[];
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
   const a=rects[i],c=rects[j];
   const ox=Math.min(a.right,c.right)-Math.max(a.x,c.x);
   const oy=Math.min(a.bottom,c.bottom)-Math.max(a.y,c.y);
   if(ox>4&&oy>4){sobre++;pares.push(a.id+' x '+c.id)}}
  return{pequenos,fora,sobre,pares:pares.slice(0,5),
   titulo:document.querySelector('.brand h1').textContent.replace(/\s+/g,''),
   cards:document.querySelectorAll('.sp-card').length}});
 console.log(nome,JSON.stringify(m));await g.screenshot({path:path.join(OUT,shot)});
 if(m.pequenos.length)throw new Error(nome+' alvo <44px: '+JSON.stringify(m.pequenos));
 if(m.fora.length)throw new Error(nome+' fora da tela: '+JSON.stringify(m.fora));
 if(m.sobre)throw new Error(nome+' sobreposicao: '+m.pares.join('; '));
 return{g,cx}}
const retrato=await tela('retrato 390x844',390,844,'tela-inicial-retrato.png');
// escolher especie + previa p/ icone (espinossauro grande e limpo)
await retrato.g.evaluate(()=>{document.querySelectorAll('.sp-card')[6].click()});
await retrato.g.waitForTimeout(2500);
await retrato.g.screenshot({path:path.join(OUT,'tela-inicial-retrato-espino.png')});
await retrato.g.evaluate(()=>{for(const e of document.querySelectorAll('.sp-nav'))e.style.display='none'});
await retrato.g.waitForTimeout(1600);
const prev=await retrato.g.$('#preview');
await prev.screenshot({path:path.join(OUT,'previa-espino-icone.png')});
console.log('previa do espinossauro capturada p/ icone');
await retrato.cx.close();
const paisagem=await tela('paisagem 844x390',844,390,'tela-inicial-paisagem.png');
await paisagem.cx.close();
const pequeno=await tela('pequeno 360x640',360,640,'tela-inicial-pequeno.png');
await pequeno.cx.close();
console.log('erros:',JSON.stringify(errs));
await b.close();srv.close();
if(errs.length)process.exit(1);
console.log('QA TELA INICIAL OK');
