// Capturas dos ajustes dos novos dinos: cabeca de perto (olhos) + quadros
// dos 6 clipes, via diagnostico-modelos.html (olho por codigo incluido).
// Uso: OUT=capturas/ajustes-novos/olhos-antes node testes/capturas-ajustes-novos.mjs
//      MODO=olhos|animacoes (padrao: os dois, em OUT/olhos e OUT/animacoes)
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.resolve(ROOT,process.env.OUT||'capturas/ajustes-novos');
const MODO=process.env.MODO||'tudo';
fs.mkdirSync(path.join(OUT,'olhos'),{recursive:true});
fs.mkdirSync(path.join(OUT,'animacoes'),{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:844,height:520},serviceWorkers:'block',hasTouch:true});
const errs=[];
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const NOMES={0:'raptor',1:'parassauro',2:'triceratopo',3:'trex',4:'estegossauro',5:'apatossauro',6:'espinossauro',7:'pterodactilo',8:'plesiossauro'};
const ESPECIES=(process.env.ESPECIES||'6,7,8').split(',').map(Number);
const CLIPS=['Idle','Walk','Run','Attack','Death','Jump'];
for(const k of ESPECIES){
  const g=await cx.newPage();g.setDefaultTimeout(240000);
  g.on('pageerror',e=>errs.push(NOMES[k]+': '+String(e)));
  await g.goto(U+'diagnostico-modelos.html');
  await g.waitForFunction('window.ready!==undefined');await g.waitForTimeout(800);
  await g.selectOption('#sp',String(k));
  await g.waitForFunction(k=>window.ready===k,k);await g.waitForTimeout(1200);
  console.log(NOMES[k],await g.evaluate(()=>document.querySelector('#info').textContent.split('\n').slice(0,3).join(' | ')));
  await g.evaluate(()=>{if(document.querySelector('#pl').textContent.includes('Pausar'))document.querySelector('#pl').click()});
  const canvas=await g.$('#v canvas');
  if(MODO!='olhos'){
    await g.selectOption('#cam','q');
    for(const clip of CLIPS){
      await g.selectOption('#an',clip);await g.waitForTimeout(200);
      await g.evaluate(()=>{if(document.querySelector('#pl').textContent.includes('Pausar'))document.querySelector('#pl').click()});
      for(const ph of[0,.25,.5,.75]){
        await g.evaluate(ph=>{diag.frame();diag.d.pivot.position.set(0,diag.d.pivot.position.y,0);diag.setPhase(ph)},ph);
        await g.waitForTimeout(120);
        await canvas.screenshot({path:path.join(OUT,'animacoes',`${NOMES[k]}-${clip.toLowerCase()}-${ph*100}.png`)});
      }
    }
  }
  if(MODO!='animacoes'){
    // cabeca de perto: amplia o pivot e centra o osso Head no alvo da camera
    for(const cam of['side','q','front','top']){
      await g.selectOption('#an','Idle');await g.waitForTimeout(200);
      await g.evaluate(()=>{if(document.querySelector('#pl').textContent.includes('Pausar'))document.querySelector('#pl').click()});
      await g.selectOption('#cam',cam);
      const info=await g.evaluate(()=>{
        diag.frame();diag.setPhase(.12);
        const d=diag.d,base=d.scale;
        d.pivot.scale.setScalar(base*3.2);
        d.pivot.updateMatrixWorld(true);
        const bones=diag.bones(),head=bones.Head,end=bones.Head_end;
        const len=parseFloat(document.querySelector('#info').textContent.match(/comprimento ([\d.]+)/)?.[1]||10);
        // alvo da camera no diag: (0, len*.16, 0); centra entre Head e Head_end
        const cxp=(head[0]+end[0])/2,cyp=(head[1]+end[1])/2,czp=(head[2]+end[2])/2;
        d.pivot.position.x+=-cxp;d.pivot.position.y+=len*.16-cyp;d.pivot.position.z+=-czp;
        d.pivot.updateMatrixWorld(true);diag.render();
        return{head,end,eyes:d.eyes};
      });
      console.log(NOMES[k],cam,'head',info.head.map(v=>+v.toFixed(2)),'eyes',info.eyes);
      await g.waitForTimeout(150);
      await canvas.screenshot({path:path.join(OUT,'olhos',`${NOMES[k]}-cabeca-${cam}.png`)});
      // restaura escala/posicao p/ proxima vista
      await g.evaluate(()=>{diag.d.pivot.scale.setScalar(diag.d.scale);diag.d.pivot.position.set(0,0,0);diag.setPhase(.12)});
    }
  }
  await g.close();
}
console.log('erros de pagina:',errs.slice(0,8));
await b.close();srv.close();
