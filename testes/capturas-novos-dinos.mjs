// Capturas dos dinossauros novos: diagnostico (clipes) + menu + jogo.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','novos-dinos');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:844,height:390},serviceWorkers:'block',hasTouch:true});
const errs=[];
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const NOMES={6:'espinossauro',7:'pterodactilo',8:'plesiossauro'};
// diagnostico: cada especie, Walk/Run/Attack em fase
for(const k of(process.env.SO?[]:[6,7,8])){
  const g=await cx.newPage();g.setDefaultTimeout(240000);
  g.on('pageerror',e=>errs.push(NOMES[k]+' diag: '+String(e)));
  await g.goto(U+'diagnostico-modelos.html');
  await g.waitForFunction('window.ready!==undefined');await g.waitForTimeout(1000);
  await g.selectOption('#sp',String(k));
  await g.waitForFunction(k=>window.ready===k,k);await g.waitForTimeout(1500);
  console.log(NOMES[k],await g.evaluate(()=>document.querySelector('#info').textContent.split('\n').slice(0,4).join(' | ')));
  for(const clip of['Idle','Walk','Run','Attack']){
    await g.selectOption('#an',clip);await g.waitForTimeout(900);
    await g.screenshot({path:path.join(OUT,`${NOMES[k]}-diag-${clip.toLowerCase()}.png`)});
  }
  await g.close();
}
// menu + jogo com cada especie nova
for(const k of(process.env.SO?process.env.SO.split(',').map(Number):[6,7,8])){
  const g=await cx.newPage();g.setDefaultTimeout(240000);
  g.on('pageerror',e=>errs.push(NOMES[k]+' jogo: '+String(e)));
  await g.goto(U+'index.html?debug');await g.waitForTimeout(7000);
  await g.selectOption('#q',process.env.Q||'high');
  for(let i=0;i<k;i++){await g.click('#sp-next');await g.waitForTimeout(400)}
  await g.waitForTimeout(2500);
  await g.screenshot({path:path.join(OUT,`${NOMES[k]}-menu.png`)});
  await g.click('#solo');
  await g.waitForFunction('window.bruma&&bruma().W',null,{timeout:240000});await g.waitForTimeout(9000);
  await g.evaluate(k=>{
    const{W,rig,world}=bruma(),p=W.p[0];
    W.time=.5;W.wx='limpo';W.next=999;W.rain=0;W.cloud=0;
    p.x=5;p.z=-5;p.qseen=3;p.g=65;p.hp=999;p.r=Math.atan2(6,80);
    if(k==8){ // lago/rio fundo perto: procura agua
      outer:for(let x=-300;x<300;x+=6)for(let z=-300;z<300;z+=6)if(world.depth(x,z)>1){p.x=x;p.z=z;break outer}}
    if(W.p[1]){W.p[1].x=p.x+60;W.p[1].z=p.z+60}
    W.a.forEach(a=>{a.x+=400;a.z+=400});
    rig.yaw=rig.targetYaw=p.r+Math.PI/2;rig.pitch=rig.targetPitch=.32;
  },k);
  await g.waitForTimeout(6000);
  const info=await g.evaluate(()=>{try{const i=bruma().R.info.render;return{calls:i.calls,triangles:i.triangles}}catch{return null}}).catch(()=>null);
  console.log(NOMES[k],'jogo',JSON.stringify(info));
  await g.screenshot({path:path.join(OUT,`${NOMES[k]}-jogo.png`)});
  await g.close();
}
console.log('erros de pagina:',errs.slice(0,8));
await b.close();srv.close();
