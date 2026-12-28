// Uso: node testes/capturas-plantas.mjs <rotulo> [low|med|high] [variantes csv]
// Variantes (experimento tarefa 3, um fator por vez, restaurando entre elas):
// base, sem-normal, sem-vertexcolor, lado-frente, sem-sombra
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.HOME+'/workspace/herk-edit-kit/node_modules/playwright');
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rotulo=process.argv[2]||'antes-tarefa3',Q=process.argv[3]||'high';
const variantes=(process.argv[4]||'base').split(',').filter(Boolean);
const OUT=path.join(ROOT,'capturas',rotulo);fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.fbx':'application/octet-stream','.md':'text/plain'};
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
const g=await cx.newPage();g.setDefaultTimeout(300000);
g.on('pageerror',e=>errs.push(String(e)));g.on('console',m=>{if(m.type()=='error'||m.type()=='warning')console.log('console',m.type(),m.text().slice(0,300))});
await g.goto(U+'index.html?debug');await g.waitForTimeout(9000);
await g.selectOption('#q',Q);await g.click('#solo');
try{await g.waitForFunction('window.bruma&&bruma().W',{timeout:60000})}catch(e){
console.log('DEBUG',await g.evaluate(()=>({bruma:typeof window.bruma,txt:document.body.innerText.slice(0,400)})));
await g.screenshot({path:path.join(OUT,'debug.png')});console.log('errs',errs);throw e}await g.waitForTimeout(12000);
await g.evaluate(()=>{const{W}=bruma();W.time=.5;W.wx='limpo';W.next=999;W.rain=0;W.cloud=0});
await g.waitForTimeout(8000);
// acha o vegMat (material compartilhado das InstancedMesh de vegetacao)
const achou=await g.evaluate(()=>{
  const b=bruma();
  let cena=b.camera.parent||b.meshes.map(m=>m?.o||m).find(m=>m?.parent)?.parent;
  if(cena)while(cena.parent)cena=cena.parent;
  if(!cena)return 'sem cena meshes='+b.meshes.length+' camParent='+!!b.camera.parent+' part='+Object.keys(b.particles||{});
  let veg=null,n=0;
  cena.traverse(o=>{if(o.isInstancedMesh&&o.material?.alphaTest===.45&&o.material?.vertexColors){veg=o.material;n++}});
  if(!veg)return 'vegMat nao achado';
  window.__veg=veg;window.__cena=cena;
  window.__orig={normalMap:veg.normalMap,vertexColors:veg.vertexColors,side:veg.side,map:veg.map,alphaTest:veg.alphaTest,onBeforeCompile:veg.onBeforeCompile};
  return 'ok '+n+' instanced, side='+veg.side+' normalMap='+!!veg.normalMap});
console.log(achou);
console.log(await g.evaluate(()=>{const m=window.__veg,t=m.map,img=t.image;
 const c=img.getContext('2d');const px=(x,y)=>[...c.getImageData(x,y,1,1).data];
 let inst=null;window.__cena.traverse(o=>{if(!inst&&o.isInstancedMesh&&o.material===m&&o.count>50)inst=o});
 const uv=inst?.geometry.attributes.uv, col=inst?.geometry.attributes.color, nor=inst?.geometry.attributes.normal;
 return JSON.stringify({map:{w:img.width,h:img.height,colorSpace:t.colorSpace,flipY:t.flipY,wrapS:t.wrapS,minFilter:t.minFilter,genMip:t.generateMipmaps,premult:t.premultiplyAlpha},
 pxFrond:img&&px(128,380),pxLeaf:img&&px(384,128),pxGrad:img&&px(640,300),pxSolid:img&&px(640,128),pxTransp:img&&px(20,380),
 instCount:inst?.count,uv0:uv&&[uv.getX(0),uv.getY(0)],uvMid:uv&&[uv.getX(uv.count>>1),uv.getY(uv.count>>1)],
 col0:col&&[col.getX(0),col.getY(0),col.getZ(0)],nor0:nor&&[nor.getX(0),nor.getY(0),nor.getZ(0)],
 emissive:m.emissive?.getHexString(),envInt:m.envMapIntensity})}))
for(const v of variantes){
  await g.evaluate(v=>{
    const veg=window.__veg,o=window.__orig;
    veg.normalMap=o.normalMap;veg.vertexColors=o.vertexColors;veg.side=o.side;veg.map=o.map;veg.alphaTest=o.alphaTest;veg.emissive?.setRGB(0,0,0);veg.onBeforeCompile=o.onBeforeCompile;veg.customProgramCacheKey=()=>'orig';if(o.map){o.map.minFilter=1008;o.map.generateMipmaps=true;o.map.needsUpdate=true}const{W}=bruma();W.time=.5;W.wx='limpo';W.next=999;W.rain=0;W.cloud=0;
    window.__cena.traverse(x=>{if(x.isMesh){x.castShadow=x.userData.__cs??x.castShadow;x.receiveShadow=x.userData.__rs??x.receiveShadow}});
    if(v=='sem-normal')veg.normalMap=null;
    if(v=='sem-vertexcolor')veg.vertexColors=false;
    if(v=='lado-frente')veg.side=0; // FrontSide
    if(v.startsWith('viz-')){const orig=o.onBeforeCompile;const expr=v=='viz-face'?'faceDirection>0.?vec3(0.,1.,0.):vec3(1.,0.,0.)':v=='viz-normal'?'inverseTransformDirection(normal,viewMatrix)*.5+.5':'diffuseColor.rgb*3.';
veg.onBeforeCompile=sh=>{orig(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance='+expr+';diffuseColor.rgb=vec3(0.);')};veg.customProgramCacheKey=()=>v}
    if(v=='flip-apos-mapas'){const orig=o.onBeforeCompile;veg.onBeforeCompile=sh=>{orig(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal*=faceDirection;')};veg.customProgramCacheKey=()=>'flipapos'}
    if(v=='emissivo')veg.emissive.setRGB(.45,.45,.45);
    if(v=='normal-cima'){const orig=o.onBeforeCompile;veg.onBeforeCompile=sh=>{orig(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')};veg.customProgramCacheKey=()=>'normalcima'}
    if(v=='mapa-branco'){const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,4,4);const t=new (Object.getPrototypeOf(o.map).constructor)(c);t.colorSpace=o.map.colorSpace;veg.map=t}
    if(v=='flip-corrigido'){const orig=o.onBeforeCompile;veg.onBeforeCompile=sh=>{orig(sh);sh.fragmentShader=sh.fragmentShader.replace('normal*=faceDirection;','')};veg.customProgramCacheKey=()=>'flipfix'}
    if(v=='sem-alpha')veg.alphaTest=0;
    if(v=='sem-mipmap'&&veg.map){veg.map.minFilter=1006;veg.map.generateMipmaps=false;veg.map.needsUpdate=true}
    if(v=='sem-mapa')veg.map=null;
    if(v=='sem-sombra')window.__cena.traverse(x=>{if(x.isMesh){x.userData.__cs=x.castShadow;x.userData.__rs=x.receiveShadow;x.castShadow=false;x.receiveShadow=false}});
    veg.needsUpdate=true;
  },v);
  await g.waitForTimeout(12000);
  const nome=variantes.length>1?'meiodia-'+v:'meiodia';
  await g.screenshot({path:path.join(OUT,nome+'.png')});
  info[nome]=await g.evaluate(()=>{try{const i=bruma().R.info.render;return{calls:i.calls,triangles:i.triangles}}catch{return null}}).catch(()=>null);
  console.log(nome,JSON.stringify(info[nome]));
}
fs.writeFileSync(path.join(OUT,'info-'+Q+'.json'),JSON.stringify({qualidade:Q,info,erros:errs.slice(0,5)},null,1));
console.log('erros de pagina:',errs.slice(0,5));
await b.close();srv.close();
