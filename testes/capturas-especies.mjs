// Uso: node testes/capturas-especies.mjs <rotulo>
// Seis especies de perfil sobre a trilha (844x390, high), meio-dia e
// entardecer. Mesmo esquema de capturas.mjs: playwright ja instalado,
// three@0.160.0 local em /tmp/three160 interceptando o CDN.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'especies';
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const NOMES=['raptor','parassauro','triceratopo','trex','estegossauro','apatossauro'];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:844,height:390},serviceWorkers:'block',hasTouch:true});
const errs=[];const info={};
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
for(let k=0;k<6;k++){
  const g=await cx.newPage();g.setDefaultTimeout(120000);
  g.on('pageerror',e=>errs.push(NOMES[k]+': '+String(e)));
  await g.goto(U+'index.html?debug');await g.waitForTimeout(7000);
  await g.selectOption('#q','high');
  await g.evaluate(k=>{const s=document.querySelector('#sp');s.value=String(k);s.dispatchEvent(new Event('change',{bubbles:true}))},k);
  await g.waitForTimeout(1500);
  await g.click('#solo');
  await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(10000);
  for(const[cena,t]of[['meiodia',.5],['entardecer',.74]]){
    await g.evaluate(t=>{
      const{W,rig}=bruma(),p=W.p[0];
      W.time=t;W.wx='limpo';W.next=999;W.rain=0;W.cloud=0;
      // sobre a trilha da clareira, tamanho legivel, perfil p/ camera
      p.x=5;p.z=-5;p.qseen=3;p.g=65;p.r=Math.atan2(6,80);p.hp=999;
      if(W.p[1]){W.p[1].x=p.x+60;W.p[1].z=p.z+60}
      W.a.forEach(a=>{a.x+=400;a.z+=400});
      rig.yaw=rig.targetYaw=p.r+Math.PI/2;rig.pitch=rig.targetPitch=.32;
    },t);
    await g.waitForTimeout(7000);
    const nome=`${NOMES[k]}-${cena}`;
    await g.screenshot({path:path.join(OUT,nome+'.png')});
    info[nome]=await g.evaluate(()=>{try{const i=bruma().R.info.render;return{calls:i.calls,triangles:i.triangles}}catch{return null}}).catch(()=>null);
    console.log(nome,JSON.stringify(info[nome]));
  }
  await g.close();
}
fs.writeFileSync(path.join(OUT,'info.json'),JSON.stringify({qualidade:'high',info,erros:errs.slice(0,5)},null,1));
console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
