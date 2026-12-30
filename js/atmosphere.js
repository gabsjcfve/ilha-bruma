// Céu, luz, sombras, névoa, chuva, partículas e som ambiente (tudo derivado do estado oficial).
import * as T from 'three';
import {hash,smooth,clamp} from './world.js';
import {skyEnv,envStops,SHADOW,shadowTexel,BEAMS,beamStrength,beamAlpha,gradeAt,twilightAt,biomeMood,moodAt,lakeMistAt,wetVisual,lightningAt,gustAt,VOLCANO,volcanoK} from './palette.js';
import {WEATHER} from './weather.js';

const C=h=>new T.Color(h);

export function createAtmosphere(scene,camera,world,uni){
const hemi=new T.HemisphereLight(0xd8ecff,0x4a6a34,1.4),sun=new T.DirectionalLight(0xffe2b0,2),lamp=new T.PointLight(0xffc890,0,26,1.4);
// 2.5.3 piso de luz ambiente: mesmo se sombra/sol falharem num aparelho,
// terreno/vegetacao nunca viram preto (convidado via tudo preto na 2.5.2)
const amb=new T.AmbientLight(0xcfe4d8,.55);
scene.add(hemi,sun,sun.target,lamp,amb);scene.fog=new T.Fog(0x99aaa0,30,200);
const zenith={value:C(0)},mid={value:C(0)},horizon={value:C(0)},groundC={value:C(0)},cloud={value:0},sunv=uni.sunDir;
uni.gust??={value:.25};
const sky=new T.Mesh(new T.SphereGeometry(900,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{zen:zenith,mid,hor:horizon,gnd:groundC,cloud,uTime:uni.time,uSun:sunv,uSunCol:uni.sunCol,flash:uni.flash,fogCol:uni.fogColor,haze:uni.haze,uRainS:uni.rain,uWindS:uni.wind},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
fragmentShader:`uniform vec3 zen,mid,hor,gnd,uSun,uSunCol,fogCol;uniform float cloud,uTime,flash,haze,uRainS,uWindS;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=v.y;
vec3 c=y>=0.?mix(mix(hor,mid,smoothstep(0.,.32,y)),zen,smoothstep(.25,.85,y))
:mix(hor,gnd,smoothstep(0.,-.25,y));
float s=max(dot(v,uSun),0.);float low=clamp(1.-abs(uSun.y)*3.,0.,1.);
float az=pow(max(dot(normalize(vec3(v.x,0.,v.z)+vec3(.0001,0.,0.)),normalize(vec3(uSun.x,0.,uSun.z))),0.),3.);
c+=uSunCol*(pow(s,700.)*2.6+pow(s,24.)*.5+pow(s,3.)*.38*low+az*pow(1.-max(y,0.),2.)*low*.5)*(1.-cloud*.85);
float night=clamp(-uSun.y*4.,0.,1.);vec3 m=-uSun;c+=vec3(.75,.8,.9)*smoothstep(.9993,.9996,dot(v,m))*night*(1.-cloud);
vec2 sp=v.xz/(v.y+.35)*180.;c+=step(.996,h(floor(sp)))*night*(1.-cloud)*max(y,0.)*.8;
vec2 p=v.xz/(v.y+.12)*1.6+vec2(uTime*(.006+uWindS*.03),uTime*.004);float k=n(p)*.55+n(p*2.3)*.28+n(p*5.1)*.17;
float cv=smoothstep(.75-cloud*.6,1.-cloud*.35,k)*smoothstep(0.,.16,y);
// 2.0 barriga escura de nuvem de chuva/tempestade
vec3 cloudCol=mix(hor,vec3(dot(hor,vec3(.33))),.6)*(1.25-cloud*.55)*(.82+.18*k)*(1.-uRainS*.38*(.4+.6*k));
cloudCol+=uSunCol*(pow(s,2.)*low*.45+az*low*.18)*(1.-cloud*.6);
c=mix(c,cloudCol,cv);
vec2 p2=vec2(v.x/(abs(y)+.18)*.7,v.z/(abs(y)+.18)*2.6)+vec2(uTime*.004,0.);
float cir=smoothstep(.62,.92,n(p2))*(1.-smoothstep(.05,.3,y))*smoothstep(-.02,.04,y);
c=mix(c,mix(hor,uSunCol,.45),cir*.28*(1.-cloud*.7));
c=mix(c,fogCol,clamp(1.-max(y,0.)*mix(9.,1.3,haze),0.,1.));
gl_FragColor=vec4(c+flash,1.);
#include <colorspace_fragment>
}`}));sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

const soft=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const points=(n,opts)=>{const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const p=new T.Points(g,new T.PointsMaterial({transparent:true,depthWrite:false,map:soft,...opts}));p.frustumCulled=false;scene.add(p);return p};
// chuva em riscos
const MAXD=1600,rg=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(MAXD*6),3));
const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xbcd0e0,transparent:true,opacity:.45,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
// folhas caindo, vaga-lumes, bruma baixa e spray da cachoeira
const leaves=points(160,{size:.28,color:0xc9b84a,opacity:.9,alphaTest:.3}),flies=points(60,{size:.3,color:0xd8ff80,blending:T.AdditiveBlending});
const mist=points(70,{size:15,color:0xc4cfc6,opacity:.09}),spray=points(60,{size:3.2,color:0xffffff,opacity:.35});
// 2.0 respingo da chuva no chao (anel em volta do jogador) e o raio
// desenhado: linha quebrada no ceu que pisca junto do flash
const splash=points(140,{size:.32,color:0xdcecf4,opacity:.75});
const boltGeo=new T.BufferGeometry().setAttribute('position',
new T.BufferAttribute(new Float32Array(12*3),3));
const boltLine=new T.Line(boltGeo,new T.LineBasicMaterial({color:0xeaf2ff,
transparent:true,opacity:0,depthWrite:false,fog:false}));
boltLine.frustumCulled=false;boltLine.visible=false;scene.add(boltLine);
let boltT=0,boltAge=9,boltRestruck=false;
function strikeBolt(p){const az=Math.random()*6.283,d=320+Math.random()*260,
bx=p.x+Math.cos(az)*d,bz=p.z+Math.sin(az)*d,by=world.H(p.x,p.z)+150,
a=boltGeo.attributes.position.array;let x=bx,z=bz;
for(let i=0;i<12;i++){const t=i/11;
x+=(Math.random()-.5)*26*(1-t*.5);z+=(Math.random()-.5)*26*(1-t*.5);
a.set([x,by*(1-t)+Math.max(world.H(bx,bz),0)*t,z],i*3)}
boltGeo.attributes.position.needsUpdate=true;boltT=.42;boltAge=0;
boltRestruck=false;boltLine.visible=true}
// humor do bioma interpolado (transicao suave entre regioes); etapa 4:
// tint/mist/wet/windK tambem interpolam (cor da luz, bruma de lago,
// poca e abrigo de vento mudam ao cruzar de regiao, sem salto)
const mood={fog:C(0x86b088),thick:.14,canopy:.9,ground:C(0x40603a),
tint:C(0xd8f0b8),tintK:.2,mist:.5,wet:.95,windK:.65};
// Cinema item 10: luz volumetrica falsa — planos aditivos suaves
// alinhados ao sol, ancorados em arvores reais perto do jogador.
// Shader desvanece bordas e base (nunca tapa caminho/dino), profundidade
// ligada (tronco na frente oculta o feixe). Sem pos-processamento:
// 0/7/11 planos de 2 triangulos por qualidade.
const beamGeo=new T.PlaneGeometry(1,1).translate(0,.5,0);
const beamVert='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const beamFrag=`uniform vec3 uCol;uniform float uA,uTime,uPhase;varying vec2 vUv;
void main(){float side=pow(sin(3.14159*vUv.x),3.);
float vert=smoothstep(0.,.3,vUv.y)*(.45+.55*vUv.y)*(1.-smoothstep(.88,1.,vUv.y)*.55);
float bands=.86+.14*sin(vUv.y*11.-uTime*.35+uPhase*17.);
float a=uA*side*vert*bands;if(a<.002)discard;gl_FragColor=vec4(uCol,a);
#include <colorspace_fragment>}`;
const beams=Array.from({length:BEAMS.high.count},(_,i)=>{
const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
vertexShader:beamVert,fragmentShader:beamFrag,
uniforms:{uCol:{value:new T.Color(0xffe6a8)},uA:{value:0},
uTime:uni.time,uPhase:{value:i*.37}}});
const m=new T.Mesh(beamGeo,mat);m.visible=false;m.renderOrder=2;
m.frustumCulled=false;m.userData.anchor=null;scene.add(m);return m});
let beamName='med',beamAt={x:1e9,z:1e9};
const TREE_KIND=['tall','tall2','ancient','small','palm','araucaria','swamp'];
function refillBeams(p){
const q=BEAMS[beamName]||BEAMS.med;beamAt={x:p.x,z:p.z};
const cand=world.nearby(p.x,p.z,q.reach||42)
.filter(o=>TREE_KIND.includes(o.kind))
.map(o=>({o,d:Math.hypot(o.x-p.x,o.z-p.z),h:hash(Math.round(o.x*3),Math.round(o.z*3),77)}))
.filter(c=>c.d>13&&c.d<(q.reach||42))
.sort((a,b)=>a.h-b.h);
const picked=[];
for(const c of cand){if(picked.length>=q.count)break;
if(picked.some(k=>Math.hypot(k.o.x-c.o.x,k.o.z-c.o.z)<10))continue;
picked.push(c)}
beams.forEach((m,i)=>{const c=picked[i];
m.userData.anchor=c?{x:c.o.x,z:c.o.z,s:c.o.s||1,kind:c.o.kind,h:c.h}:null;
if(!c)m.visible=false})}

// ambiente de luz procedural: o gradiente do ceu + mancha do sol pintados
// num canvas equirretangular 128x64 viram envMap leve (scenery.js) — sem
// arquivo HDRI externo e sem custo por quadro (repinta so quando o balde
// de horario/nuvem/chuva muda, ~a cada 1,7 s de jogo no maximo)
const envCanvas=document.createElement('canvas');envCanvas.width=128;envCanvas.height=64;
const envTex=new T.CanvasTexture(envCanvas);
envTex.mapping=T.EquirectangularReflectionMapping;envTex.colorSpace=T.SRGBColorSpace;
uni.env??={value:null};uni.env.value=envTex;
let envKey='';
const css=h=>'#'+h.toString(16).padStart(6,'0');
const rgba=(h,a)=>`rgba(${h>>16&255},${h>>8&255},${h&255},${a})`;
function paintEnv(time,cl,rn,dir,env){
const key=Math.round(time*360)+':'+Math.round(cl*20)+':'+Math.round(rn*20);
if(key===envKey)return;envKey=key;
const g=envCanvas.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);
for(const[v,h]of envStops(time,cl,rn))gr.addColorStop(v,css(h));
g.fillStyle=gr;g.fillRect(0,0,128,64);
const sd=env.moon?dir.clone().negate():dir;
const a=env.moon?.45:Math.min(1,env.sunI+.3)*(1-cl*.85);
if(a>.02&&sd.y>-.3){const u=(Math.atan2(sd.z,sd.x)/6.2832+.5)*128;
const vv=(1-(Math.asin(Math.max(-1,Math.min(1,sd.y)))/3.1416+.5))*64,r=env.moon?7:20;
const rg=g.createRadialGradient(u,vv,0,u,vv,r);
rg.addColorStop(0,rgba(env.sun,a));rg.addColorStop(1,rgba(env.sun,0));
g.fillStyle=rg;for(const du of[-128,0,128]){g.save();g.translate(du,0);
g.fillRect(u-r,vv-r,r*2,r*2);g.restore()}}
envTex.needsUpdate=true}
let q={drops:800,motes:90,shadow:1024,rays:true,view:270},lastBolt=null,cave=0,T0=0;
const _sc=new T.Vector3(),_sr=new T.Vector3(),_su=new T.Vector3(),_sy=new T.Vector3(0,1,0),_sz=new T.Vector3(0,0,1),_bm=new T.Matrix4();
let shadowCfg=SHADOW.med,fogK=1;
function setQuality(quality,renderer,name='med',gfx){q=quality;beamName=name;beamAt={x:1e9,z:1e9};
// etapa3: sombra personalizada reusa extent/bias do degrau equivalente
shadowCfg=gfx?{...(SHADOW[gfx.shadow>=2048?'high':gfx.shadow>0?'med':'low']),map:gfx.shadow}:SHADOW[name]||SHADOW.med;
fogK=gfx?.fog??1;
sun.castShadow=!!shadowCfg.map;renderer.shadowMap.enabled=!!shadowCfg.map;
if(shadowCfg.map){sun.shadow.mapSize.set(shadowCfg.map,shadowCfg.map);
const s=shadowCfg.extent;
// faixa de profundidade apertada (sol a 95 m do alvo): menos acne sem
// precisar de bias grande que descola a sombra do pe do objeto
Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:15,far:185});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=shadowCfg.bias;sun.shadow.normalBias=shadowCfg.normalBias}
sun.shadow.map?.dispose();sun.shadow.map=null;camera.far=1400;camera.updateProjectionMatrix();scene.traverse(o=>{if(o.material)for(const m of[o.material].flat())m.needsUpdate=true})}

// Som: ver js/audio.js (sistema central). Aqui só imagem.
// W: estado oficial; p: posição do personagem local; biome: região atual
function update(W,p,biome,dt,under=0){T0+=dt;uni.time.value=T0%3600; // under: 0 seco, 1 camera submersa
const ang=(W.time-.25)*6.2832,elev=Math.sin(ang),day=smooth((elev+.08)/.35),dusk=clamp(1-Math.abs(elev)/.33)*(elev>-.18?1:0);
const{cloud:cl=0,rain:rn=0,fog:fg=0,wind=.25,wet=0,bolt=0}=W;
cave+=((world.caveAt(p.x,p.z)?1:0)-cave)*Math.min(1,dt*2);
if(lastBolt!==null&&bolt>lastBolt){uni.flash.value=.85;boltAge=0;
boltRestruck=false;if(cave<.5)strikeBolt(p)}
lastBolt=bolt;
// etapa 4 relampago refinado: envelope lightningAt (clarao, vale,
// repique) manda no flash e na opacidade do traco; no repique o
// traco redesenha em outro ponto (mesmo objeto/draw call de antes)
boltAge+=dt;
uni.flash.value=Math.max(0,uni.flash.value-dt*3.4,lightningAt(boltAge)*.85);
if(boltT>0){boltT-=dt;
if(!boltRestruck&&boltAge>.1){strikeBolt(p);boltRestruck=true;boltAge=.1;boltT=.32}
boltLine.material.opacity=Math.min(.95,lightningAt(boltAge)*1.05);
if(boltT<=0)boltLine.visible=false}
const flash=uni.flash.value*(1-cave);
// humor do bioma (+ overlay vulcanico por proximidade) interpolado
const volcK=volcanoK(p.x,p.z),bm=volcK>0?moodAt(biome,volcK):biomeMood(biome),
mk=Math.min(1,dt*.55);
mood.fog.lerp(C(bm.fog),mk);mood.ground.lerp(C(bm.ground),mk);
mood.tint.lerp(C(bm.tint),mk);
for(const f of['thick','canopy','tintK','mist','wet','windK'])
mood[f]+=(bm[f]-mood[f])*mk;
uni.wind.value=wind;uni.rain.value=rn;cloud.value=cl;
// etapa 4 chuva com pocas: uWet visual (curva + propensao do bioma)
// alimenta poca/reflexo/rugosidade do scenery sem sistema novo;
// na caverna a chuva nao molha o chao (so umidade residual)
uni.wet.value=wetVisual(wet,rn,mood.wet)*(1-cave*.65);
// rajada refinada: mata/pantano abafam, serra/praia/canion canalizam
uni.gust.value=gustAt(T0,wind,WEATHER[W.wx]?.gust??.4)*mood.windK*(1-cave*.85);
const dir=uni.sunDir.value.set(Math.cos(ang),elev,.42).normalize();
const env=skyEnv(W.time,cl,rn);
zenith.value.set(env.zen);mid.value.set(env.mid);
horizon.value.set(env.hor);groundC.value.set(env.ground);
paintEnv(W.time,cl,rn,dir,env);
// névoa por região
// tarefa 6: bruma da manha reforcada — pico mais alto e janela mais larga
// em volta do amanhecer (antes .55 em .27+-.09, invisivel na clareira);
// fog.near continua longe o bastante p/ o caminho perto ler limpo
// 2.0 identidade de bioma com transicao suave (palette BIOME_MOOD,
// interpolada acima): cor/densidade da nevoa, dossel e rebote mudam
// ao cruzar de regiao; etapa 4 soma a bruma de lago ao amanhecer
// (lakeMistAt x mood.mist — pantano/lago/rio pegam, canion nao),
// com teto contido p/ o caminho perto continuar legivel
const dawn=clamp(1-Math.abs(W.time-.285)/.115)*.72;
const lakeMist=lakeMistAt(W.time)*mood.mist*(1-cave);
const thick=clamp(Math.max(fg,mood.thick,dawn,lakeMist*.62));
uni.haze.value=Math.max(fg,cl*.5,dawn*.55,lakeMist*.6,cave,under);
const fog=scene.fog;fog.color.copy(horizon.value).lerp(C(env.sun),env.golden*.16);
fog.color.lerp(mood.fog,.34*day+.1);
// bruma da manha clara (nao escurece o chao: compensa o fechamento da nevoa)
fog.color.lerp(C(0xe8f2e4),dawn*.3);
fog.color.lerp(C(0xeaf4ee),lakeMist*.28); // vapor claro sobre a agua
fog.color.lerp(C(0x020304),cave);
fog.far=q.view/Math.max(.5,fogK)*(1-thick*.68)*(1-rn*.22)*(.68+.32*day)*(1-cave)+cave*55;fog.near=fog.far*(.22-thick*.18)+cave*4;
if(under>0){ // submerso legivel: nevoa azul-esverdeada curta, sem preto
fog.color.lerp(C(0x0d4a56),under*.92);
fog.far=fog.far*(1-under)+under*(q.view>300?78:q.view>200?62:46);
fog.near=fog.near*(1-under)+under*2}
uni.fogColor.value.copy(fog.color);uni.fogNear.value=fog.near;uni.fogFar.value=fog.far;
// reflexo (agua/poca no scenery) ganha a cor do bioma e um brilho
// molhado contido — so de dia e fora da caverna: noite nao muda
uni.sky.value.copy(horizon.value).lerp(mid.value,.45)
.lerp(mood.tint,mood.tintK*.8*day*(1-cave))
.multiplyScalar(1+uni.wet.value*.12*day);
const open=1-cave*.93,canopy=mood.canopy;
const moon=env.moon;sun.color.set(env.sun);
// cor propria da luz por bioma (mata esverdeada, canion quente, serra
// fria, vulcao avermelhado): so com sol e ceu aberto — lua/noite e
// crepusculo seguem os valores calibrados da 1.6.0
if(!moon)sun.color.lerp(mood.tint,mood.tintK*day*(1-cl*.55)*(1-cave));
const grade=gradeAt({time:W.time,cloud:cl,rain:rn,quality:beamName,cave});
const twi=twilightAt(W.time);
// sol rasante nao ilumina o chao pelo difuso: no crepusculo o ambiente
// (hemisferio + rebote quente) carrega a legibilidade; lua mais presente
sun.intensity=(moon?.7*smooth(-elev*3):2.9*day+twi*1.2)*(1-cl*.55)*open*canopy*(1+grade.warm*.14)*(1-under*.45);
// hemisferio = ceu/chao do gradiente (rebote quente no fim de tarde);
// piso alto no crepusculo/noite (tarefa 1: chao nao pode virar preto)
hemi.intensity=((1.25+.45*day+twi*1.05+dawn*.35+(moon?.45:0))*(1-rn*.12)*(1-cave*.7)+flash*4)*(1-under*.25)+under*.35;
amb.intensity=(.42+.38*day+twi*.25+(moon?.18:0))*(1-cave*.55)*(1-under*.3)+under*.15;amb.color.set(env.hemiSky)
hemi.color.set(env.hemiSky).lerp(mood.tint,mood.tintK*.55*day*(1-cave));
hemi.groundColor.set(env.ground).lerp(mood.ground,.45*day);
uni.light.value=(.26+.68*day*(1-cl*.4))*open;
uni.sunCol.value.copy(sun.color).multiplyScalar(moon?.3:Math.max(env.sunI,env.dusk*.55*(1-cl*.8)));
const sdir=moon?dir.clone().negate():dir;sdir.y=Math.max(sdir.y,.22);
// sombra acompanha o jogador, presa a grade de texels no espaco da luz
// (antes: grade de 2 m no mundo, a sombra pulava de 2 em 2 m ao andar)
const y=Number.isFinite(p.y)?p.y:world.H(p.x,p.z),texel=shadowTexel(shadowCfg);
if(texel){_sc.set(p.x,y,p.z);
_sr.crossVectors(Math.abs(sdir.y)>.95?_sz:_sy,sdir).normalize();
_su.crossVectors(sdir,_sr);
_sc.addScaledVector(_sr,Math.round(_sc.dot(_sr)/texel)*texel-_sc.dot(_sr));
_sc.addScaledVector(_su,Math.round(_sc.dot(_su)/texel)*texel-_sc.dot(_su));
sun.target.position.copy(_sc)}else sun.target.position.set(p.x,y,p.z);
sun.position.copy(sun.target.position).addScaledVector(sdir,95);
lamp.intensity=cave*14+(1-day)*(1-cave)*(moon?15:18);
lamp.color.set(cave>.5?0xffc890:moon?0x9db8e8:0xffc890);lamp.position.set(p.x,y+4,p.z);if(under>0)lamp.intensity=Math.max(lamp.intensity,7*under);
const cx=camera.position.x,cz=camera.position.z,cy=camera.position.y;
// chuva
const drops=Math.min(MAXD,Math.round(q.drops*rn))*(cave>.5?0:1),a=rg.attributes.position.array;
const gust=uni.gust.value,lx=(wind+gust)*3.2; // 2.0 chuva inclinada pela rajada
rain.visible=drops>0;rg.setDrawRange(0,drops*2);
rain.material.opacity=.34+rn*.3;
for(let i=0;i<drops;i++){const yy=(hash(i,2,1)*26-T0*(24+hash(i,4,1)*8))%26,py=cy-10+(yy+26)%26,px=cx+hash(i,1,1)*56-28+((T0*lx*2+i)%7),pz=cz+hash(i,3,1)*56-28;a.set([px,py,pz,px+lx*.11,py+.95,pz+lx*.04],i*6)}
rg.attributes.position.needsUpdate=true;
// partículas em volta do jogador (posição no mundo, repetida numa caixa)
const wrap=(v,c,s)=>c+((v-c)%s+s*1.5)%s-s/2;
const fill=(pts,n,fn)=>{const arr=pts.geometry.attributes.position.array,max=arr.length/3;n=Math.min(max,n);for(let i=0;i<n;i++)arr.set(fn(i),i*3);pts.geometry.setDrawRange(0,n);pts.geometry.attributes.position.needsUpdate=true;pts.visible=n>0};
const wooded=biome=='jungle'||biome=='forest'||biome=='swamp'||biome=='fernwood';
// 2.0 perto do vulcao a folha vira cinza caindo; na rajada voa mais longe
const ashK=clamp(1-Math.hypot(p.x-VOLCANO.x,p.z-VOLCANO.z)/190);
leaves.material.color.set(0xc9b84a).lerp(C(0x9a9a98),ashK);
fill(leaves,(wooded||ashK>.25)?Math.round(q.motes*(.35+gust+ashK*.5)):0,i=>{const x=wrap(hash(i,5,2)*40+T0*(wind+gust)*6+Math.sin(T0+i)*1.5,cx,40),z=wrap(hash(i,6,2)*40+T0*(wind+gust)*2,cz,40);return[x,world.H(x,z)+((hash(i,7,2)*12-T0*(.6+gust))%12+12)%12,z]});
// 2.0 respingos onde a chuva bate (so com chuva de verdade, fora da caverna)
fill(splash,rn>.12&&cave<.5?Math.round((q.motes>50?140:60)*rn):0,i=>{
const x=wrap(hash(i,3,71)*36+T0*2.7,cx,36),z=wrap(hash(i,4,71)*36,cz,36);
const ph=(T0*2.2+hash(i,5,71))%1;
return[x,Math.max(world.H(x,z),world.level(x,z))+.06+Math.sin(ph*3.14)*.22,z]});
fill(flies,!moon||rn>.1||!(wooded||biome=='river')?0:Math.round(q.motes*.6),i=>{const x=wrap(hash(i,8,2)*34+Math.sin(T0*.4+i)*3,cx,34),z=wrap(hash(i,9,2)*34+Math.cos(T0*.3+i*2)*3,cz,34);return[x,world.H(x,z)+.6+hash(i,1,4)*2+Math.sin(T0+i)*.4,z]});
mist.material.color.copy(fog.color).lerp(C(0xffffff),.18*day);
// camadas baixas de bruma acompanham o pico do amanhecer (tarefa 6);
// etapa 4: ao amanhecer elas pousam sobre a lamina do lago/rio
// (procura agua em poucos candidatos deterministicos do mesmo pool
// de 70 pontos — nenhum ponto/draw call novo, so posicao)
mist.material.opacity=Math.min(.2,.08+dawn*.09+mood.thick*.07+lakeMist*.07);
fill(mist,cave>.5?0:Math.round((biome=='swamp'||dawn>.25||lakeMist>.15?70:dawn>.1||fg>.3||mood.mist>.65?45:mood.thick>.18?34:biome=='river'?24:0)*(q.motes>50?1:.5)),i=>{
let x=wrap(hash(i,2,6)*150+T0*(.5+gust*1.6),cx,150),z=wrap(hash(i,3,6)*150+T0*gust*.5,cz,150);
if(lakeMist>.05)for(let k=0;k<4;k++){const ax=wrap(hash(i,12+k,6)*150+T0*(.5+gust*1.6),cx,150),
az=wrap(hash(i,22+k,6)*150+T0*gust*.5,cz,150);
if(world.level(ax,az)>-50){x=ax;z=az;break}}
const wl=world.level(x,z);
return[x,(wl>-50&&lakeMist>.05?wl+.7+hash(i,4,6)*1.2:Math.max(world.H(x,z),wl)+1.4+hash(i,4,6)*2),z]});
fill(spray,Math.hypot(p.x+140,p.z+120)<200?60:0,i=>{const t=(T0*(.5+hash(i,1,8))+hash(i,2,8))%1,an=hash(i,3,8)*6.28;return[-139+Math.cos(an)*t*6,17.5+Math.sin(t*3.14)*4*hash(i,4,8),-119+Math.sin(an)*t*6]});
// feixes volumetricos falsos (item 10): forca por horario/clima/bioma
const beamS=beamStrength({time:W.time,cloud:cl,rain:rn,biome,quality:beamName,cave});
if(beamS>.01&&Math.hypot(p.x-beamAt.x,p.z-beamAt.z)>7)refillBeams(p);
const beamCol=C(env.sun).lerp(C(0xfff6e0),.35);
for(const m of beams){const a=m.userData.anchor;
if(beamS<=.01||!a){m.visible=false;continue}
// pe do feixe: ao lado do tronco, do lado oposto ao sol (luz que pousa)
const sh=Math.hypot(dir.x,dir.z)||1,off=1.6+a.h*2.6;
const bx=a.x-dir.x/sh*off,bz=a.z-dir.z/sh*off,by=world.H(bx,bz);
const dc=Math.hypot(bx-cx,bz-cz);
// sol baixo: o plano inclinado passa por cima da camera e enche a tela;
// desvanece pela distancia da camera ao segmento inteiro do feixe
const canopy0=(a.kind=='ancient'?15:a.kind=='small'||a.kind=='palm'?8.5:12)*a.s;
const len0=Math.max(11,Math.min(22,canopy0/Math.max(.32,dir.y)));
const tt=Math.max(0,Math.min(len0,(cx-bx)*dir.x+(cy-by)*dir.y+(cz-bz)*dir.z));
const dseg=Math.hypot(cx-(bx+dir.x*tt),cy-(by+dir.y*tt),cz-(bz+dir.z*tt));
const fade=Math.min(1,Math.max(0,(dc-10)/9))*Math.min(1,Math.max(0,(58-dc)/16))
*Math.min(1,Math.max(0,(dseg-2.5)/3.5));
const flick=.84+.16*Math.sin(T0*(.4+wind*.5)+a.h*39);
const alpha=beamAlpha(beamS)*fade*flick*(.5+a.h*.45);
if(alpha<.004){m.visible=false;continue}
m.visible=true;m.material.uniforms.uA.value=alpha;
m.material.uniforms.uCol.value.copy(beamCol);
// eixo do plano = direcao do sol; normal o mais p/ a camera possivel
const Y=_sc.copy(dir).normalize();
const Z=_sr.set(cx-bx,cy-by,cz-bz).normalize();
Z.addScaledVector(Y,-Z.dot(Y));
if(Z.lengthSq()<.01)Z.set(0,0,1);Z.normalize();
const X=_su.crossVectors(Y,Z).normalize();
m.quaternion.setFromRotationMatrix(_bm.makeBasis(X,Y,Z));
const len=len0;
m.position.set(bx,by,bz);m.scale.set(1+a.h*1.3,len,1)}
return{day,cave,grade}}
return{update,setQuality,beams:()=>beams.filter(m=>m.visible).length}}
