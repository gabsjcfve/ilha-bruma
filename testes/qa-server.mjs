// QA 2.5.1: sala com 3 pessoas (3 abas, PeerJS falso via BroadcastChannel).
// Anfitriao cria, dois convidados entram com o mesmo codigo, estado sincroniza
// nos tres, um sai e os outros dois continuam. Da raiz: node testes/qa-3jogadores.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','server');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];
const cx=await b.newContext({viewport:{width:640,height:360},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const threeLocal=process.env.HOME+'/workspace/motion-libs/node_modules/three';
if(fs.existsSync(path.join(threeLocal,'build/three.module.js')))
 await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(threeLocal,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
async function page(tk,nome,sp){const g=await cx.newPage();g.on('pageerror',e=>errs.push(nome+': '+e));
 await g.addInitScript(t=>{localStorage.tk=t;localStorage['bruma-tut']='1';localStorage['bruma-q']='low'},tk);
 await g.goto(U+'index.html?debug');await g.waitForTimeout(2500);
 await g.evaluate(([n,s])=>{document.getElementById('nome').value=n;document.getElementById('sp').value=s},[nome,sp]);
 return g}
const host=await page('tk-anfitriao','Gabriel','0');
await host.click('#criar');
try{await host.waitForFunction('window.bruma&&bruma().W',null,{timeout:90000})}
catch(e){console.log('host nao gerou:',await host.evaluate(()=>({msg:document.getElementById('msg').textContent,
 boot:document.getElementById('boot-txt')?.textContent,bruma:!!window.bruma})).catch(x=>String(x)));
 console.log('erros ate aqui:',JSON.stringify(errs));await host.screenshot({path:path.join(OUT,'host-falha.png')});throw e}
await host.click('#rc-close');await host.click('#panel-more');
await host.waitForFunction("document.querySelector('#st').textContent.includes('Sala ')",{timeout:60000});
const code=await host.evaluate(()=>bruma().code);
console.log('sala criada:',code);
const g1=await page('tk-bia','Bia','1');
await g1.evaluate(c=>document.getElementById('cod').value=c,code);
await g1.click('#entrar');
await g1.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[1]',null,{timeout:120000});
console.log('convidada 1 entrou, me=',await g1.evaluate(()=>bruma().me));
const g2=await page('tk-caio','Caio','3');
await g2.evaluate(c=>document.getElementById('cod').value=c,code);
await g2.click('#entrar');
await g2.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[2]',null,{timeout:120000});
console.log('convidado 2 entrou, me=',await g2.evaluate(()=>bruma().me));
await host.waitForFunction('bruma().W.p.filter(Boolean).length==3',null,{timeout:60000});
for(const[g,nome]of[[host,'anfitriao'],[g1,'bia'],[g2,'caio']]){
 const v=await g.evaluate(()=>({me:bruma().me,names:bruma().names,
  jogadores:bruma().W.p.map(p=>p&&p.k),off:bruma().W.p.map(p=>p&&!!p.off)}));
 console.log(nome,JSON.stringify(v));
 if(v.jogadores.filter(x=>x!==null).length!=3)throw new Error(nome+' nao ve 3 jogadores');
 if(v.names.join('/')!='Gabriel/Bia/Caio')throw new Error(nome+' nomes errados: '+v.names)}
// clima/horario do anfitriao chega nos dois convidados
await host.evaluate(()=>{const W=bruma().W;W.time=.62;W.wx='chuva';W.next=9999;W.rain=1;W.cloud=1});
for(const g of[g1,g2])await g.waitForFunction("bruma().W.wx=='chuva'&&bruma().W.time>.6",{timeout:30000});
console.log('clima/horario sincronizados nos 3');
// movimento do convidado 2 chega no anfitriao (passo curto, dentro do credito)
const antes=await host.evaluate(()=>bruma().W.p[2].x);
await g2.evaluate(()=>{bruma().mine.x+=2});
await host.waitForFunction(a=>Math.abs(bruma().W.p[2].x-a)>1,antes,{timeout:30000});
console.log('movimento do 3o jogador sincronizou');
// 2.6.1: derruba a conexao do convidado 2 -> volta sozinho p/ mesmo slot
await g2.evaluate(()=>bruma().dropConn());
await g2.waitForFunction('bruma().netInfo().connOpen',null,{timeout:30000});
await host.evaluate(()=>{bruma().W.time=.66});
await g2.waitForFunction('bruma().W.time>.64&&bruma().me==2',null,{timeout:30000});
console.log('convidado 2 caiu e voltou sozinho p/ slot 2, estado ressincronizado',await g2.evaluate(()=>JSON.stringify(bruma().netInfo())));
await host.waitForTimeout(1500);
await host.screenshot({path:path.join(OUT,'host-3jogadores.png')});
console.log('painel anfitriao:',await host.evaluate(()=>document.querySelector('#st').textContent.replace(/\s+/g,' ')));
await host.evaluate(()=>bruma().act('map'));await host.waitForTimeout(800);
await host.screenshot({path:path.join(OUT,'mapa-3jogadores.png')});
await host.evaluate(()=>bruma().act('map'));
// um sai (fecha a aba): os outros dois continuam
await g1.close();
await host.waitForFunction('bruma().W.p[1].off&&!bruma().W.p[2].off',null,{timeout:30000});
await host.evaluate(()=>{bruma().W.time=.7});
await g2.waitForFunction('bruma().W.time>.68',null,{timeout:30000});
console.log('convidada 1 saiu; anfitriao + convidado 2 seguem sincronizados');
console.log('erros:',JSON.stringify(errs));
await b.close();srv.close();
if(errs.length)process.exit(1);
console.log('QA SERVER OK');
