// Uso: node testes/capturas-menu.mjs <rotulo>
// Tarefa 6: menu em 844x390 e 390x844; mede DOM (fora da tela, sobreposicao
// entre blocos/interativos, alvos < 44px) e confere a previa 3D girando.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'menu';
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const medir=()=>{const vis=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.width>0&&r.height>0&&s.display!='none'&&s.visibility!='hidden'};
 const nome=el=>el.id?'#'+el.id:(el.className&&typeof el.className=='string'?'.'+el.className.split(' ')[0]:el.tagName);
 const fora=[],alvos=[];
 for(const el of document.querySelectorAll('.brand,.card,.brand h1,.brand p,#preview,.sp-card,#menu button,#menu input,#menu select')){
  if(!vis(el))continue;const r=el.getBoundingClientRect();
  if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)
   fora.push(`${nome(el)} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)} de ${innerWidth}x${innerHeight}`)}
 for(const el of document.querySelectorAll('#menu button,#menu input,#menu select')){
  if(!vis(el))continue;const r=el.getBoundingClientRect();
  if(r.width<44||r.height<44)alvos.push(`${nome(el)} ${Math.round(r.width)}x${Math.round(r.height)}`)}
 const caixas=[...document.querySelectorAll('.brand,.species,.play')].filter(vis)
  .map(el=>({n:nome(el),r:el.getBoundingClientRect()}));
 const sobre=[];
 for(let i=0;i<caixas.length;i++)for(let j=i+1;j<caixas.length;j++){
  const a=caixas[i].r,c=caixas[j].r;
  const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left);
  const oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
  if(ox>2&&oy>2)sobre.push(`${caixas[i].n} x ${caixas[j].n} (${Math.round(ox)}x${Math.round(oy)})`)}
 const h1=document.querySelector('.brand h1'),span=h1.querySelector('span'),sub=document.querySelector('.brand p');
 return{fora,alvos,sobre,scrollMenu:document.getElementById('menu').scrollHeight>innerHeight+1,
  cores:{titulo:getComputedStyle(h1).color,span:getComputedStyle(span).color,sub:getComputedStyle(sub).color},
  previewMsg:document.getElementById('preview-msg').textContent}};
const cx=await b.newContext({viewport:{width:844,height:390},serviceWorkers:'block',hasTouch:true});
const errs=[];
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(300000);
g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'index.html?debug');await g.waitForTimeout(9000);
const rot1=await g.evaluate(()=>bruma().preview.info());
await g.waitForTimeout(2500);
const rot2=await g.evaluate(()=>bruma().preview.info());
const res={preview:{antes:rot1,depois:rot2,girando:rot1.has&&rot2.has&&rot1.rot!==rot2.rot}};
await g.screenshot({path:path.join(OUT,'menu.png')});
res.paisagem=await g.evaluate(medir);
await g.setViewportSize({width:390,height:844});await g.waitForTimeout(3000);
await g.screenshot({path:path.join(OUT,'menu_retrato.png')});
res.retrato=await g.evaluate(medir);
res.erros=errs.slice(0,5);
fs.writeFileSync(path.join(OUT,'medicao-menu.json'),JSON.stringify(res,null,1));
console.log(JSON.stringify(res,null,1));
await b.close();srv.close();
