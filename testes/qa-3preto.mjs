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
const host=await page('tk-h','Gabriel','0','low'); // anfitriao Baixo (como aparelho do Gabriel)
await host.click('#criar');
try{await host.waitForFunction('window.bruma&&bruma().W',null,{timeout:60000})}
catch(e){console.log('host falhou',JSON.stringify(errs),await host.evaluate(()=>({msg:document.getElementById('msg')?.textContent,boot:document.getElementById('boot-txt')?.textContent,bruma:typeof window.bruma})).catch(x=>String(x)));
await host.screenshot({path:path.join(OUT,'host-falha.png')});throw e}
const code=await host.evaluate(()=>bruma().code);
await host.waitForFunction("!document.getElementById('roomcode').hidden&&document.getElementById('rc-code').textContent.length==6",null,{timeout:30000});
console.log('codigo na tela:',await host.evaluate(()=>document.getElementById('rc-code').textContent),'== sala',code);
await host.screenshot({path:path.join(OUT,'codigo-sala.png')});
await host.click('#rc-close');
const g1=await page('tk-1','Bia','1','med'); // convidado Medio (foto do preto)
await g1.evaluate(c=>document.getElementById('cod').value=c,code);await g1.click('#entrar');
await g1.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[1]',null,{timeout:120000});
const g2=await page('tk-2','Caio','6','high'); // convidado Alto, espinossauro igual a foto 2.5.2
await g2.evaluate(c=>document.getElementById('cod').value=c,code);await g2.click('#entrar');
try{await g2.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[2]',null,{timeout:240000})}
catch(e){console.log('g2 falhou',JSON.stringify(errs),await g2.evaluate(()=>({msg:document.getElementById('msg')?.textContent,boot:document.getElementById('boot-txt')?.textContent,bruma:typeof window.bruma,W:!!(window.bruma&&bruma().W)})).catch(x=>String(x)));
await g2.screenshot({path:path.join(OUT,'g2-falha.png')});throw e}
await host.waitForFunction('bruma().W.p.filter(Boolean).length==3',null,{timeout:60000});
console.log('nascem juntos:',JSON.stringify(await host.evaluate(()=>bruma().W.p.map(p=>p&&[Math.round(p.x),Math.round(p.z)]))));
// mesmo lugar, mesmo horario/clima p/ os tres (anfitriao manda)
await host.evaluate(()=>{const B=bruma(),W=B.W;W.time=.45;W.wx='limpo';W.next=9999;W.cloud=.15;W.rain=0;W.fog=0;
 // terra firme com mata (nao lago): procura ponto seco perto da clareira
 let bx=0,bz=180;outer:for(let r=0;r<220;r+=8)for(let a=0;a<6.28;a+=.4){const x=Math.round(Math.sin(a)*r),z=180+Math.round(Math.cos(a)*r);
  if(B.world.depth(x,z)<=0&&B.world.H(x,z)>2.5){bx=x;bz=z;break outer}}
 W.p.forEach((p,i)=>{if(p){p.x=bx+i*7;p.z=bz;p.r=3.14;p.tp=(p.tp||0)+1}})});
await host.waitForTimeout(2500);
for(const[g,nome]of[[host,'anfitriao'],[g1,'convidado1'],[g2,'convidado2-ptero']]){
 await g.evaluate(()=>bruma().look(3.14,.42));
 await g.waitForTimeout(1200);
 const v=await g.evaluate(()=>{const B=bruma();return{me:B.me,time:B.W.time,wx:B.W.wx,cloud:B.W.cloud,
  quality:B.quality(),gfx:B.gfx().label,exposure:B.R.toneMappingExposure,
  filter:B.R.domElement.style.filter,cam:B.camera.position.toArray().map(x=>Math.round(x)),
  pos:B.W.p.map(p=>p&&[Math.round(p.x),Math.round(p.z),p.k])}});
 console.log(nome,JSON.stringify(v));
 const shot=await g.screenshot({path:path.join(OUT,nome+'.png')});
 // pixel a pixel: media de cor do miolo da tela (terreno/mata, sem HUD)
 const px=await g.evaluate(async b64=>{const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src='data:image/png;base64,'+b64});
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);
  const d=x.getImageData(img.width*.3,img.height*.3,img.width*.4,img.height*.4).data;let r=0,gg=0,b=0,n=0;
  for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2];n++}
  return{r:Math.round(r/n),g:Math.round(gg/n),b:Math.round(b/n)}},shot.toString('base64'));
 console.log(nome,'pixels miolo',JSON.stringify(px));
 if(px.g<35||px.r+px.g+px.b<110)throw new Error(nome+' PRETO no miolo da tela: '+JSON.stringify(px));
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
