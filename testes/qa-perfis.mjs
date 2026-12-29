// Custo por perfil (Baixo/Medio/Alto) num mesmo ponto de vista, p/ comparar
// antes/depois de uma rodada: node testes/qa-perfis.mjs <pasta-do-jogo>
// Mede chamadas de desenho e triangulos do renderer + fps headless (SwiftShader,
// so comparativo). Precisa do three 0.160 local em /tmp/three160 (rota).
import{createServer}from'node:http';import{readFile}from'node:fs/promises';
import{extname,join,normalize}from'node:path';
const{chromium}=await import(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright/lib/server/registry/index.js').catch(()=>({}));
const pw=await import('playwright-core').catch(()=>null);
let browserType;
try{browserType=(await import(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright/index.mjs')).chromium}
catch(e){console.error('playwright nao encontrado');process.exit(2)}
const raiz=process.argv[2]||'.';
const tipos={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.fbx':'application/octet-stream','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=createServer(async(req,res)=>{try{
 let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p=='/')p='/index.html';
 const f=join(raiz,normalize(p));const d=await readFile(f);
 res.writeHead(200,{'content-type':tipos[extname(f)]||'application/octet-stream'});res.end(d);
}catch{res.writeHead(404);res.end()}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+srv.address().port+'/';
const nav=await browserType.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await nav.newContext({viewport:{width:760,height:360},hasTouch:true,isMobile:true});
const g=await ctx.newPage();
g.on('dialog',d=>d.accept());
await g.route('**cdn.jsdelivr.net/npm/three@0.160.0/**',async r=>{
 const u=new URL(r.request().url());
 const f='/tmp/three160'+u.pathname.replace('/npm/three@0.160.0','');
 try{r.fulfill({contentType:'text/javascript',body:await readFile(f)})}catch{r.abort()}});
await g.route('**cdn.jsdelivr.net/npm/peerjs@**',async r=>{
 try{r.fulfill({contentType:'text/javascript',body:await readFile(join(raiz,'testes/fake-peer.js'))})}catch{r.abort()}});
await g.goto(url+'?debug');
await g.evaluate(()=>{localStorage.clear();localStorage['bruma-tut']='1'});
await g.reload();await g.waitForTimeout(3500);
const saida={pasta:raiz};
for(const q of['low','med','high']){
 await g.evaluate(()=>{document.querySelector('#menu').style.display=''});
 await g.selectOption('#q',q).catch(()=>{});
 // entra solo como raptor (especie 0) se ainda nao entrou
 const dentro=await g.evaluate(()=>!!window.bruma&&bruma().W.p[0]&&document.querySelector('#hud').style.display!='none').catch(()=>false);
 if(!dentro){
  await g.click('[data-k="0"]').catch(()=>{});
  await g.click('#solo').catch(()=>{});
  await g.waitForTimeout(6000);
 }
 await g.evaluate(()=>{const b=bruma();b.W.time=.42;
  if(b.teleport)b.teleport(28,-20,b.world.H(28,-20));
  if(b.look)b.look(0,.42)});
 await g.waitForTimeout(7000);
 saida[q]=await g.evaluate(()=>new Promise(res=>{
  const b=bruma();let quadros=0;const t0=performance.now();
  const conta=()=>{quadros++;if(performance.now()-t0<5000)requestAnimationFrame(conta);
   else{const i=(b.renderer||b.R).info;res({fps:+(quadros/((performance.now()-t0)/1000)).toFixed(2),
    chamadas:i.render.calls,triangulos:i.render.triangles,
    geometrias:i.memory.geometries,texturas:i.memory.textures})}};
  requestAnimationFrame(conta)}));
 // volta ao menu p/ trocar qualidade (o seletor vive no menu)
 await g.evaluate(()=>{const m=document.querySelector('#menu');if(m)m.style.display='block'});
}
console.log(JSON.stringify(saida,null,1));
await nav.close();srv.close();
