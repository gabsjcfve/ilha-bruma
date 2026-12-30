// QA 2.6.0: arsenal de dinossauros — 3 abas, troca pela UI de verdade,
// companheiros veem + aviso, voltar preserva progresso, solo sem troca.
// Da raiz: node testes/qa-arsenal.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT=path.join(ROOT,'capturas','arsenal');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const U=`http://127.0.0.1:${srv.address().port}/`;
let b;try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
catch(e){b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']})}
const errs=[];
const cx=await b.newContext({viewport:{width:640,height:360},serviceWorkers:'block',hasTouch:true});
await cx.route('**/peerjs.min.js',r=>r.fulfill({path:path.join(ROOT,'testes/fake-peer.js'),contentType:'text/javascript'}));
const threeLocal='/tmp/three160';
if(fs.existsSync(path.join(threeLocal,'build/three.module.js')))
 await cx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const rel=r.request().url().split('three@0.160.0/')[1];
  r.fulfill({path:path.join(threeLocal,rel),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
async function page(tk,nome,sp){const g=await cx.newPage();g.on('pageerror',e=>errs.push(nome+': '+e));
 await g.addInitScript(t=>{localStorage.tk=t;localStorage['bruma-tut']='1';localStorage['bruma-q']='low'},tk);
 await g.goto(U+'index.html?debug');await g.waitForTimeout(2500);
 await g.evaluate(([n,s])=>{document.getElementById('nome').value=n;document.getElementById('sp').value=s},[nome,sp]);
 return g}
async function abrirTrocar(g){const aberto=await g.evaluate(()=>!document.getElementById('bt-sec').hidden);
 if(!aberto){await g.click('#bt-more');await g.waitForTimeout(400)}await g.click('[data-a=trocar]');await g.waitForTimeout(400)}
const host=await page('tk-ars-h','Gabriel','6'); // espinossauro
await host.click('#criar');
try{await host.waitForFunction('window.bruma&&bruma().W',null,{timeout:90000})}
catch(e){console.log('host nao gerou:',await host.evaluate(()=>({msg:document.getElementById('msg').textContent,boot:document.getElementById('boot-txt')?.textContent,bruma:!!window.bruma})).catch(x=>String(x)));console.log('erros:',JSON.stringify(errs));await host.screenshot({path:path.join(OUT,'host-falha.png')});throw e}
const code=await host.evaluate(()=>bruma().code);
await host.click('#rc-close');
const g1=await page('tk-ars-1','Bia','1');
await g1.evaluate(c=>document.getElementById('cod').value=c,code);await g1.click('#entrar');
await g1.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[1]',null,{timeout:120000});
const g2=await page('tk-ars-2','Caio','3');
await g2.evaluate(c=>document.getElementById('cod').value=c,code);await g2.click('#entrar');
await g2.waitForFunction('window.bruma&&bruma().W&&bruma().W.p[2]',null,{timeout:120000});
await host.waitForFunction('bruma().W.p.filter(Boolean).length==3',null,{timeout:60000});
console.log('sala com 3:',code);
// anfitriao adulto 62% p/ provar progresso guardado
await host.evaluate(()=>{const p=bruma().W.p[0];p.g=62;p.h=88;p.f=90;p.w=90;p.swapCd=0;p.combatT=0;bruma().W.time=.45});
// abre Mais -> Trocar dinossauro (UI de verdade)
await abrirTrocar(host);
await host.waitForFunction("!document.getElementById('arsenal').hidden",null,{timeout:10000});
const grade=await host.evaluate(()=>[...document.querySelectorAll('.ars-sp')].map(e=>e.textContent.replace(/\s+/g,' ')));
console.log('grade:',JSON.stringify(grade));
if(grade.length!=9||!grade[6].includes('Adulto 62%')||!grade[8].includes('Novo'))
 throw new Error('grade errada');
await host.screenshot({path:path.join(OUT,'grade-arsenal.png')});
// escolhe plesiossauro + confirma
await host.click('.ars-sp[data-k="8"]');await host.waitForTimeout(300);
await host.screenshot({path:path.join(OUT,'confirmar-troca.png')});
await host.click('#ars-go');
await host.waitForFunction('bruma().W.p[0].k==8',null,{timeout:30000});
for(const g of[g1,g2])await g.waitForFunction('bruma().W.p[0].k==8',null,{timeout:30000});
console.log('anfitriao virou plesiossauro; os dois companheiros veem');
await g1.waitForTimeout(600);
const aviso=await g1.evaluate(()=>document.getElementById('found').textContent);
console.log('aviso na Bia:',aviso);
if(!/Gabriel trocou para Plesiossauro/.test(aviso))throw new Error('aviso de troca nao chegou');
await host.waitForTimeout(1500);
await host.screenshot({path:path.join(OUT,'depois-troca-plesio.png')});
await g1.screenshot({path:path.join(OUT,'bia-ve-troca.png')});
// cooldown: reabrir mostra espera e nao confirma
await abrirTrocar(host);
await host.waitForTimeout(400);
const msgCd=await host.evaluate(()=>document.getElementById('ars-msg').textContent);
console.log('msg cooldown:',msgCd);
if(!/recarregando/.test(msgCd))throw new Error('cooldown nao mostrado');
await host.click('#ars-close');
// zera cooldown (QA) e volta pro espinossauro pela UI: progresso igual
await host.evaluate(()=>{bruma().W.p[0].swapCd=0;bruma().W.p[0].f=90;bruma().W.p[0].w=90});
await abrirTrocar(host);
await host.waitForTimeout(400);
const grade2=await host.evaluate(()=>[...document.querySelectorAll('.ars-sp')].map(e=>e.textContent.replace(/\s+/g,' ')));
console.log('grade na volta:',JSON.stringify(grade2));
if(!grade2[6].includes('Adulto 62%'))throw new Error('progresso do espino nao guardado na grade');
await host.click('.ars-sp[data-k="6"]');await host.waitForTimeout(300);
console.log('antes confirmar volta:',await host.evaluate(()=>({msg:document.getElementById('ars-msg').textContent,p:(()=>{const q=bruma().W.p[0];return{k:q.k,f:q.f,w:q.w,h:q.h,swapCd:q.swapCd,combatT:q.combatT,hurt:q.hurt}})()})));
await host.click('#ars-go');await host.waitForTimeout(1500);
console.log('depois confirmar volta:',await host.evaluate(()=>{const q=bruma().W.p[0];return{k:q.k,g:q.g,h:q.h,swapCd:q.swapCd}}));
await host.waitForFunction('bruma().W.p[0].k==6&&bruma().W.p[0].g>61&&bruma().W.p[0].g<63&&bruma().W.p[0].h>=88',null,{timeout:30000});
for(const g of[g1,g2])await g.waitForFunction('bruma().W.p[0].k==6',null,{timeout:30000});
console.log('voltou espinossauro Adulto 62% vida guardada (>=88, curou antes da 1a troca) — progresso preservado nos 3');
await host.waitForTimeout(1200);
await host.screenshot({path:path.join(OUT,'voltou-espino.png')});
// convidada troca pela UI tambem (Bia parassauro -> pterodactilo)
await g1.evaluate(()=>{});
await host.evaluate(()=>{bruma().W.p[1].swapCd=0;bruma().W.p[1].f=90;bruma().W.p[1].w=90;bruma().W.p[1].combatT=0});
await g1.waitForTimeout(800);
await abrirTrocar(g1);
await g1.waitForTimeout(400);await g1.click('.ars-sp[data-k="7"]');await g1.waitForTimeout(300);
await g1.click('#ars-go');
await host.waitForFunction('bruma().W.p[1].k==7',null,{timeout:30000});
console.log('convidada trocou p/ pterodactilo pelo anfitriao');
// solo: sem botao trocar (fecha as 3 abas p/ liberar CPU)
await host.close();await g1.close();await g2.close();
const solo=await page('tk-ars-solo','Gabriel','0');
await solo.evaluate(()=>document.getElementById('solo').scrollIntoView({block:'center'}));await solo.waitForTimeout(300);await solo.click('#solo',{noWaitAfter:true});
await solo.waitForFunction('window.bruma&&bruma().W',null,{timeout:90000});
const soloBtn=await solo.evaluate(()=>document.querySelector('[data-a=trocar]').style.display);
console.log('solo botao trocar display:',JSON.stringify(soloBtn));
if(soloBtn!='none')throw new Error('solo nao devia ter troca');
await solo.screenshot({path:path.join(OUT,'solo-sem-troca.png')});
console.log('erros:',JSON.stringify(errs));
await b.close();srv.close();
if(errs.length)process.exit(1);
console.log('QA ARSENAL OK');
