// QA 2.7.0: relay WSS/MQTT REAL (broker publico de verdade, sem falso).
// 3 abas do jogo real: anfitriao cria sala, 2 convidados entram pelo
// codigo, sincroniza clima/movimento, convidado cai e volta sozinho,
// mede latencia (pingMs do pong). Da raiz: node testes/qa-server.mjs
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
const proxy=process.env.https_proxy||process.env.HTTPS_PROXY;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],...(proxy?{proxy:{server:proxy,bypass:'127.0.0.1,localhost'}}:{})})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'],...(proxy?{proxy:{server:proxy,bypass:'127.0.0.1,localhost'}}:{})})}
const errs=[];
const cx=await b.newContext({viewport:{width:480,height:270},serviceWorkers:'block',hasTouch:true});
const threeLocal=process.env.HOME+'/workspace/motion-libs/node_modules/three';
if(fs.existsSync(path.join(threeLocal,'build/three.module.js')))
 await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(threeLocal,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});

// Ponte SO do QA: o proxy deste sandbox bloqueia WSS:8084 p/ o Chromium
// (Node passa). A aba fala com a ponte local, a ponte fala com o broker
// REAL — jogo, protocolo e broker sao os de verdade; no celular a
// conexao e direta, sem ponte.
await cx.routeWebSocket(/emqx\.io/,ws=>{
 const target=ws.url();const up=new WebSocket(target,'mqtt');up.binaryType='arraybuffer';
 const queue=[];let open=false;
 up.onopen=()=>{open=true;for(const m of queue)up.send(m);queue.length=0};
 up.onmessage=e=>{try{ws.send(Buffer.from(e.data))}catch{}};
 up.onclose=()=>{try{ws.close()}catch{}};
 ws.onMessage(m=>{const b=Buffer.isBuffer(m)?m:Buffer.from(m);
  if(open)up.send(b);else queue.push(b)});
 ws.onClose(()=>{try{up.close()}catch{}})});
async function page(tk,nome,sp){const g=await cx.newPage();g.on('pageerror',e=>errs.push(nome+': '+e));
 await g.addInitScript(t=>{localStorage.tk=t;localStorage['bruma-tut']='1';localStorage['bruma-q']='low'},tk);
 await g.goto(U+'index.html?debug');await g.waitForTimeout(2500);
 await g.evaluate(([n,s])=>{document.getElementById('nome').value=n;document.getElementById('sp').value=s},[nome,sp]);
 return g}
const t0=Date.now();
const host=await page('tk-anfitriao-relay','Gabriel','0');
await host.click('#criar');
await host.waitForFunction('window.bruma&&bruma().W',null,{timeout:90000});
await host.waitForFunction('bruma().netInfo().relays.some(r=>r.open)',null,{timeout:60000});
const code=await host.evaluate(()=>bruma().code);
console.log('sala criada:',code,'relays anfitriao:',await host.evaluate(()=>JSON.stringify(bruma().netInfo().relays)));
await host.click('#rc-close').catch(()=>{});
const g1=await page('tk-bia-relay','Bia','1');
await g1.evaluate(c=>document.getElementById('cod').value=c,code);
await g1.click('#entrar');
await g1.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[1]&&bruma().me==1',null,{timeout:120000});
console.log('convidada 1 entrou pelo relay real em',Math.round((Date.now()-t0)/1000),'s');
const g2=await page('tk-caio-relay','Caio','3');
await g2.evaluate(c=>document.getElementById('cod').value=c,code);
await g2.click('#entrar');
try{for(let i=0;i<8;i++){try{await g2.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[2]&&bruma().me==2',null,{timeout:15000});break}
 catch(e){console.log('g2 aguardando',i,await g2.evaluate(()=>({msg:document.getElementById('msg').textContent,net:bruma().netInfo(),me:bruma().me,temW:!!bruma().W})).catch(x=>String(x)));if(i==7)throw e}}}
catch(e){console.log('g2 travou:',await g2.evaluate(()=>({msg:document.getElementById('msg').textContent,net:bruma().netInfo(),me:bruma().me,temW:!!bruma().W})).catch(x=>String(x)));
 console.log('host:',await host.evaluate(()=>({jogadores:bruma().W.p.map(p=>!!p),net:bruma().netInfo()})).catch(x=>String(x)));
 console.log('erros:',JSON.stringify(errs));throw e}
console.log('convidado 2 entrou pelo relay real');
await host.waitForFunction('bruma().W.p.filter(Boolean).length==3',null,{timeout:60000});
for(const[g,nome]of[[host,'anfitriao'],[g1,'bia'],[g2,'caio']]){
 const v=await g.evaluate(()=>({me:bruma().me,names:bruma().names,jogadores:bruma().W.p.map(p=>p&&p.k)}));
 console.log(nome,JSON.stringify(v));
 if(v.jogadores.filter(x=>x!==null).length!=3)throw new Error(nome+' nao ve 3 jogadores');
 if(v.names.join('/')!='Gabriel/Bia/Caio')throw new Error(nome+' nomes errados: '+v.names)}
await host.evaluate(()=>{const W=bruma().W;W.time=.62;W.wx='chuva';W.next=9999;W.rain=1;W.cloud=1});
for(const g of[g1,g2])await g.waitForFunction("bruma().W.wx=='chuva'&&bruma().W.time>.6",{timeout:30000});
console.log('clima/horario sincronizados nos 3 via relay');
const antes=await host.evaluate(()=>bruma().W.p[2].x);
await g2.evaluate(()=>{bruma().mine.x+=2});
await host.waitForFunction(a=>Math.abs(bruma().W.p[2].x-a)>1,antes,{timeout:30000});
console.log('movimento do 3o jogador sincronizou');
// latencia ida-volta medida pelo ping/pong do jogo
await g1.waitForFunction('bruma().netInfo().pingMs!==null',null,{timeout:30000});
await g2.waitForFunction('bruma().netInfo().pingMs!==null',null,{timeout:30000});
console.log('ping convidada1:',await g1.evaluate(()=>bruma().netInfo().pingMs),'ms · convidado2:',await g2.evaluate(()=>bruma().netInfo().pingMs),'ms');
// derruba o WebSocket do convidado 2 -> reconecta e volta p/ mesmo slot
await g2.evaluate(()=>bruma().dropConn());
await g2.waitForFunction('bruma().netInfo().relays.some(r=>r.open)',null,{timeout:60000});
await host.evaluate(()=>{bruma().W.time=.66});
await g2.waitForFunction('bruma().W.time>.64&&bruma().me==2',null,{timeout:60000});
console.log('convidado 2 caiu e voltou sozinho p/ slot 2:',await g2.evaluate(()=>JSON.stringify(bruma().netInfo())));
await host.waitForTimeout(1500);
await host.screenshot({path:path.join(OUT,'host-relay-3jogadores.png')});
await g1.close();
await host.waitForFunction('bruma().W.p[1].off&&!bruma().W.p[2].off',null,{timeout:60000});
await host.evaluate(()=>{bruma().W.time=.7});
await g2.waitForFunction('bruma().W.time>.68',null,{timeout:30000});
console.log('convidada 1 saiu; anfitriao + convidado 2 seguem sincronizados');
console.log('erros:',JSON.stringify(errs));
await b.close();srv.close();
if(errs.length)process.exit(1);
console.log('QA RELAY REAL OK');
