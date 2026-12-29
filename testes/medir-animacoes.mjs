// Uso: node testes/medir-animacoes.mjs <saida.json>
// Mede ossos Walk/Run com IK ligado e desligado, adulto e filhote,
// chao plano/subida/descida/irregular. Sem capturas.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=process.argv[2]||'medidas-animacoes.json';
const NOMES=['raptor','parassauro','triceratopo','trex','estegossauro','apatossauro'];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;
try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const cx=await b.newContext({viewport:{width:640,height:400},serviceWorkers:'block'});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const TH=process.env.THREE160||'/tmp/three160';
await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
const g=await cx.newPage();g.setDefaultTimeout(120000);
const errs=[];g.on('pageerror',e=>errs.push(String(e)));
await g.goto(U+'diagnostico-modelos.html');
const out={};
for(let k=0;k<6;k++){
  out[NOMES[k]]={};
  for(const age of['1','.45']){
    await g.evaluate(([k,age])=>{document.querySelector('#age').value=age;
      const s=document.querySelector('#sp');s.value=String(k);s.dispatchEvent(new Event('change',{bubbles:true}))},[k,age]);
    await g.waitForFunction(k=>window.ready===k&&window.diag&&diag.d,k);
    await g.evaluate(()=>{if(!document.querySelector('#pl').textContent.includes('Reproduzir'))document.querySelector('#pl').click()});
    for(const clip of['Walk','Run']){
      await g.evaluate(clip=>{const s=document.querySelector('#an');s.value=clip;s.dispatchEvent(new Event('change',{bubbles:true}))},clip);
      for(const[modo,ik,gr]of[['ik',true,'flat'],['raw',false,'flat'],['subida',true,'up'],['descida',true,'down'],['irregular',true,'rough']]){
        if(age!='1'&&modo!='ik')continue;
        const amostras=await g.evaluate(([ik,gr])=>{
          document.querySelector('#gt').checked=ik;document.querySelector('#gr').value=gr;
          const N=48,a=[];for(let i=0;i<N;i++){diag.setPhase(i/N);a.push(diag.bones())}return a;
        },[ik,gr]);
        out[NOMES[k]][`${clip}-${age=='1'?'adulto':'filhote'}-${modo}`]=amostras;
      }
    }
  }
  console.log(NOMES[k],'ok');
}
fs.writeFileSync(path.join(ROOT,'capturas',OUT),JSON.stringify(out));
console.log('erros',errs.slice(0,3));
await b.close();srv.close();
