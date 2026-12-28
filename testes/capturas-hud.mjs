// Uso: node testes/capturas-hud.mjs <rotulo>
// Tarefa 5: HUD em 844x390, 390x844 e 320x568; estados normal, expandido
// (botao #panel-more, se existir) e valores baixos. Mede o DOM: elementos
// fora da tela, rotulos cortados, sobreposicoes e alvos de toque < 44px.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'base';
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
 const nome=el=>el.id?'#'+el.id:(el.dataset?.a?'bt:'+el.dataset.a:el.className||el.tagName);
 const fora=[],cortados=[],alvos=[];
 for(const el of document.querySelectorAll('#hud *')){
  if(!vis(el))continue;const r=el.getBoundingClientRect();
  if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)
   fora.push(`${nome(el)} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)} de ${innerWidth}x${innerHeight}`)}
 for(const el of document.querySelectorAll('#bt .lbl,#bars .mini label,#st div,#quest .q-main,#quest small')){
  if(!vis(el))continue;
  if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)
   cortados.push(`${nome(el)} "${el.textContent.trim()}" scroll ${el.scrollWidth}x${el.scrollHeight} caixa ${el.clientWidth}x${el.clientHeight}`)}
 for(const el of document.querySelectorAll('#hud button')){
  if(!vis(el))continue;const r=el.getBoundingClientRect();
  if(r.width<44||r.height<44)alvos.push(`${nome(el)} ${Math.round(r.width)}x${Math.round(r.height)}`)}
 const caixas=[...document.querySelectorAll('#panel,#compass,#found,#quest,#joy,#bt button')]
  .filter(vis).map(el=>({n:nome(el),r:el.getBoundingClientRect()}));
 const sobre=[];
 for(let i=0;i<caixas.length;i++)for(let j=i+1;j<caixas.length;j++){
  const a=caixas[i].r,c=caixas[j].r;
  const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left);
  const oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
  if(ox>2&&oy>2)sobre.push(`${caixas[i].n} x ${caixas[j].n} (${Math.round(ox)}x${Math.round(oy)})`)}
 const panel=document.getElementById('panel').getBoundingClientRect();
 return{painel:{w:Math.round(panel.width),h:Math.round(panel.height),
  aberto:document.getElementById('panel').classList.contains('open')},
  fora,cortados,alvosMenores44:alvos,sobreposicoes:sobre}};
const soTam=(process.argv[3]||'').split(',').filter(Boolean);
const tamanhos=[['paisagem',844,390],['retrato',390,844],['pequeno',320,568]]
 .filter(([n])=>!soTam.length||soTam.includes(n));
const resultado={};const errs=[];
for(const [tn,w,h] of tamanhos){
 const cx=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',hasTouch:true});
 await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
 const TH=process.env.THREE160||'/tmp/three160';
 await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{
  const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(TH,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
 const g=await cx.newPage();g.setDefaultTimeout(300000);
 g.on('pageerror',e=>errs.push(tn+': '+String(e)));
 await g.goto(U+'index.html?debug');await g.waitForTimeout(7000);
 await g.selectOption('#q','high');await g.click('#solo');
 await g.waitForFunction('window.bruma&&bruma().W');await g.waitForTimeout(10000);
 await g.evaluate(()=>{const{W}=bruma();W.time=.5;W.wx='limpo';W.next=999;W.rain=0;W.cloud=0});
 resultado[tn]={};
 const foto=async estado=>{await g.screenshot({path:path.join(OUT,`${tn}-${estado}.png`)});
  resultado[tn][estado]=await g.evaluate(medir)};
 // normal: espera o flash inicial do painel (se houver) expirar
 await g.waitForTimeout(6000);await foto('normal');
 // expandido: clica no botao de detalhes, se existir
 const temBotao=await g.evaluate(()=>!!document.getElementById('panel-more'));
 if(temBotao){await g.click('#panel-more');await g.waitForTimeout(800)}
 await foto('expandido');
 if(temBotao){await g.click('#panel-more');await g.waitForTimeout(500)}
 // valores baixos: fome/sede sempre visiveis; energia/folego baixos
 // devem trazer o resto do painel de volta
 await g.evaluate(()=>{const q=bruma().W.p[0];q.h=55;q.f=12;q.w=9;q.en=15;q.e=10});
 await g.waitForTimeout(900);await foto('baixo');
 resultado[tn].info=await g.evaluate(()=>{try{const i=bruma().R.info.render;
  return{calls:i.calls,triangles:i.triangles}}catch{return null}}).catch(()=>null);
 await cx.close();
 console.log(tn,JSON.stringify(resultado[tn],null,1))}
fs.writeFileSync(path.join(OUT,'medicao.json'),JSON.stringify({resultado,erros:errs.slice(0,5)},null,1));
console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
