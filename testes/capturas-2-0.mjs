// Uso: node testes/capturas-2-0.mjs <rotulo> [cena,cena]
// Cenas da reforma 2.0 nos mesmos pontos p/ antes/depois: ptero andando
// no chao, plesio nadando, espino andando, por do sol, noite, chuva.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'2-0';
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:844,height:390},serviceWorkers:'block',hasTouch:true});
const errs=[],info={};
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
// [nome, especie, setupJS, andarSegundos]
const CENAS=[
 ['ptero-andando',7,`p.x=5;p.z=-5;p.air=0;p.y=world.H(5,-5);p.r=0;`,3],
 ['ptero-parado',7,`p.x=5;p.z=-5;p.air=0;p.y=world.H(5,-5);p.r=0;`,0],
 ['plesio-nadando',8,`const[sx,sz]=world.nearestSwim(80,70);p.x=sx;p.z=sz;p.y=world.level(sx,sz)-.7;p.r=0;`,3],
 ['espino-andando',6,`p.x=5;p.z=-5;p.r=0;`,3],
 ['por-do-sol',0,`p.x=-214;p.z=74;p.r=2.2;W.time=.735;`,0],
 ['noite',0,`p.x=-214;p.z=74;p.r=2.2;W.time=.95;`,0],
 ['chuva',0,`p.x=-214;p.z=74;p.r=2.2;W.wx='tempestade';W.rain=.9;W.cloud=1;W.wind=.9;W.next=9999;`,0],
];
const so=(process.argv[3]||'').split(',').filter(Boolean);
for(const[nome,k,setup,andar]of CENAS){if(so.length&&!so.includes(nome))continue;
  const g=await cx.newPage();g.setDefaultTimeout(180000);
  g.on('pageerror',e=>errs.push(nome+': '+String(e)));
  await g.goto(U+'index.html?debug');
  await g.evaluate(()=>{localStorage.clear();localStorage['bruma-tut']='1'});
  await g.reload();await g.waitForTimeout(6000);
  await g.selectOption('#q','med').catch(()=>{});
  await g.evaluate(k=>{const s=document.querySelector('#sp');if(s){s.value=String(k);s.dispatchEvent(new Event('change',{bubbles:true}))}},k);
  await g.waitForTimeout(1200);
  await g.click('#solo');
  await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(9000);
  await g.evaluate(setup=>{const B=bruma(),W=B.W,world=B.world,p=W.p[0];
    W.time=.46;W.wx='limpo';W.next=9999;W.rain=0;W.cloud=0;W.fog=0;
    p.g=80;p.hp=999;p.h=100;p.e=100;p.qseen=3;
    W.a.forEach(a=>{a.x+=500;a.z+=500});
    eval(setup);
    B.rig.yaw=B.rig.targetYaw=(p.r||0)+Math.PI/2;B.rig.pitch=B.rig.targetPitch=.3;
    B.rig.setZoom&&B.rig.setZoom(1.4,4);
  },setup);
  await g.waitForTimeout(2500);
  if(andar){await g.keyboard.down('KeyW');await g.waitForTimeout(andar*1000)}
  await g.screenshot({path:path.join(OUT,nome+'.png')});
  if(andar)await g.keyboard.up('KeyW');
  info[nome]=await g.evaluate(()=>{try{const i=bruma().R.info.render;return{calls:i.calls,triangles:i.triangles}}catch{return null}}).catch(()=>null);
  console.log(nome,JSON.stringify(info[nome]));
  await g.close();
}
fs.writeFileSync(path.join(OUT,'info-especies.json'),JSON.stringify({info,erros:errs.slice(0,5)},null,1));
console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
