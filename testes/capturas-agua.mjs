// Uso: node testes/capturas-mundo.mjs <rotulo> [low|med|high]
// Pontos fixos do mundo (mesma camera antes/depois do overhaul).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'mundo',Q=process.argv[3]||'med';
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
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
const g=await cx.newPage();g.setDefaultTimeout(300000);
g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'index.html?debug');await g.evaluate(()=>{localStorage['bruma-tut']='1'});await g.reload();await g.waitForTimeout(7000);
await g.selectOption('#q',Q);await g.click('#solo');
await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(10000);
await g.addStyleTag({content:'body>*:not(canvas){display:none!important}'});
// [nome, x, z, alvoX, alvoZ, pitch]
const PONTOS=[['placa-lago',34,4,48,20,.5],['placa-rio-alto',-54,-58,-40,-72,.5],
 ['aerea-lago',18,8,78,68,1.02],
 ['rio-margem',96,120,152,152,.38],
 ['cachoeira',-104,-86,-142,-122,.22],
 ['lago-margem',28,32,80,70,.34],
 ['praia',-60,542,-62,615,.3],
 ['floresta',-214,74,-262,112,.36],
 ['montanha',-168,-104,-252,-222,.14],
 ['pantano',168,188,238,238,.36],
 ['planicie',24,142,74,212,.36],
 ['tributario',-2,212,56,224,.36],
 ['garcas',414,28,472,62,.34],
 ['vulcao',-314,264,-368,302,.2]];
const so=(process.argv[4]||'').split(',').filter(Boolean);
for(const[nome,x,z,tx,tz,pitch]of PONTOS){if(so.length&&!so.includes(nome))continue;
  await g.evaluate(([x,z,tx,tz,pitch])=>{const B=bruma(),W=B.W,p=W.p[0];
    W.time=.46;W.wx='limpo';W.next=9999;W.rain=0;W.cloud=0;
    p.x=x;p.z=z;p.vx=0;p.vz=0;
    W.a.forEach((a,i)=>{a.x=x+400+i*8;a.z=z+400});
    B.look(Math.atan2(tx-x,tz-z),pitch);B.rig.yaw=B.rig.targetYaw;B.rig.pitch=pitch;
    B.rig.setZoom(1.8,4);B.rig.zoom=1.8},[x,z,tx,tz,pitch]);
  await g.waitForTimeout(7000);
  await g.screenshot({path:path.join(OUT,nome+'.png')});
  info[nome]=await g.evaluate(()=>{const i=bruma().R.info.render,s=bruma().scenery.stats();
    return{calls:i.calls,triangles:i.triangles,...s}}).catch(()=>null);
  console.log(nome,JSON.stringify(info[nome]))}
fs.writeFileSync(path.join(OUT,'info.json'),JSON.stringify({qualidade:Q,info,erros:errs.slice(0,5)},null,1));
console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
