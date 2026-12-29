// Uso: node testes/capturas-hud1111.mjs <rotulo>
// 1.11.1: HUD limpo. Mesmos cenarios antes/depois: nadando c/ peixe ao
// alcance (print do Gabriel, 915x412), voando, andando em terra, retrato,
// noite, paisagem pequena 740x360 e retrato pequeno 360x640. Mede % da
// tela ocupada (uniao aproximada das caixas do HUD), sobreposicoes entre
// caixas de topo, alvos <44px e elementos fora da tela.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'hud-antes';
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const medir=()=>{const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.width>0&&r.height>0&&s.display!='none'&&s.visibility!='hidden'&&+s.opacity>0};
 const nome=el=>el.id?'#'+el.id:(el.dataset?.a?'bt:'+el.dataset.a:el.className||el.tagName);
 const tops=[...document.querySelectorAll('#panel,#compass,#found,#prompt,#quest,#alt,#joy,#tut,#egg')]
  .filter(vis).map(el=>({n:nome(el),r:el.getBoundingClientRect()}));
 const botoes=[...document.querySelectorAll('#bt button')].filter(vis)
  .map(el=>({n:nome(el),r:el.getBoundingClientRect()}));
 const caixas=[...tops,...botoes];
 // % ocupada: grade 4px, celula conta se centro dentro de alguma caixa
 let ocup=0,total=0;
 for(let y=2;y<innerHeight;y+=4)for(let x=2;x<innerWidth;x+=4){total++;
  if(caixas.some(c=>x>=c.r.left&&x<c.r.right&&y>=c.r.top&&y<c.r.bottom))ocup++}
 const sobre=[];
 for(let i=0;i<caixas.length;i++)for(let j=i+1;j<caixas.length;j++){
  const a=caixas[i].r,c=caixas[j].r;
  const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left);
  const oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
  if(ox>2&&oy>2)sobre.push(`${caixas[i].n} x ${caixas[j].n} (${Math.round(ox)}x${Math.round(oy)})`)}
 const fora=caixas.filter(c=>c.r.left<-1||c.r.top<-1||c.r.right>innerWidth+1||c.r.bottom>innerHeight+1)
  .map(c=>c.n);
 const alvos=botoes.filter(c=>c.r.width<44||c.r.height<44)
  .map(c=>`${c.n} ${Math.round(c.r.width)}x${Math.round(c.r.height)}`);
 const panel=document.getElementById('panel').getBoundingClientRect();
 return{tela:`${innerWidth}x${innerHeight}`,pctTela:+(100*ocup/total).toFixed(1),
  painel:`${Math.round(panel.width)}x${Math.round(panel.height)}`,
  botoesVisiveis:botoes.length,sobreposicoes:sobre,fora,alvosMenores44:alvos,
  textos:{found:document.getElementById('found').textContent,
   prompt:document.getElementById('prompt').hidden?'':document.getElementById('prompt').textContent,
   alt:document.getElementById('alt').hidden?'':document.getElementById('alt').textContent,
   quest:document.getElementById('quest').textContent.replace(/\s+/g,' ').trim()}}};
const resultado={},errs=[];
// [nome, w, h, especie, preparo]
const cenarios=[
 ['nadando-peixe',915,412,8,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   const s=b.fishField().schools[2];b.teleport(s.x,s.z,b.world.level(s.x,s.z));
   q.h=59;q.f=97;q.w=84;q.en=100;q.e=90;q.g=9;q.inj={leg:60,body:10,head:0};q.bl=30;
   W.time=.72;W.ev={k:'frutas',t:600,next:9999,id:1,x:4,z:-20};
   q.mys={found:['ruinas']};});await g.waitForTimeout(2500)}],
 ['voando',915,412,7,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   b.teleport(0,0,120);q.air=1;q.y=120;q.h=88;q.f=70;q.w=65;q.en=80;q.g=40;W.time=.45});
   await g.waitForTimeout(2000)}],
 ['terra',915,412,0,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   q.h=92;q.f=55;q.w=48;q.en=76;q.g=30;W.time=.4});await g.waitForTimeout(1500)}],
 ['retrato',390,844,8,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   const s=b.fishField().schools[2];b.teleport(s.x,s.z,b.world.level(s.x,s.z));
   q.h=59;q.f=97;q.w=84;q.g=9;q.inj={leg:60,body:0,head:0};q.bl=30;W.time=.6});
   await g.waitForTimeout(2500)}],
 ['noite',915,412,3,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   q.h=70;q.f=40;q.w=35;q.en=50;q.g=55;W.time=.98;W.ev={k:'luacheia',t:600,next:9999,id:2,x:4,z:-20}});
   await g.waitForTimeout(1800)}],
 ['paisagem-pequena',740,360,8,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   const s=b.fishField().schools[2];b.teleport(s.x,s.z,b.world.level(s.x,s.z));
   q.h=59;q.f=97;q.w=84;q.g=9;q.inj={leg:60,body:0,head:0};q.bl=30;W.time=.6});
   await g.waitForTimeout(2500)}],
 ['retrato-pequeno',360,640,0,async g=>{await g.evaluate(()=>{const b=bruma(),W=b.W,q=W.p[0];
   q.h=92;q.f=55;q.w=48;q.en=76;q.g=30;W.time=.4});await g.waitForTimeout(1500)}],
];
for(const [nome,w,h,sp,prep] of cenarios){
 const cx=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',hasTouch:true});
 await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
 const TH=process.env.THREE160||'/tmp/three160';
 await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
 const g=await cx.newPage();g.setDefaultTimeout(300000);
 g.on('pageerror',e=>errs.push(nome+': '+String(e)));
 await g.goto(U+'index.html?debug');await g.waitForTimeout(6000);
 await g.evaluate(k=>{localStorage['bruma-tut']='1';document.getElementById('sp').value=String(k)},sp);
 await g.selectOption('#q','med');await g.click('#solo');
 await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(9000);
 await g.evaluate(()=>{const{W}=bruma();W.wx='limpo';W.next=99999;W.rain=0;W.cloud=0});
 await prep(g);
 await g.screenshot({path:path.join(OUT,nome+'.png')});
 resultado[nome]=await g.evaluate(medir);
 console.log(nome,JSON.stringify(resultado[nome]));
 await cx.close()}
fs.writeFileSync(path.join(OUT,'medicao.json'),JSON.stringify({resultado,erros:errs.slice(0,5)},null,1));
console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
