// Custo por perfil em cena controlada (Etapa 3): mesmo ponto/camera/hora,
// fauna afastada p/ a IA nao contaminar a medida. Uso:
// node testes/bench-perfis.mjs <pasta-do-jogo>
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.resolve(process.argv[2]||'.');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:760,height:360},serviceWorkers:'block',hasTouch:true,isMobile:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
r.fulfill({path:path.join('/tmp/three160',rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();const errs=[];g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'index.html?debug');await g.waitForTimeout(6000);
await g.evaluate(()=>{localStorage.clear();localStorage['bruma-tut']='1'});
await g.reload();await g.waitForTimeout(5000);
await g.click('#solo');await g.waitForFunction('window.bruma&&bruma().W',{timeout:120000});
await g.waitForTimeout(4000);
const out={pasta:ROOT};
for(const q of['low','med','high']){
 await g.evaluate(()=>{document.querySelector('#menu').style.display='block'});
 await g.selectOption('#q',q).catch(()=>{});
 await g.evaluate(()=>{document.querySelector('#menu').style.display='none';
  const b=bruma();b.W.time=.42;b.W.wx='limpo';b.W.rain=0;b.W.fog=0;
  for(const a of b.W.a){a.x=850;a.z=850}
  if(b.teleport)b.teleport(28,-20,b.world.H(28,-20));if(b.look)b.look(0,.42)});
 await g.waitForTimeout(9000);
 out[q]=await g.evaluate(()=>{const i=bruma().renderer.info;
  return{calls:i.render.calls,tris:i.render.triangles,
   geo:i.memory.geometries,tex:i.memory.textures,
   scenery:bruma().scenery.stats()}});
}
console.log(JSON.stringify(out,null,1));console.log('erros',JSON.stringify(errs));
await cx.close();await b.close();srv.close();
