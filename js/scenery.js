// Terreno em blocos com LOD, água, vegetação instanciada e cavernas.
import * as T from 'three';
import {waterY,waterQuads,groundY,HALF,CELL,N,SOLID_KINDS,PLANT_KINDS,PROP_KINDS,hash,smooth,clamp} from './world.js';
import {atlas,atlasNormal,heightNormal,solidGeometry,plantGeometry} from './flora.js';
import {TERRAIN,WATER,SOLID_VARIANTS,variantOf,solidTint,solidShape,GROUND,groundMix,NORMAL_SCALE,PRINT,printStrength,aoFor,AO_QUALITY,terrainAO,ENV_INTENSITY,REFLECT,streakFor,SSS,VOLCANO,volcanoK} from './palette.js';

export {QUALITY} from './graphics.js';
import {QUALITY} from './graphics.js';
const CH=40,CS=CH*CELL,NC=(N-1)/CH,PATCH=32;

export function createScenery(scene,world,uni){
const{H0,WL,TURB,TRAIL,H}=world,root=new T.Group();scene.add(root);
const tex=atlas();
// material único da vegetação: vento no vértice, textura com recorte
// vegetação baixa (atributo shrink<1) encolhe perto do jogador p/ não tapar o dino
const playerU={value:new T.Vector2(1e6,1e6)};
const sssU={value:SSS.med.leaf}; // cinema item 8
uni.gust??={value:.25}; // 2.0 rajada (atmosphere escreve; visual local)
const windAmpU={value:1}; // Baixo reduz o balanço, não apaga
// etapa4 frente B: detalhe visual por perfil (só desenho). Baixo contido:
// os termos novos de shader multiplicam por uDetail, sem draw call novo.
const detailU={value:1};
const trampleU={value:1}; // amassado/desvio da vegetação baixa ao passar
const wind=m=>{m.onBeforeCompile=s=>{s.uniforms.uTime=uni.time;s.uniforms.uWind=uni.wind;s.uniforms.uGust=uni.gust;s.uniforms.uWindAmp=windAmpU;s.uniforms.uRainW=uni.rain;s.uniforms.uPlayer=playerU;s.uniforms.uTrample=trampleU;
s.uniforms.uSun=uni.sunDir;s.uniforms.uSunCol=uni.sunCol;s.uniforms.uWet=uni.wet;s.uniforms.uLight=uni.light;s.uniforms.uSss=sssU;
s.vertexShader='attribute float sway;attribute float shrink;uniform float uTime,uWind,uGust,uWindAmp,uRainW,uTrample;uniform vec2 uPlayer;uniform vec3 uSun;varying vec3 vSunV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vSunV=normalMatrix*uSun;
#ifdef USE_INSTANCING
float kf=mix(shrink,1.,smoothstep(1.4,6.,distance(instanceMatrix[3].xz,uPlayer)));
transformed.y*=kf;transformed.xz*=mix(.85,1.,kf);
// etapa4: passagem amassa e desvia grama/planta baixa (shrink<1) p/ longe
// do jogador; topo (sway alto) deita mais que a base. Direcao do mundo
// convertida p/ o espaco local da instancia (rotacao transposta).
{vec2 away=instanceMatrix[3].xz-uPlayer;float pd=length(away);
float soft=1.-shrink;
if(soft>.01&&pd<3.6){vec2 dirW=away/max(pd,.001);
vec2 dirL=vec2(dot(dirW,normalize(instanceMatrix[0].xz)),
dot(dirW,normalize(instanceMatrix[2].xz)));
float fall=pow(1.-smoothstep(.5,3.4,pd),1.6)*soft*uTrample;
float hF=clamp(sway*2.4,0.,1.);
transformed.xz+=dirL*fall*hF*.85;
transformed.y*=1.-fall*hF*.38;}}
vec2 ipos=instanceMatrix[3].xz;
float ph=ipos.x*.13+ipos.y*.11;
// 2.0 frente de vento viajante: a rajada atravessa a mata em onda
// (fase pela posicao no mundo), copa inclina junto e a folha treme
float front=.5+.5*sin(uTime*1.15-(ipos.x*.055+ipos.y*.038));
float amp=(.05+uGust*.6*(.45+.55*front))*uWindAmp;
float g=sin(uTime*(1.1+uWind*1.6)+ph)+.4*sin(uTime*3.4+ph*2.7+position.y);
float tremor=sin(uTime*9.+ph*7.+position.y*2.)*uRainW*.35;
transformed.x+=(g+tremor)*sway*amp;
transformed.z+=sin(uTime*1.7+ph+position.x)*sway*amp*.55;
transformed.y-=abs(g)*sway*amp*.14; // copa abaixa na rajada
#endif`);
// folha iluminada igual dos dois lados; o que encosta na câmera se desfaz para não tapar a visão
s.fragmentShader=('uniform vec3 uSunCol;uniform float uWet,uLight,uSss;varying vec3 vSunV;\n')+s.fragmentShader
.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')
// tarefa 3: folha vista de costas saia preta ao meio-dia. O three inverte
// a normal da face traseira e o normalMap sobrescreve a nossa correcao;
// folha/capim/flor tem normal de geometria p/ cima, entao forcamos a
// normal de volta p/ cima (casca/pedra/osso mantem a normal propria)
.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float barkM3=step(vMapUv.x,.34)*step(.49,vMapUv.y);
float mx3=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
float mn3=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
float boneM3=step(.66,vMapUv.x)*step(.49,vMapUv.y)*(1.-smoothstep(.04,.12,mx3-mn3));
vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
normal=normalize(mix(normal,upV,(1.-barkM3)*(1.-boneM3)*.92));}`)
.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
#ifndef DEPTH_PACKING
if(length(vViewPosition)<4.5&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))))>smoothstep(1.8,4.5,length(vViewPosition)))discard;
#endif`)
.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float barkM=step(vMapUv.x,.34)*step(.49,vMapUv.y);
float boneM=step(.66,vMapUv.x)*step(.49,vMapUv.y);
float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
float mn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
float rockM=barkM*(1.-smoothstep(.04,.12,mx-mn));
float rough=mix(.85,.5,uWet);
rough=mix(rough,mix(.92,.55,uWet),barkM*(1.-rockM));
rough=mix(rough,mix(.9,.42,uWet),rockM);
rough=mix(rough,mix(.78,.55,uWet),boneM);
vec3 vDir=normalize(vViewPosition);
vec3 hDir=normalize(normalize(vSunV)+vDir);
float spec=pow(max(dot(normal,hDir),0.),mix(6.,120.,1.-rough))*(1.-rough)*(1.-rough);
totalEmissiveRadiance+=uSunCol*spec*uLight*1.25;
// cinema item 8: SSS falso da folha — acende por dentro no contraluz
// (camera olhando p/ o sol atraves da copa); casca/pedra/osso nao.
float leafM=(1.-barkM)*(1.-boneM);
float thinM=vMapUv.y<.49?1.:.78; // fronde/capim mais finos que a copa
float back=pow(max(dot(normalize(vViewPosition),normalize(-vSunV)),0.),3.);
float sss=back*leafM*thinM*uSss*uLight;
totalEmissiveRadiance+=uSunCol*(diffuseColor.rgb*2.6+vec3(.16,.10,.03))*sss;}`)};return m};
const vegNormal=atlasNormal();
const vegMat=wind(new T.MeshLambertMaterial({map:tex,normalMap:vegNormal,vertexColors:true,alphaTest:.45,side:T.DoubleSide}));
vegMat.normalScale.setScalar(.8);
// sombra recortada pelas folhas: luz atravessa a copa
const depthMat=wind(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.45,side:T.DoubleSide}));

// ---------- terreno ----------
// detalhe cinza das paredes da caverna (rockMat, abaixo)
const detail=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#ececec';g.fillRect(0,0,256,256);
for(let i=0;i<5200;i++){const v=195+hash(i,1,9)*60|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(hash(i,2,9)*256,hash(i,3,9)*256,1+hash(i,4,9)*3.5,1+hash(i,5,9)*2,hash(i,6,9)*3,0,7);g.fill()}
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t})();
// Cinema item 1: máscara procedural do chão em canvas (sem arquivo externo).
// R = grão fino, G = manchas (musgo/terra/pedra), B = borrões largos (lama).
// Ruído de valor com lattice que fecha nas bordas (tile sem emenda).
const groundTex=(()=>{const S=512,c=document.createElement('canvas');c.width=c.height=S;
const g=c.getContext('2d'),img=g.createImageData(S,S);
const lat=(x,y,p,s)=>hash(((x%p)+p)%p,((y%p)+p)%p,s);
const vn=(u,v,p,s)=>{const x=u*p,y=v*p,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,
sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a=lat(ix,iy,p,s),b=lat(ix+1,iy,p,s),
cc=lat(ix,iy+1,p,s),d=lat(ix+1,iy+1,p,s);
return a+(b-a)*sx+(cc-a)*sy+(a-b-cc+d)*sx*sy};
for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,i=(y*S+x)*4;
const patch=vn(u,v,6,21)*.55+vn(u,v,13,22)*.3+vn(u,v,29,23)*.15;
const blotch=vn(u,v,3,24)*.6+vn(u,v,7,25)*.4;
const grain=vn(u,v,56,26)*.55+vn(u,v,112,27)*.45;
img.data[i]=255*Math.min(1,grain*.82+hash(x,y,28)*.34);
img.data[i+1]=255*patch;img.data[i+2]=255*blotch;img.data[i+3]=255}
g.putImageData(img,0,0);
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t})();
// ruído de manchas determinístico no mundo (pesos por vértice)
const vnoise=(x,z)=>{const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,
sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz),a=hash(ix,iz,31),b=hash(ix+1,iz,31),
c=hash(ix,iz+1,31),d=hash(ix+1,iz+1,31);
return a+(b-a)*sx+(c-a)*sz+(a-b-c+d)*sx*sz};
const groundNormal=heightNormal(256,256,g=>{for(let i=0;i<900;i++){
const v=90+hash(i,3,41)*110|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();
g.ellipse(hash(i,1,41)*256,hash(i,2,41)*256,3+hash(i,4,41)*13,2+hash(i,5,41)*8,hash(i,6,41)*3,0,7);g.fill()}
for(let i=0;i<2400;i++){const v=70+hash(i,7,41)*130|0;g.fillStyle=`rgb(${v},${v},${v})`;
g.fillRect(hash(i,8,41)*256,hash(i,9,41)*256,2,2)}},1.7);
const ground=new T.MeshLambertMaterial({map:groundTex,normalMap:groundNormal,vertexColors:true});
ground.normalScale.setScalar(.5);
ground.onBeforeCompile=s=>{Object.assign(s.uniforms,{uWet:uni.wet,uSky:uni.sky,uTime:uni.time,uSun:uni.sunDir,uSunCol:uni.sunCol,uLight:uni.light,uDetail:detailU,
uMud:{value:new T.Color(GROUND.mud)},uMudDark:{value:new T.Color(GROUND.mudDark)},
uMoss:{value:new T.Color(GROUND.moss)},uStone:{value:new T.Color(GROUND.stone)}});
s.vertexShader='attribute vec4 aSurf;varying vec3 vW;varying vec3 vNw;varying float vUp;varying vec4 vSurf;\n'+
s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vNw=normal;vUp=normal.y;vSurf=aSurf;');
s.fragmentShader=('uniform float uWet,uTime,uLight,uDetail;uniform vec3 uSky,uMud,uMudDark,uMoss,uStone,uSun,uSunCol;'+
'varying vec3 vW;varying vec3 vNw;varying float vUp;varying vec4 vSurf;\n')+s.fragmentShader
.replace('#include <map_fragment>','// cinema: mascara amostrada em espaco do mundo (abaixo)')
.replace('#include <color_fragment>',`#include <color_fragment>
vec3 gn1=texture2D(map,vW.xz*.045).rgb;
vec3 gn2=texture2D(map,vW.xz*.17).rgb;
float gPatch=gn1.g*.62+gn2.g*.38;
vec3 gCol=diffuseColor.rgb;
gCol*=.84+.32*gn1.b;
gCol*=.84+.32*gn2.r;
// tarefa 2: terra seca menos laranja (era 1.48/1.06/.44, pintava o chao
// da cor do raptor); dessaturada, o jogador quente volta a se destacar
vec3 dirtCol=gCol*vec3(1.2,1.02,.66)+vec3(.03,.018,.004);
gCol=mix(gCol,dirtCol,vSurf.z*smoothstep(.26,.72,gPatch)*.95);
gCol=mix(gCol,uMoss*(.55+.55*gn2.r),vSurf.y*smoothstep(.24,.68,gPatch*.7+gn2.g*.3)*.92);
vec3 stoneCol=uStone*(.78+.4*gn2.r)*(.86+.28*smoothstep(.35,.65,fract(vW.y*.31+gn1.b*.8)));
gCol=mix(gCol,stoneCol,vSurf.w*smoothstep(.16,.6,gPatch)*.95);
float mudK=vSurf.x*smoothstep(.1,.55,gn1.b*.65+gPatch*.35);
gCol=mix(gCol,mix(uMud,uMudDark,gn2.g)*(.8+.35*gn2.r),clamp(mudK,0.,1.)*.94);
gCol*=1.-uWet*(.16+.3*clamp(vSurf.x+vSurf.z*.6,0.,1.));
float pud=sin(vW.x*.41+sin(vW.z*.23)*2.)*sin(vW.z*.37+sin(vW.x*.19)*2.);
pud=smoothstep(.55,.8,pud)*smoothstep(.975,.995,vUp)*uWet;
gCol=mix(gCol,uSky*(.62+.05*sin(vW.x*3.+uTime*6.)*sin(vW.z*3.)),pud*.88);
gCol*=1.-smoothstep(.7,.95,gn2.r)*.2;
gCol*=1.+smoothstep(.78,.97,gn2.g)*.12;
// etapa4: detalhe de superficie so no fragmento (0 triangulo/draw novo)
// estratos finos em penhasco/canion/montanha: bandas por altura real,
// quebradas pelo ruido p/ nao virar listra de zebra
float slopeK=1.-smoothstep(.55,.92,vUp);
float strata=.5+.5*sin(vW.y*2.3+gn1.b*5.+gn2.g*1.6);
gCol*=1.+slopeK*uDetail*(strata-.5)*.34;
gCol=mix(gCol,gCol*vec3(1.14,.94,.8),slopeK*smoothstep(.62,.85,strata)*uDetail*.55);
// cascalho/pedrinhas na encosta e no pe do penhasco (speckle do grao)
float scree=smoothstep(.86,.97,gn2.r)*slopeK*uDetail;
gCol=mix(gCol,uStone*(1.05+.35*gn2.g),scree*.6);
// areia: ondinhas do vento/mare no plano baixo + grao que cintila
float sandK=(1.-smoothstep(.6,3.2,vW.y))*smoothstep(.9,.99,vUp)*(1.-vSurf.y)*(1.-mudK);
float rippleS=.5+.5*sin((vW.x*.82+vW.z*.57)*2.6+gn1.b*4.5);
gCol*=1.+sandK*uDetail*(rippleS-.5)*.13;
gCol+=vec3(.10,.09,.06)*sandK*smoothstep(.93,.99,gn2.r)*uDetail;
// caminho natural: miolo gasto claro, pedrinhas e borda de terra solta
float pathK=vSurf.z*smoothstep(.88,.99,vUp);
gCol=mix(gCol,gCol*vec3(1.13,1.07,.94),pathK*smoothstep(.45,.8,gPatch)*uDetail*.6);
gCol=mix(gCol,uStone*1.12,pathK*smoothstep(.88,.98,gn2.g)*uDetail*.5);
// lama: placas mais escuras nas bordas dos borroes (secando/molhando)
gCol*=1.-mudK*smoothstep(.35,.5,gn1.b)*(1.-smoothstep(.55,.75,gn1.b))*uDetail*.22;
// vulcao: cinza em canais descendo o cone + basalto rachado; o calor
// das fendas perto da cratera pulsa no emissivo (volcHeat, sem distorcao)
float volcD=distance(vW.xz,vec2(-370.,300.));
float volcK=1.-smoothstep(55.,155.,volcD);
float ashChan=smoothstep(.55,.85,.5+.5*sin(atan(vW.z-300.,vW.x+370.)*14.+gn1.b*3.));
gCol=mix(gCol,vec3(.34,.32,.30)*(.8+.4*gn2.r),volcK*ashChan*uDetail*.5);
float crackR=1.-abs(2.*gn1.g-1.);
float crackK=volcK*smoothstep(.86,.97,crackR)*uDetail;
gCol*=1.-crackK*.45;
float volcHeat=crackK*(1.-smoothstep(28.,85.,volcD));
diffuseColor.rgb=gCol;
float gWetF=clamp(mudK*.95+pud+uWet*(.22+.58*clamp(vSurf.x+vSurf.z*.6,0.,1.)),0.,1.);
float gRough=mix(.95-vSurf.w*.05,.3,gWetF);`)
.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{vec3 vDirW=normalize(cameraPosition-vW);
vec3 hDir=normalize(normalize(uSun)+vDirW);
float ndh=max(dot(normalize(vNw),hDir),0.);
float spec=pow(ndh,mix(6.,150.,1.-gRough))*(1.-gRough)*(1.-gRough)*1.5;
totalEmissiveRadiance+=uSunCol*spec*uLight;
float fres=pow(1.-max(dot(normalize(vNw),vDirW),0.),3.);
totalEmissiveRadiance+=uSky*fres*gWetF*.15*uLight;
totalEmissiveRadiance+=uSunCol*pow(ndh,90.)*pud*.9*uLight;
// etapa4: calor pulsante nas fendas da cratera (brilha mais a noite)
float heatPulse=.65+.35*sin(uTime*1.5+vW.x*.4+vW.z*.33);
totalEmissiveRadiance+=vec3(1.,.30,.05)*volcHeat*heatPulse*(1.15-.6*uLight)*.85;
// neve do topo cintilando ao sol (grao fino, so acima da linha de neve)
float snowK=smoothstep(76.,92.,vW.y)*smoothstep(.9,.99,gn2.r);
totalEmissiveRadiance+=uSunCol*snowK*pow(ndh,24.)*uLight*uDetail*.5;}`)};
const PAL=TERRAIN;
// pesos [lama,musgo,terra,pedra] do último colorAt (cinema item 1)
const surfTmp=[0,0,0,0];
const colorAt=(()=>{const c=new T.Color(),d=new T.Color();return(i,j,x,z,h,ny)=>{const k=j*N+i,b=world.biome(x,z);c.set(PAL[b]);
const wl0=WL[k],nw=wl0>-50?clamp(1-(h-wl0)/1.8):0;
const sv=groundMix(b,{h,ny,nearWater:nw,trail:TRAIL[k],noise:vnoise(x/26,z/26)});
surfTmp[0]=sv[0];surfTmp[1]=sv[1];surfTmp[2]=sv[2];surfTmp[3]=sv[3];
const n=hash(i>>3,j>>3,4),n2=hash(i,j,5);
if(b=='jungle'||b=='forest'||b=='fernwood')c.lerp(d.set(0x6a5636),n*.28);if(b=='canyon')c.lerp(d.set(0xd98a52),n*.4);if(b=='plain'||b=='clearing')c.lerp(d.set(0xc4b45e),n*.3);
// 2.0 transicao praia-floresta: areia alta ganha manchas de grama
if(b=='beach'&&h>1.1)c.lerp(d.set(0x7ab84a),smooth((h-1.1)/1.6)*(.25+.55*vnoise(x/18,z/18)));
if(b=='reef'&&h>.8)c.lerp(d.set(0x8ab85a),smooth((h-.8)/1.2)*.4*vnoise(x/15,z/15));
// 2.0 vulcao: basalto escuro + cinza por cima da mesma geografia;
// musgo some, pedra domina os pesos do shader
const vk=volcanoK(x,z);
if(vk>0){c.lerp(d.set(VOLCANO.ash),vk*.45);c.lerp(d.set(VOLCANO.basalt),vk*vk*.75);
surfTmp[1]*=1-vk;surfTmp[3]=Math.max(surfTmp[3],vk*.9);surfTmp[2]*=1-vk*.7;
// etapa4: canais de cinza descendo o cone + aro escuro da cratera
const va=Math.atan2(z-VOLCANO.z,x-VOLCANO.x),vd=Math.hypot(x-VOLCANO.x,z-VOLCANO.z);
const chanK=Math.pow(Math.max(0,Math.sin(va*14+vnoise(x/22,z/22)*3)),3);
c.lerp(d.set(0x8a8378),vk*chanK*.4);
if(vd>13&&vd<30)c.lerp(d.set(0x2e2a26),smooth((30-vd)/17)*.45);
if(vd<17)c.lerp(d.set(0x4a3428),smooth((17-vd)/17)*.35)}
if(ny<.8&&b!='cave'){c.lerp(d.set(b=='beach'?0xd8ba84:b=='canyon'?0xa85a38:0x8d8474),smooth((.8-ny)/.2));
// 2.0 estratos do penhasco/canion: bandas alternadas por altura
const band=Math.floor((h+hash(i>>4,j>>4,6)*3)/3.2)%2;
c.offsetHSL(band?.015:-.01,band?.05:-.03,(band?.055:-.05)+(hash(Math.floor((h+hash(i>>4,j>>4,6)*5)/4),0,8)-.5)*.08)}
// musgo e vegetação rala nas encostas da serra
if(b=='mountain'&&ny>.55&&hash(i>>2,j>>2,11)>.55)c.lerp(d.set(0x5da244),.55);
// etapa4: linha de neve irregular (nao e um corte reto de altitude) e
// cascalho claro no pe das encostas de montanha/canion
const snowLine=74+vnoise(x/30,z/30)*11;
if(h>snowLine)c.lerp(d.set(0xd6dae4),smooth((h-snowLine)/26)*(.55+.45*ny));
if((b=='mountain'||b=='canyon'||b=='rocky')&&ny>.62&&ny<.9)
c.lerp(d.set(b=='canyon'?0xc98a5e:0xa39a8a),vnoise(x/9,z/9)*.38);
const wl=WL[k];if(wl>-50&&h<wl)c.lerp(d.set(TURB[k]?0x44502e:0x3e7a6a),clamp((wl-h)/1.2));
else if(wl>-50&&h<wl+1){ // margem umida legivel (overhaul): faixa de
// lama/areia molhada entre a agua e a terra seca, some em 1 m de altura
const t=1-(h-wl);c.lerp(d.set(b=='beach'?0xa89478:0x5c4a3a),t*.62);c.multiplyScalar(1-t*.24)}
// etapa4: margem de rio/lago com cascalho claro onde a encosta encontra
// a agua (pedrinhas lavadas), sem mexer em nivel nem em geografia
if(wl>-50&&h>=wl-.4&&h<wl+1.7&&ny<.94&&b!='beach')
c.lerp(d.set(0xb0a48e),smooth((1.7-(h-wl))/2.1)*vnoise(x/6,z/6)*.5);
if(TRAIL[k]){c.set(PAL.trail); // caminho de terra batida com desgaste
c.lerp(d.set(0x9a8468),n*.5);c.lerp(d.set(0xcbb894),vnoise(x/7,z/7)*.45)}
else if((i>0&&TRAIL[k-1])||(i<N-1&&TRAIL[k+1])||(j>0&&TRAIL[k-N])||(j<N-1&&TRAIL[k+N])){
// etapa4: borda do caminho — terra solta pisada ao lado da trilha,
// transicao natural em vez de corte seco celula a celula
c.lerp(d.set(0xa08a6a),.34+.3*vnoise(x/8,z/8));surfTmp[2]=Math.max(surfTmp[2],.55)}
return c.offsetHSL(0,0,(n2-.5)*.035)}})();
function chunkGeometry(ci,cj,step){const n=CH/step,P=[],Nn=[],C=[],Sf=[],U=[],I=[];
const h=(i,j)=>H0[clamp(j,0,N-1)*N+clamp(i,0,N-1)];
const push=(i,j,drop=0)=>{const x=i*CELL-HALF,z=j*CELL-HALF,y=h(i,j),nx=h(i-1,j)-h(i+1,j),nz=h(i,j-1)-h(i,j+1),l=Math.sqrt(nx*nx+16+nz*nz),c=colorAt(i,j,x,z,y,4/l);
const ao=terrainAO(y,(h(i-2,j)+h(i+2,j)+h(i,j-2)+h(i,j+2))/4);
P.push(x,y-drop,z);Nn.push(nx/l,4/l,nz/l);C.push(c.r*ao,c.g*ao,c.b*ao);Sf.push(...surfTmp);U.push(x*.13,z*.13);return P.length/3-1};
for(let b=0;b<=n;b++)for(let a=0;a<=n;a++)push(ci*CH+a*step,cj*CH+b*step);
for(let b=0;b<n;b++)for(let a=0;a<n;a++){const k=b*(n+1)+a;I.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}
// saias: escondem frestas entre níveis de detalhe
const edge=[];for(let a=0;a<n;a++)edge.push([a,0],[a+1,0]);for(let a=0;a<n;a++)edge.push([n,a],[n,a+1]);for(let a=n;a>0;a--)edge.push([a,n],[a-1,n]);for(let a=n;a>0;a--)edge.push([0,a],[0,a-1]);
for(let e=0;e<edge.length;e+=2){const[a,b]=edge[e],[c,d]=edge[e+1],t0=b*(n+1)+a,t1=d*(n+1)+c,l0=push(ci*CH+a*step,cj*CH+b*step,Math.max(step*3,28)),l1=push(ci*CH+c*step,cj*CH+d*step,Math.max(step*3,28));I.push // etapa2: saia cobre fresta de penhasco
(t0,t1,l0,t1,l1,l0)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
g.setAttribute('aSurf',new T.Float32BufferAttribute(Sf,4));
g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g}

// ---------- água ----------
const reflU={value:REFLECT.med.env};
const water=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:uni.time,uSky:uni.sky,uSun:uni.sunDir,uSunCol:uni.sunCol,uLight:uni.light,uFog:uni.fogColor,uNear:uni.fogNear,uFar:uni.fogFar,uRain:uni.rain,uEnv:{value:uni.env?.value||null},uRefl:reflU,uDetail:detailU},
vertexShader:`attribute float depth,turb,flow;varying float vD,vT,vF;varying vec3 vW;uniform float uTime;
void main(){vD=depth;vT=turb;vF=flow;vec3 p=position;p.y+=(sin(p.x*.21+uTime*1.3)+sin(p.z*.27+uTime*1.7)+.6*sin((p.x+p.z)*.13-uTime*.9))*.045*clamp(depth,0.,1.);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`uniform float uTime,uNear,uFar,uRain,uLight,uRefl,uDetail;uniform vec3 uSky,uSun,uSunCol,uFog;uniform sampler2D uEnv;varying float vD,vT,vF;varying vec3 vW;
vec2 wave(vec2 p,float t){return vec2(cos(p.x*.9+t*1.6+sin(p.y*.53))+.6*cos((p.x+p.y)*1.9-t*2.3),cos(p.y*1.1+t*1.4+sin(p.x*.61))+.6*cos((p.y-p.x)*2.3+t*2.7));}
float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){if(vD<0.02)discard;
vec2 g=wave(vW.xz,uTime)*.055*(1.+uRain);g+=wave(vW.xz*3.7,uTime*(1.6+uRain*2.))*(.025+.06*uRain);
vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-vW);
float fres=.03+.97*pow(1.-max(dot(n,v),0.),4.);
float d=clamp(vD/4.5,0.,1.),shallow=1.-smoothstep(.15,1.6,vD);
// cores em linear (o fragmento converte p/ sRGB): os valores antigos
// saiam lavados, quase brancos no raso e no pantano
vec3 body=mix(vec3(0.020,0.380,0.340),vec3(0.010,0.200,0.320),smoothstep(0.,.45,d));
body=mix(body,vec3(0.005,0.070,0.200),smoothstep(.4,1.,d));
body=mix(body,vec3(0.030,0.070,0.015),vT);body*=.14+uLight;
float caust=pow(.5+.5*sin(vW.x*2.6+uTime*1.7+sin(vW.z*2.1-uTime*1.3))*sin(vW.z*2.9-uTime*1.5+sin(vW.x*1.8+uTime)),3.);
body+=vec3(.35,.5,.45)*caust*shallow*(1.-vT)*uLight;
// cinema item 7: reflexo real do ceu procedural (envMap do item 5)
// amostrado na direcao refletida e distorcido pela ondulacao; fresnel
// forte no rasante. Silhuetas da margem sao borroes instanciados
// (abaixo), nao reflexo geometrico — sem render da cena 2x.
vec3 rDir=reflect(-v,n);rDir.y=abs(rDir.y)+.02;
vec2 eUv=vec2(atan(rDir.z,rDir.x)/6.2832+.5,.5+asin(clamp(normalize(rDir).y,-1.,1.))/3.1416);
vec3 envCol=texture2D(uEnv,eUv).rgb;
float reflK=clamp(fres*uRefl*(.3+.7*smoothstep(.05,.85,vD))*(1.-vT*.88),0.,.58);
vec3 col=mix(body,mix(uSky,envCol,.82)*(.35+.65*uLight),reflK);
float sunDot=max(dot(rDir,uSun),0.);
col+=uSunCol*(pow(sunDot,240.)*1.4+pow(sunDot,36.)*.16)*(1.-vT*.7)*(0.35+uRefl*.65);
vec2 cell=floor(vW.xz*2.6);float tw=h21(cell);
// brilho redondo dentro da celula (antes a celula inteira acendia e lia
// como placa retangular clara boiando na agua)
float spark=pow(max(sin(uTime*(2.+tw*3.)+tw*40.),0.),18.)*step(.72,tw)*smoothstep(.5,.06,length(fract(vW.xz*2.6)-.5));
col+=uSunCol*spark*.2*(1.-vT)*uLight;
float ring=uRain*smoothstep(.92,1.,sin(length(fract(vW.xz*.55)-.5)*22.-uTime*7.))*.35;
float lace=.5+.5*sin(vW.x*3.1+vW.z*2.7+uTime*2.2+sin(vW.x*1.3-uTime)*2.);
float foam=(smoothstep(.85,0.,vD)*.45+smoothstep(.34,0.,vD)*(.35+.65*lace))*(1.-vT*.75);
// 2.0 arrebentacao da praia: faixa de espuma que avanca e recua no
// raso do mar (nivel ~0), duas ondas defasadas
float seaK=1.-smoothstep(.4,1.6,vW.y);
float surf=(smoothstep(.75,.25,abs(vD-(.42+.3*sin(uTime*.85+sin(vW.x*.05+vW.z*.04)*3.))))*.8
+smoothstep(.5,.15,abs(vD-(.16+.12*sin(uTime*.85+2.1))))*.9)*seaK*(.45+.55*lace);
foam=max(foam,surf*.85);
// etapa4 praia: segunda renda de espuma recuando + listras de areia no
// raso (fundo ondulado visto atraves da lamina fina)
float surf2=(1.-smoothstep(.1,.34,abs(vD-(.85+.35*sin(uTime*.85+1.2+sin(vW.x*.04)*2.)))))*seaK*lace*uDetail;
foam=max(foam,surf2*.4);
float sandStripe=.5+.5*sin((vW.x*.7+vW.z*.9)*2.2+sin(vW.x*.31)*2.);
col*=1.+seaK*shallow*uDetail*(sandStripe-.5)*.16;
// etapa4 margem de rio/lago: renda de espuma que lambe a margem e
// recua (banda rasa animada), mais forte onde ha correnteza
float bankK=(1.-seaK)*(1.-vT*.6);
float bankBand=1.-smoothstep(.05,.4,abs(vD-(.14+.09*sin(uTime*1.15+sin(vW.x*.4+vW.z*.35)*2.6))));
float bankFoam=bankBand*bankK*(.3+.7*lace)*(.45+.55*smoothstep(.01,.12,vF))*uDetail;
foam=max(foam,bankFoam*.75);
// cachoeira: veu branco com fios verticais descendo rapido + espuma
// fervendo onde a queda encontra o poco raso
float fallK=smoothstep(.1,.55,vF);
float fallThread=.5+.5*sin((vW.x-vW.z)*7.5+vW.y*1.8-uTime*17.+sin(vW.x*2.4)*2.);
float fall=fallK*(.42+.58*fallThread);
float plunge=fallK*(1.-smoothstep(.15,1.1,vD))*(.5+.5*sin(uTime*6.+vW.x*3.1+vW.z*2.7))*uDetail;
// 2.0 correnteza: riscos alongados descendo o rio (fluxo vF manda)
float streak=smoothstep(.03,.26,vF)*pow(.5+.5*sin((vW.x+vW.z)*3.4-uTime*(5.+vF*22.)+sin((vW.x-vW.z)*1.7)*2.4),4.)*.65;
float eddy=smoothstep(.04,.2,vF)*pow(.5+.5*sin(vW.x*5.2-uTime*9.+sin(vW.z*4.1+uTime*6.)),6.)*.4;
// etapa4 correnteza: flocos de espuma viajando + remoinho junto a margem
float fleck=smoothstep(.02,.16,vF)*pow(.5+.5*sin((vW.x+vW.z)*6.8-uTime*(8.+vF*30.)+sin((vW.x-vW.z)*3.3)*3.),8.)*uDetail*.8;
float bankEddy=smoothstep(.02,.14,vF)*(1.-smoothstep(.2,1.2,vD))*pow(.5+.5*sin(vW.x*4.4+uTime*5.+sin(vW.z*3.6-uTime*4.)),5.)*uDetail*.55;
col=mix(col,vec3(1.000,1.000,1.000)*(.22+uLight),clamp(foam*.55+fall+plunge*.7+streak+eddy+fleck+bankEddy+ring,0.,.94));
float a=clamp(mix(0.5,0.94,d)+vT*.4+reflK*.3+fall+foam*.35,0.,.97);
a*=smoothstep(0.,.16,vD);
float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));
gl_FragColor=vec4(mix(col,uFog,f),mix(a,1.,f*.6));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
function waterGeometry(P,D,Tb,F,I){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('depth',new T.Float32BufferAttribute(D,1));g.setAttribute('turb',new T.Float32BufferAttribute(Tb,1));g.setAttribute('flow',new T.Float32BufferAttribute(F,1));g.setIndex(I);g.computeBoundingSphere();return g}
// margem subdividida a 2 m (waterQuads): sem placa de agua sobre a terra
// e sem borda em degrau quadrado de 4 m; miolo fundo segue em quad de 4 m
function waterChunk(ci,cj){const P=[],D=[],Tb=[],F=[],I=[];
for(const[i,j,s]of waterQuads(H0,WL,ci*CH,cj*CH,CH)){
const ks=[j*N+i,j*N+i+s,(j+s)*N+i,(j+s)*N+i+s];
let top=-99,low=1e9,turb=0;for(const k of ks){if(WL[k]>-50){top=Math.max(top,WL[k]);low=Math.min(low,WL[k]);turb=Math.max(turb,TURB[k])}}
const base=P.length/3,flow=(top-low)/(s*CELL);
ks.forEach((k,n)=>{const y=waterY(WL,N,i+(n&1)*s,j+(n>>1)*s,s);P.push((i+(n&1)*s)*CELL-HALF,y,(j+(n>>1)*s)*CELL-HALF);D.push(y-H0[k]);Tb.push(turb);F.push(flow)});
I.push(base,base+2,base+1,base+1,base+2,base+3)}
return P.length?waterGeometry(P,D,Tb,F,I):null}
// oceano além da grade
{const P=[],I=[],o=2600,e=HALF;for(const[x0,z0,x1,z1]of[[-o,-o,o,-e],[-o,e,o,o],[-o,-e,-e,e],[e,-e,o,e]]){const b=P.length/3;P.push(x0,0,z0,x1,0,z0,x0,0,z1,x1,0,z1);I.push(b,b+2,b+1,b+1,b+2,b+3)}
const n=P.length/3,m=new T.Mesh(waterGeometry(P,Array(n).fill(13),Array(n).fill(0),Array(n).fill(0),I),water);m.frustumCulled=false;root.add(m)}

const chunks=[];
for(let cj=0;cj<NC;cj++)for(let ci=0;ci<NC;ci++)chunks.push({ci,cj,x:(ci+.5)*CS-HALF,z:(cj+.5)*CS-HALF,lod:-1,geo:[],mesh:null,solids:[],props:[],water:undefined});
const chunkOf=(x,z)=>chunks[clamp(Math.floor((z+HALF)/CS),0,NC-1)*NC+clamp(Math.floor((x+HALF)/CS),0,NC-1)];
for(const o of world.solids){o.y=groundY(H,o);if(!o.cave)chunkOf(o.x,o.z).solids.push(o)}
for(const o of world.props){o.y=H(o.x,o.z);if(!o.hidden)chunkOf(o.x,o.z).props.push(o)}
const caveRocks=world.solids.filter(o=>o.cave);
const STEPS=[1,2,5];

// ---------- instâncias ----------
const D=new T.Object3D(),col=new T.Color();
const pool=(geo,cap,shadow)=>{const m=new T.InstancedMesh(geo,vegMat,cap);m.frustumCulled=false;m.count=0;m.customDepthMaterial=depthMat;m.castShadow=shadow;m.receiveShadow=shadow;
m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);root.add(m);return m};
const near={},farM={},plantM={};
const poolSet=(k,capN,capF)=>{near[k]=[];farM[k]=[];const nv=SOLID_VARIANTS[k]||1;
for(let v=0;v<nv;v++){near[k].push(pool(solidGeometry(k,false,v),Math.ceil(capN/nv)+40,true));
farM[k].push(pool(solidGeometry(k,true,v),Math.ceil(capF/nv)+60,false))}};
for(const k of SOLID_KINDS)poolSet(k,k=='tall'||k=='tall2'||k=='small'?420:260,k=='tall'||k=='tall2'||k=='small'?1500:700);
for(const k of PROP_KINDS)poolSet(k,40,40);
for(const k of PLANT_KINDS)plantM[k]=pool(plantGeometry(k),k=='fern'||k=='grass'?2600:1300,false);
const food=pool(plantGeometry('food'),world.bushes.length,true);
const put=(m,x,y,z,rot,sx,sy,tint,opt)=>{const i=m.count;if(i>=m.instanceMatrix.count)return;D.position.set(x,y,z);
D.rotation.set(opt?.tilt||0,rot,(opt?.tilt||0)*.6);D.scale.set(sx,sy,opt?.sz??sx);D.updateMatrix();m.setMatrixAt(i,D.matrix);
if(opt?.rgb)col.setRGB(opt.rgb[0],opt.rgb[1],opt.rgb[2]);
else col.setRGB(.78+((tint*7)%1)*.42,.88+tint*.28,.72+((tint*13)%1)*.3);
m.setColorAt(i,col);m.count=i+1};
// sólido/prop com variante, cor por bioma e silhueta (largura/altura/inclinação)
const putSolid=(set,o,y,boost=1)=>{const sh=solidShape(o.kind,o.tint),v=variantOf(o.kind,o.tint);
let rgb=solidTint(o.kind,o.b,o.tint);
const vk=volcanoK(o.x,o.z); // 2.0: perto do vulcão tudo escurece/cinza
if(vk>0){const k=vk*.62;rgb=[rgb[0]*(1-k)+.34*k,rgb[1]*(1-k)+.33*k,rgb[2]*(1-k)+.32*k]}
// etapa4: mesma pedra instanciada, leitura do lugar pela cor — musgo na
// margem, neve no alto, pedra quente do canion (so refill, 0 desenho)
if(o.kind=='rock'||o.kind=='rock2'||o.kind=='spire'){
const wl=world.level(o.x,o.z);
if(wl>-50&&y<wl+1.4){const k=.42*(1-Math.max(0,y-wl)/1.4);
rgb=[rgb[0]*(1-k)+.42*k,rgb[1]*(1-k)+.72*k,rgb[2]*(1-k)+.4*k]}
if(y>72){const k=Math.min(.55,(y-72)/45);
rgb=[rgb[0]*(1-k)+1.55*k,rgb[1]*(1-k)+1.6*k,rgb[2]*(1-k)+1.75*k]}
if(o.b=='canyon')rgb=[rgb[0]*1.18,rgb[1]*.94,rgb[2]*.8]}
put(set[o.kind][v],o.x,y,o.z,o.rot,o.s*sh.w,o.s*sh.h*boost,o.tint,
{sz:o.s*sh.w*(0.9+((o.tint*17)%1)*.25),tilt:sh.lean,rgb})};
const flush=m=>{m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true};

// pontos de referência procedurais (1 draw call): arco, cristais, círculo
// da Árvore Anciã e silhuetas de pico/penhasco/praia/pântano legíveis de longe
{const geo=solidGeometry('spire',false,0),lm=new T.InstancedMesh(geo,vegMat,160);
lm.frustumCulled=false;lm.castShadow=true;lm.receiveShadow=true;lm.instanceColor=new T.InstancedBufferAttribute(new Float32Array(480).fill(1),3);
let li=0;const putL=(x,z,rot,rx,rz,sx,sy,tint)=>{if(li>=160)return;D.position.set(x,H(x,z)-.4,z);
D.rotation.set(rx,rot,rz);D.scale.set(sx,sy,sx);D.updateMatrix();lm.setMatrixAt(li,D.matrix);lm.setColorAt(li,col.setRGB(tint[0],tint[1],tint[2]));li++};
// Arco de Pedra sobre a trilha ao sul da Clareira do Ninho (pilares colidem: world.props)
putL(7,-34,.4,0,.14,.95,1.18,[1.85,1.6,1.3]);putL(14,-36,.9,0,-.14,.95,1.18,[1.7,1.5,1.2]);
putL(10.5,-35,.65,0,1.32,.85,.42,[2,1.75,1.4]);
putL(4.6,-32.4,.2,0,.3,.55,.6,[1.5,1.35,1.1]);putL(16.4,-37.6,1.1,0,-.3,.55,.6,[1.5,1.35,1.1]);
// cristais turquesa/violeta: Queda da Bruma, bocas das cavernas, Lago Espelho
// (no lago, altos o bastante para sair da água) e Coração do Pântano
for(const[cx,cz,boost]of[[-128,-112,1.25],[238,-140,1.15],[-138,-188,1.15],[66,42,1.9],[240,240,1.3],[700,-255,1.2],[-612,-402,1.3],[-578,412,1.1],[690,600,1.2],[90,-785,1.1]])
for(let i=0;i<7;i++){const a=i*2.4;putL(cx+Math.cos(a)*(1.6+i*.8),cz+Math.sin(a)*(1.6+i*.8),a,(i%3-1)*.22,(i%2?.3:-.3),
(.3+(i%3)*.15)*boost,(.55+(i%3)*.34)*boost,i%2?[.55,2.3,2.1]:[1.7,1.15,2.5])}
// círculo de pedras em pé junto à Árvore Anciã
for(let i=0;i<8;i++){const a=i/8*6.283;putL(-200+Math.cos(a)*13.5,60+Math.sin(a)*13.5,a,0,(i%2?.07:-.07),.68,1.3,i%2?[1.65,1.55,1.35]:[1.45,1.5,1.55])}
// Pico da Serra: pináculos claros no topo, vistos de meia ilha
putL(-250,-220,.4,0,.06,1.25,2.3,[1.9,2,2.25]);putL(-258,-214,1.2,0,-.1,.9,1.7,[1.75,1.9,2.1]);putL(-242,-228,2,0,.12,.8,1.45,[1.8,1.85,2.05]);
// Penhascos do Norte: fileira de pináculos pálidos na borda
for(let i=0;i<4;i++)putL(178+i*17,-398-(i%2)*10,i*1.3,0,(i%2?.09:-.09),1,1.9-(i%3)*.35,[1.85,1.8,1.7]);
// Praia Longa: pedras quentes marcando a enseada
putL(-66,446,.5,0,.1,.8,1.25,[1.9,1.65,1.3]);putL(-54,452,1.4,0,-.12,.62,.95,[1.8,1.6,1.35]);putL(-60,440,2.2,0,.05,.5,.7,[1.7,1.55,1.3]);
// margem do Lago Espelho: dois guardiões de pedra junto aos cristais
putL(38,38,.7,0,.08,.7,1.35,[1.55,1.6,1.65]);putL(44,30,1.9,0,-.08,.55,1.05,[1.5,1.55,1.6]);
lm.count=li;lm.instanceMatrix.needsUpdate=true;lm.instanceColor.needsUpdate=true;root.add(lm)}

const patches=new Map();
function patch(i,j,step){const k=i+','+j;let p=patches.get(k);if(!p||p.step!==step){p={step,list:world.plants(i,j,PATCH,step),x:(i+.5)*PATCH,z:(j+.5)*PATCH};patches.set(k,p)}return p}

// ---------- cavernas ----------
const rockMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:detail,normalMap:groundNormal});
rockMat.normalScale.setScalar(.85);
// etapa4 caverna/penhasco: estratos por altura, umidade escura perto do
// piso e brilho mineral esparso — so fragmento, mesma malha de sempre
rockMat.onBeforeCompile=s=>{s.uniforms.uDetail=detailU;s.uniforms.uTime=uni.time;
s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
s.fragmentShader=('uniform float uDetail,uTime;varying vec3 vW;\n')+s.fragmentShader
.replace('#include <color_fragment>',`#include <color_fragment>
{float band=.5+.5*sin(vW.y*2.6+sin(vW.x*.7+vW.z*.6)*1.8);
diffuseColor.rgb*=1.+(band-.5)*.3*uDetail;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.96,.84),
smoothstep(.68,.9,band)*uDetail*.5);
float damp=1.-smoothstep(0.,6.,fract(vW.y*.14)*7.);
diffuseColor.rgb*=1.-damp*.12*uDetail;}`)
.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{vec3 cell=floor(vW*2.6);
float glint=step(.985,fract(sin(dot(cell,vec3(12.9,78.2,37.7)))*43758.5));
totalEmissiveRadiance+=vec3(.75,.85,.9)*glint*uDetail*.35
*(.6+.4*sin(uTime*2.2+cell.x+cell.z));}`)};
// envMap procedural do ceu (cinema item 5): ambiente de luz barato no
// chao/vegetacao/pedra; intensidade por qualidade em setQuality
const envMats=[[vegMat,.8],[ground,1],[rockMat,.9]];
if(uni.env?.value)for(const[m,k]of envMats){m.envMap=uni.env.value;m.envMapIntensity=ENV_INTENSITY.med*k}
for(const c of world.caves){const P=[],C=[],U=[],I=[],A=14,S=Math.ceil(c.len/3),base=new T.Color(0x6a6257),lx=-c.dz,lz=c.dx;
const ring=(s,scale,lift)=>{const start=P.length/3;for(let a=0;a<=A;a++){const t=a/A*Math.PI,bump=1+(hash(Math.round(s*3),a,17)-.5)*.34,side=Math.cos(t)*(c.w+2.6)*bump*scale,up=Math.sin(t)*9.5*bump*scale-.6+lift;
P.push(c.x+c.dx*s+lx*side,c.floor+up,c.z+c.dz*s+lz*side);col.copy(base).offsetHSL(0,0,(hash(a,Math.round(s),3)-.5)*.1);
const cf=(1-.5*Math.min(1,s/c.len))*(.7+.3*Math.sin(t));C.push(col.r*cf,col.g*cf,col.b*cf);U.push(a/A*5,s/6)}return start};
const rings=[];for(let i=0;i<=S;i++)rings.push(ring(i/S*c.len,1,0));
rings.push(ring(c.len+1.5,.55,0),ring(c.len+2,0,0));
for(let i=1;i<rings.length;i++)for(let a=0;a<A;a++){const p=rings[i-1]+a,q=rings[i]+a;I.push(p,q,p+1,p+1,q,q+1)}
// 2.0 estalactites/estalagmites na mesma malha (0 draw call novo) e
// musgo esverdeando a boca; fundo segue escuro p/ leitura da lanterna
for(let i=0;i<26;i++){const s=3+hash(i,1,61)*(c.len-5),side=(hash(i,2,61)-.5)*(c.w*1.1),
hang=i%3!==0,len=1.2+hash(i,3,61)*2.6,r=.32+hash(i,4,61)*.4,
cx=c.x+c.dx*s+lx*side,cz=c.z+c.dz*s+lz*side,
top=c.floor+8.6-Math.abs(side)*.55,base=P.length/3;
const tipY=hang?top-len:c.floor+len*.8,ringY=hang?top:c.floor-.2;
for(let a=0;a<5;a++){const t=a/5*6.283;
P.push(cx+Math.cos(t)*r,ringY,cz+Math.sin(t)*r);
col.copy(base).offsetHSL(0,0,(hash(i,a,62)-.5)*.09);
const cf=.32+.4*Math.min(1,s/c.len);C.push(col.r*cf,col.g*cf,col.b*cf);U.push(a,3)}
P.push(cx,tipY,cz);col.copy(base).offsetHSL(0,0,.06);
C.push(col.r*.5,col.g*.5,col.b*.5);U.push(2.5,4);
for(let a=0;a<5;a++)I.push(base+a,base+5,base+(a+1)%5)}
for(let i=0;i<P.length/3;i++){const s=(P[i*3]-c.x)*c.dx+(P[i*3+2]-c.z)*c.dz;
if(s<9&&P[i*3+1]<c.floor+5){const k=(1-s/9)*.5; // boca com musgo
C[i*3]=C[i*3]*(1-k)+.16*k;C[i*3+1]=C[i*3+1]*(1-k)+.34*k;C[i*3+2]*=1-k}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
const m=new T.Mesh(g,rockMat);m.castShadow=true;m.receiveShadow=true;root.add(m)}

// ---------- vulcão (2.0): fendas de lava, fumaça e brasas ----------
// Visual sobre a mesma geografia: fitas emissivas conformadas ao relevo
// descendo o cone a partir da cratera (-370,300), pulso lento no shader;
// fumaça/brasas em Points animados no vertex (0 custo de CPU por quadro).
const lavaMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
polygonOffset:true,polygonOffsetFactor:-2,
uniforms:{uTime:uni.time,uLight:uni.light,uFog:uni.fogColor,uNear:uni.fogNear,uFar:uni.fogFar},
vertexShader:`attribute float aHeat;varying float vHeat;varying vec3 vW;
void main(){vHeat=aHeat;vW=position;
gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform float uTime,uLight,uNear,uFar;uniform vec3 uFog;
varying float vHeat;varying vec3 vW;
void main(){float pulse=.72+.28*sin(uTime*1.4+vW.x*.35+vW.z*.3);
// etapa4: onda de calor descendo a fenda (distancia da cratera) e
// placas de crosta escura boiando sobre o fluxo
float flowD=distance(vW.xz,vec2(-370.,300.));
float flow=.5+.5*sin(flowD*.5-uTime*2.3+sin(vW.x*.8+vW.z*.7)*1.5);
pulse*=.78+.45*flow;
float crust=smoothstep(.25,.75,.5+.5*sin(vW.x*2.1+sin(vW.z*1.8)*3.));
float plate=smoothstep(.6,.85,.5+.5*sin(vW.x*1.3+uTime*.12)*sin(vW.z*1.5-uTime*.09));
vec3 col=mix(vec3(.16,.05,.02),vec3(1.,.32,.06),vHeat*pulse);
col=mix(col,vec3(1.,.72,.2),pow(vHeat,3.)*pulse*(1.-crust*.6));
col=mix(col,vec3(.10,.05,.04),plate*(1.-vHeat*.55)*.65);
col*=1.15-.45*uLight; // brilha mais no escuro, sem virar farol de dia
float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));
gl_FragColor=vec4(mix(col,uFog,f),.96*(1.-f*.5));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
{const P=[],Ht=[],I=[];
const crack=(a,r0,r1,w0,seed)=>{let prev=null;
for(let i=0;i<=7;i++){const t=i/7,r=r0+(r1-r0)*t,
ang=a+Math.sin(t*5+seed)*.14,x=VOLCANO.x+Math.cos(ang)*r,z=VOLCANO.z+Math.sin(ang)*r,
w=w0*(1-t*.75)*(.7+hash(seed,i,3)*.6),px=-Math.sin(ang),pz=Math.cos(ang),
heat=Math.max(.12,(1-t)*(.75+hash(seed,i,4)*.45));
const base=P.length/3;
for(const s of[-1,1]){const vx=x+px*w*s,vz=z+pz*w*s;
P.push(vx,H(vx,vz)+.22,vz);Ht.push(heat*(s<0?.82:1))}
if(prev!==null)I.push(prev,base,prev+1,prev+1,base,base+1);prev=base}};
for(let i=0;i<15;i++){const a=i/15*6.283+hash(i,1,9)*.3;
crack(a,17+hash(i,2,9)*8,58+hash(i,3,9)*58,.85+hash(i,4,9)*.8,i+31)}
for(let i=0;i<8;i++)crack(i/8*6.283+.4,15,26+hash(i,5,9)*10,1.15,i+71); // anel da cratera
const g=new T.BufferGeometry();
g.setAttribute('position',new T.Float32BufferAttribute(P,3));
g.setAttribute('aHeat',new T.Float32BufferAttribute(Ht,1));g.setIndex(I);
g.computeBoundingSphere();
const m=new T.Mesh(g,lavaMat);m.renderOrder=1;root.add(m)}
const puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;
const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);
r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(.55,'rgba(255,255,255,.32)');
r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
return new T.CanvasTexture(c)})();
function volcanoPoints(n,{rise,spread,size,col,alpha,additive,drift}){
const seed=new Float32Array(n*4);
for(let i=0;i<n;i++){seed[i*4]=hash(i,1,51);seed[i*4+1]=hash(i,2,51);
seed[i*4+2]=hash(i,3,51);seed[i*4+3]=hash(i,4,51)}
const g=new T.BufferGeometry();
g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
g.setAttribute('aSeed',new T.BufferAttribute(seed,4));
const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
blending:additive?T.AdditiveBlending:T.NormalBlending,
uniforms:{uTime:uni.time,uWind:uni.wind,uGust:uni.gust,uLight:uni.light,
uFog:uni.fogColor,uNear:uni.fogNear,uFar:uni.fogFar,map:{value:puffTex},
uBase:{value:new T.Vector3(VOLCANO.x,50,VOLCANO.z)},
uCol:{value:new T.Color(col)},uAlpha:{value:alpha}},
vertexShader:`attribute vec4 aSeed;uniform float uTime,uWind,uGust;
uniform vec3 uBase;varying float vT;varying float vDist;varying float vShade;
void main(){float speed=${additive?'.055':'.028'}*(0.7+aSeed.w*.7);
float t=fract(uTime*speed+aSeed.x);vT=t;vShade=aSeed.z;
float ang=aSeed.y*6.283,rr=${spread}*(0.25+t*1.5)*(0.4+aSeed.z);
vec3 p=uBase+vec3(cos(ang)*rr+(uWind*.6+uGust*.9)*t*t*${drift},
t*${rise},sin(ang)*rr+t*t*${drift}*.35);
vec4 mv=viewMatrix*vec4(p,1.);vDist=-mv.z;
gl_PointSize=${size}*(0.5+t*1.9)${additive?'*(0.75+0.45*sin(uTime*7.+aSeed.x*40.))':''}*(160./max(1.,-mv.z));
gl_Position=projectionMatrix*mv;}`,
fragmentShader:`uniform sampler2D map;uniform vec3 uCol,uFog;
uniform float uAlpha,uLight,uNear,uFar;varying float vT;varying float vDist;varying float vShade;
void main(){float a=texture2D(map,gl_PointCoord).a*uAlpha
*smoothstep(0.,.14,vT)*(1.-smoothstep(.55,1.,vT));
${additive?'a*=.55+.45*sin(vT*40.+vDist);':'a*=.75+.45*vShade;'}
if(a<.004)discard;
float f=smoothstep(uNear,uFar,vDist);
// etapa4 fumaca: base escura e quente, topo claro de cinza (dois tons)
vec3 baseCol=${additive?'uCol':'mix(uCol*vec3(.62,.58,.6),uCol*vec3(1.18,1.16,1.12),vT*(.4+.6*vShade))'};
vec3 col=mix(baseCol*(.3+.85*uLight),uFog,f);
gl_FragColor=vec4(col,a*(1.-f*.65));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const pts=new T.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=3;
root.add(pts);return pts}
const smokePts=volcanoPoints(90,{rise:'78.',spread:'7.',size:'46.',col:VOLCANO.smoke,alpha:.34,additive:false,drift:'46.'});
const emberPts=volcanoPoints(70,{rise:'30.',spread:'5.',size:'5.5',col:0xff8a2a,alpha:.95,additive:true,drift:'16.'});
const VOLCANO_Q={low:{smoke:34,embers:26},med:{smoke:62,embers:48},high:{smoke:90,embers:70}};

// ---------- pegadas na lama/areia molhada (cinema item 2) ----------
// Pool instanciado barato (1 draw call): decalque escuro temporário com
// normal própria (borda da pisada pega luz), some com o tempo. Textura
// procedural em canvas: alfa = máscara da pisada, RGB = normal dela.
const printTex=(()=>{const S=128,c=document.createElement('canvas');c.width=c.height=S;
const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S,S);
const foot=(scale,alpha)=>{g.save();g.translate(S/2,S/2);g.scale(scale,scale);
g.fillStyle=`rgba(255,255,255,${alpha})`;
for(const[dx,dy,rx,ry,rot]of[[-30,-26,13,26,-.5],[0,-38,14,30,0],[30,-26,13,26,.5],
[-34,-52,7,12,-.7],[0,-66,7,13,0],[34,-52,7,12,.7],[0,26,30,26,0]]){
g.beginPath();g.ellipse(dx,dy,rx,ry,rot,0,7);g.fill()}g.restore()};
foot(1.14,.3);foot(1,.55);foot(.86,.85); // degraus = borda suave da pisada
const src=g.getImageData(0,0,S,S).data,out=g.createImageData(S,S);
const H=(x,y)=>src[(clamp(y,0,S-1)*S+clamp(x,0,S-1))*4]/255;
for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,h=H(x,y);
const dx=(H(x+1,y)-H(x-1,y))*1.6,dy=(H(x,y+1)-H(x,y-1))*1.6;
const inv=1/Math.sqrt(dx*dx+dy*dy+1);
out.data[i]=255*(dx*inv*.5+.5);out.data[i+1]=255*(dy*inv*.5+.5);
out.data[i+2]=255*inv;out.data[i+3]=255*Math.min(1,h*1.25)}
g.putImageData(out,0,0);
const t=new T.CanvasTexture(c);t.anisotropy=2;return t})();
const printGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const printFade=new T.InstancedBufferAttribute(new Float32Array(PRINT.cap.high),1);
printGeo.setAttribute('aFade',printFade);
const printMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
polygonOffset:true,polygonOffsetFactor:-2,
uniforms:{map:{value:printTex},uSun:uni.sunDir,uLight:uni.light,
uFog:uni.fogColor,uNear:uni.fogNear,uFar:uni.fogFar},
vertexShader:`attribute float aFade;varying vec2 vUv;varying float vFade;
varying vec3 vW,vN,vTan,vBit;
void main(){vUv=uv;vFade=aFade;
vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vW=wp.xyz;
mat3 im=mat3(instanceMatrix);
vN=normalize(im*normal);vTan=normalize(im*vec3(1.,0.,0.));vBit=normalize(im*vec3(0.,0.,1.));
gl_Position=projectionMatrix*viewMatrix*wp;}`,
fragmentShader:`uniform sampler2D map;uniform vec3 uSun,uFog;
uniform float uLight,uNear,uFar;varying vec2 vUv;varying float vFade;
varying vec3 vW,vN,vTan,vBit;
void main(){vec4 t=texture2D(map,vUv);
// etapa4: vFade carrega o peso (pode passar de 1): alfa satura, mas o
// fundo da pisada aprofunda — normal inclina mais, centro escurece e a
// borda levantada pega luz, proporcional ao tamanho/peso do animal
float depthK=clamp(vFade,0.,2.1);
float a=t.a*min(vFade,1.12);
if(a<.012)discard;
vec3 tn=t.rgb*2.-1.;tn.xy*=.55+.75*depthK;
vec3 n=normalize(vTan*tn.x+vBit*tn.y+vN*tn.z);
float shade=.5+.5*max(dot(n,normalize(uSun)),0.);
vec3 col=mix(vec3(.13,.09,.055),vec3(.3,.22,.14),t.a)*(.3+uLight)*(.55+.65*shade);
col*=1.-.38*smoothstep(.7,2.,depthK)*t.a; // centro fundo e escuro
col+=vec3(.10,.08,.05)*smoothstep(.75,1.9,depthK)*shade*(1.-t.a)*uLight;
float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));
gl_FragColor=vec4(mix(col,uFog,f),a*(1.-f*.7));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const printMesh=new T.InstancedMesh(printGeo,printMat,PRINT.cap.high);
printMesh.frustumCulled=false;printMesh.count=PRINT.cap.high;root.add(printMesh);
const prints=new Array(PRINT.cap.high).fill(null);
let printHead=0,printCap=PRINT.cap.med,printLife=PRINT.life.med;
{const m=new T.Matrix4().makeScale(0,0,0);
for(let i=0;i<PRINT.cap.high;i++)printMesh.setMatrixAt(i,m)}
const _pq=new T.Quaternion(),_pq2=new T.Quaternion(),_pv=new T.Vector3(),_ps=new T.Vector3();
function stamp(x,z,yaw,size,side=1,strength=1){
const ti=clamp(Math.round((x+HALF)/CELL),0,N-1),tj=clamp(Math.round((z+HALF)/CELL),0,N-1);
const biome=world.biome(x,z);
// etapa4 peso: size ja vem da especie x crescimento (game.js); animal
// pesado marca mais fundo, mais largo, dura mais e ate em terra seca
// de caminho/plainicie deixa sinal; leve quase nao marca fora da lama.
// Pedra/montanha/canion/caverna continuam sem pegada (superficie dura).
const weightK=clamp(size/.55,.5,2);
let s=printStrength(biome,{depth:world.depth(x,z),
wet:uni.wet.value,trail:TRAIL[tj*N+ti]})*strength;
if(weightK>1&&['plain','clearing','forest','jungle','beach','river','swamp','fernwood'].includes(biome))
s=Math.min(1.15,s+(weightK-1)*.16);
else if(weightK<.8)s*=0.75+weightK*.3;
if(s<.16)return false;
const jitter=.94+Math.random()*.12; // nenhuma pisada sai igual a outra
const px=x+Math.cos(yaw)*side*size*(.3+weightK*.05),
pz=z-Math.sin(yaw)*side*size*(.3+weightK*.05);
const e=Math.max(.3,size*.7);
_pv.set(-(H(px+e,pz)-H(px-e,pz))/(2*e),1,-(H(px,pz+e)-H(px,pz-e))/(2*e)).normalize();
_pq.setFromUnitVectors(new T.Vector3(0,1,0),_pv);
_pq2.setFromAxisAngle(new T.Vector3(0,1,0),yaw+Math.PI+(Math.random()-.5)*.09);_pq.multiply(_pq2);
D.position.set(px,H(px,pz)+.035,pz);D.quaternion.copy(_pq);
D.scale.set(size*jitter*(.6+weightK*.1),1,size*jitter*(1.02+weightK*.07));D.updateMatrix();
const i=printHead;printHead=(printHead+1)%printCap;
printMesh.setMatrixAt(i,D.matrix);printMesh.instanceMatrix.needsUpdate=true;
const depthS=s*(.55+weightK*.62); // fundo codificado no fade (>1 = pesado)
prints[i]={age:0,life:printLife*(.6+s*.5+weightK*.35),s:depthS};
printFade.setX(i,depthS);printFade.needsUpdate=true;return true}
function updatePrints(dt){if(!(dt>0))return;let dirty=false;
for(let i=0;i<printCap;i++){const p=prints[i];if(!p||p.age>p.life)continue;
p.age+=dt;const t=p.age/p.life;
printFade.setX(i,p.s*(t<.68?1:Math.max(0,1-(t-.68)/.32)));dirty=true}
if(dirty)printFade.needsUpdate=true}

// ---------- oclusão de contato (cinema item 4) ----------
// Um draw call de decalques escuros instanciados sob árvores, pedras,
// raízes, tronco caído, ossadas, ninhos, arbustos e bocas de caverna,
// conformados ao relevo. Sem SSAO: contato assado/instanciado custa
// ~2 triângulos por objeto e nada por quadro (só no refill, como os
// sólidos). Textura radial com borda irregular p/ não ler como círculo.
const aoTex=(()=>{const S=128,c=document.createElement('canvas');c.width=c.height=S;
const g=c.getContext('2d'),img=g.createImageData(S,S);
for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=(x-S/2)/(S/2),dy=(y-S/2)/(S/2);
const d=Math.sqrt(dx*dx+dy*dy),ang=Math.atan2(dy,dx);
const wob=1+(hash(Math.round((ang+3.15)*9),3,61)-.5)*.22;
const a=Math.max(0,1-Math.pow(Math.min(1,d*wob),1.7));
const i=(y*S+x)*4;img.data[i]=8;img.data[i+1]=16;img.data[i+2]=7;
img.data[i+3]=255*Math.pow(a,1.35)}
g.putImageData(img,0,0);const t=new T.CanvasTexture(c);t.anisotropy=2;return t})();
const aoGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
const aoFade=new T.InstancedBufferAttribute(new Float32Array(AO_QUALITY.high.cap),1);
aoGeo.setAttribute('aFade',aoFade);
const aoMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
polygonOffset:true,polygonOffsetFactor:-1,
uniforms:{map:{value:aoTex},uLight:uni.light,uFog:uni.fogColor,
uNear:uni.fogNear,uFar:uni.fogFar,uStrength:{value:1}},
vertexShader:`attribute float aFade;varying vec2 vUv;varying float vFade;varying vec3 vW;
void main(){vUv=uv;vFade=aFade;
vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vW=wp.xyz;
gl_Position=projectionMatrix*viewMatrix*wp;}`,
fragmentShader:`uniform sampler2D map;uniform vec3 uFog;
uniform float uLight,uNear,uFar,uStrength;varying vec2 vUv;varying float vFade;varying vec3 vW;
void main(){vec4 t=texture2D(map,vUv);
float a=t.a*vFade*uStrength*(.4+.6*uLight);
if(a<.01)discard;
float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));
gl_FragColor=vec4(mix(t.rgb,uFog,f),a*(1.-f*.75));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const aoMesh=new T.InstancedMesh(aoGeo,aoMat,AO_QUALITY.high.cap);
aoMesh.frustumCulled=false;aoMesh.count=0;root.add(aoMesh);
let aoQ=AO_QUALITY.med;
const _aq=new T.Quaternion(),_aq2=new T.Quaternion(),_av=new T.Vector3();
function putAO(i,x,z,yaw,r,rz,strength,y=null){
if(y===null){const e=Math.max(.4,r*.55);
_av.set(-(H(x+e,z)-H(x-e,z))/(2*e),1,-(H(x,z+e)-H(x,z-e))/(2*e)).normalize();
_aq.setFromUnitVectors(new T.Vector3(0,1,0),_av)}else _aq.identity();
_aq2.setFromAxisAngle(new T.Vector3(0,1,0),yaw);_aq.multiply(_aq2);
D.position.set(x,y===null?H(x,z)+.025:y,z);D.quaternion.copy(_aq);
D.scale.set(r,1,r*rz);D.updateMatrix();
aoMesh.setMatrixAt(i,D.matrix);aoFade.setX(i,strength)}
// lista [distância, x, z, yaw, raio, rz, força] montada no refill
function fillAO(list){list.sort((a,b)=>a[0]-b[0]);
const n=Math.min(aoQ.cap,list.length);
for(let i=0;i<n;i++){const[,x,z,yaw,r,rz,st,y]=list[i];putAO(i,x,z,yaw,r,rz,st,y)}
aoMesh.count=n;aoMesh.instanceMatrix.needsUpdate=true;aoFade.needsUpdate=true}


// ---------- reflexo falso de silhuetas (cinema item 7) ----------
// 1 draw call de borroes instanciados na superficie da agua sob arvores,
// pedras e marcos da margem: faixa escura alongada p/ dentro do lago,
// borda tremendo com a ondulacao (listras no shader). Nao e reflexo
// geometrico (isso custaria renderizar a cena de novo); e a silhueta
// borrada que o olho le como reflexo em agua ondulada. Baixo: desligado.
const streakGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,.5);
const streakFade=new T.InstancedBufferAttribute(new Float32Array(REFLECT.high.streaks),1);
const streakCol=new T.InstancedBufferAttribute(new Float32Array(REFLECT.high.streaks*3),3);
streakGeo.setAttribute('aFade',streakFade);
streakGeo.setAttribute('aCol',streakCol);
const streakMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
polygonOffset:true,polygonOffsetFactor:-1,
uniforms:{uTime:uni.time,uLight:uni.light,uFog:uni.fogColor,uNear:uni.fogNear,
uFar:uni.fogFar,uStrength:{value:REFLECT.med.strength}},
vertexShader:`attribute float aFade;attribute vec3 aCol;
varying vec2 vUv;varying float vFade;varying vec3 vW;varying vec3 vCol;
void main(){vUv=uv;vFade=aFade;vCol=aCol;
vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vW=wp.xyz;
gl_Position=projectionMatrix*viewMatrix*wp;}`,
fragmentShader:`uniform float uTime,uLight,uNear,uFar,uStrength;
uniform vec3 uFog;varying vec2 vUv;varying float vFade;varying vec3 vW;varying vec3 vCol;
void main(){
float edge=pow(sin(3.1416*vUv.x),1.4);
float along=pow(1.-vUv.y,1.5)*smoothstep(0.,.08,vUv.y);
float wob=.72+.28*sin(vW.x*2.3+uTime*1.9+sin(vW.z*1.7-uTime*1.3)*2.2+vUv.y*14.);
float stripes=.8+.2*sin(vUv.y*46.-uTime*2.4+sin(vW.x+vW.z)*3.);
float a=edge*along*wob*stripes*vFade*uStrength*(.25+.75*uLight);
if(a<.008)discard;
float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));
gl_FragColor=vec4(mix(vCol*(.3+uLight),uFog,f),a*(1.-f*.8));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const streakMesh=new T.InstancedMesh(streakGeo,streakMat,REFLECT.high.streaks);
streakMesh.frustumCulled=false;streakMesh.count=0;streakMesh.renderOrder=2;
root.add(streakMesh);
let reflQ=REFLECT.med;
// marcos fixos da margem do Lago Espelho (cristais + guardioes do item 3)
const STREAK_MARKS=[[66,42,'crystal',1.4],[38,38,'spire',.9],[44,30,'spire',.75]];
const _sq=new T.Quaternion(),_sy=new T.Vector3(0,1,0);
function fillStreaks(list){list.sort((a,b)=>a[0]-b[0]);
const n=Math.min(reflQ.streaks,list.length);
for(let i=0;i<n;i++){const[,x,y,z,yaw,len,wid,st,hex]=list[i];
_sq.setFromAxisAngle(_sy,yaw);
D.position.set(x,y,z);D.quaternion.copy(_sq);D.scale.set(wid,1,len);
D.updateMatrix();streakMesh.setMatrixAt(i,D.matrix);
streakFade.setX(i,st);col.set(hex);
streakCol.setXYZ(i,col.r,col.g,col.b)}
streakMesh.count=n;streakMesh.instanceMatrix.needsUpdate=true;
streakFade.needsUpdate=true;streakCol.needsUpdate=true}
// acha agua perto do solido e devolve o borrao esticado p/ dentro dela
function streakCandidate(list,d,o){
let best=null;
for(let a=0;a<8;a++){const ca=Math.cos(a*.7854),sa=Math.sin(a*.7854);
for(const r of[2.5,4.5,7,10]){const x=o.x+ca*r,z=o.z+sa*r;
if(world.depth(x,z)>.18&&world.level(x,z)>-50){
if(!best||r<best[0])best=[r,x,z,ca,sa];break}}}
if(!best)return;
const[,x,z,ca,sa]=best,st=streakFor(o.kind,o.s||1);
// comeca na margem (um pouco antes da agua) e some lago adentro
list.push([d,x-ca*1.2,world.level(x,z)+.045,z-sa*1.2,
Math.atan2(ca,sa),st.len,st.wid,st.strength,st.col])}

// ---------- etapa4: ondulação/esteira ao nadar (anéis) ----------
// 1 draw call instanciado novo (o unico da frente B): anel de espuma que
// nasce no corpo, expande e some. Teto por perfil (Baixo 16/Medio 28/
// Alto 40 instancias x 40 triangulos = 640/1120/1600 tris, ~1% do Medio).
// Tamanho/vida proporcionais a velocidade (proxy do porte: quem nada
// rapido e grande); update() aceita opts {size,swimming,y} p/ precisao.
const WAKE_CAP={low:16,med:28,high:40};
const wakeGeo=new T.RingGeometry(.8,1,20).rotateX(-Math.PI/2);
const wakeFade=new T.InstancedBufferAttribute(new Float32Array(WAKE_CAP.high),1);
wakeGeo.setAttribute('aFade',wakeFade);
const wakeMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
polygonOffset:true,polygonOffsetFactor:-2,
uniforms:{uTime:uni.time,uLight:uni.light,uFog:uni.fogColor,
uNear:uni.fogNear,uFar:uni.fogFar},
vertexShader:`attribute float aFade;varying float vFade;varying vec3 vW;varying vec2 vP;
void main(){vFade=aFade;vP=position.xz;
vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);vW=wp.xyz;
gl_Position=projectionMatrix*viewMatrix*wp;}`,
fragmentShader:`uniform float uTime,uLight,uNear,uFar;uniform vec3 uFog;
varying float vFade;varying vec3 vW;varying vec2 vP;
void main(){float r=length(vP);
float band=smoothstep(.8,.9,r)*(1.-smoothstep(.94,1.,r));
float lace=.72+.28*sin(atan(vP.y,vP.x)*9.+uTime*2.4+r*6.);
float a=band*lace*vFade*(.35+.65*uLight);
if(a<.01)discard;
float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));
gl_FragColor=vec4(mix(vec3(.92,.97,.98)*(.3+uLight),uFog,f),a*(1.-f*.75));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const wakeMesh=new T.InstancedMesh(wakeGeo,wakeMat,WAKE_CAP.high);
wakeMesh.frustumCulled=false;wakeMesh.count=WAKE_CAP.med;wakeMesh.renderOrder=2;
root.add(wakeMesh);
const wakes=new Array(WAKE_CAP.high).fill(null);
let wakeHead=0,wakeCap=WAKE_CAP.med;
{const m=new T.Matrix4().makeScale(0,0,0);
for(let i=0;i<WAKE_CAP.high;i++)wakeMesh.setMatrixAt(i,m)}
const _wq=new T.Quaternion(),_wy=new T.Vector3(0,1,0);
// anel avulso (tambem exportado: outro sistema pode pedir ondulacao)
function wake(x,z,scale=1,strength=.5,dirX=0,dirZ=1){
const lvl=world.level(x,z);if(lvl<=-50||world.depth(x,z)<.12)return false;
const i=wakeHead;wakeHead=(wakeHead+1)%wakeCap;
wakes[i]={x,y:lvl+.05,z,age:0,life:1.5+scale*.55,
r0:.55*scale,r1:(2.1+scale*1.15)*scale,
yaw:Math.atan2(dirX,dirZ),stretch:1.25+scale*.22,s:Math.min(.85,strength)};
return true}
function updateWakes(dt){if(!(dt>0))return;let dirty=false;
for(let i=0;i<wakeCap;i++){const w=wakes[i];
if(!w){if(wakeFade.getX(i)!==0){wakeFade.setX(i,0);dirty=true}continue}
w.age+=dt;const t=w.age/w.life;
if(t>=1){wakes[i]=null;wakeFade.setX(i,0);
D.position.set(0,-99,0);D.quaternion.identity();D.scale.set(0,0,0);
D.updateMatrix();wakeMesh.setMatrixAt(i,D.matrix);dirty=true;continue}
const ease=1-Math.pow(1-t,2.2),r=w.r0+(w.r1-w.r0)*ease;
_wq.setFromAxisAngle(_wy,w.yaw);
D.position.set(w.x,w.y,w.z);D.quaternion.copy(_wq);
D.scale.set(r,1,r*w.stretch);D.updateMatrix();
wakeMesh.setMatrixAt(i,D.matrix);
wakeFade.setX(i,w.s*Math.min(1,t*7)*(1-t)*(1-t));dirty=true}
if(dirty){wakeMesh.instanceMatrix.needsUpdate=true;wakeFade.needsUpdate=true}}
// emissao pela passagem do jogador na agua (velocidade medida do passo)
let wakePrev=null,wakeAcc=0,wakeIdle=0,wakeSpeed=0;
function emitWake(px,pz,dt,opts){
if(!wakePrev||Math.hypot(px-wakePrev.x,pz-wakePrev.z)>60){
wakePrev={x:px,z:pz};wakeAcc=0;return}
const dx=px-wakePrev.x,dz=pz-wakePrev.z,step=Math.hypot(dx,dz);
wakePrev={x:px,z:pz};
if(!(dt>0))return;
const inst=step/dt;
wakeSpeed+=(Math.min(inst,16)-wakeSpeed)*Math.min(1,dt*5);
const lvl=world.level(px,pz),dep=world.depth(px,pz);
// opts.swimming/y (se o chamador passar) mandam; sem eles, infere:
// agua funda o bastante e velocidade compativel com nado/vau (voo
// rapido por cima nao deixa esteira)
const inWater=opts?.swimming??(dep>.32&&wakeSpeed<14.5&&
(opts?.y===undefined||opts.y<lvl+1.6));
if(!inWater||lvl<=-50){wakeAcc=0;wakeIdle=0;return}
const size=opts?.size??clamp(.65+wakeSpeed*.16,.7,2.6);
wakeAcc+=step;wakeIdle+=dt;
const interval=clamp(2.4-wakeSpeed*.14,.95,2.4)*Math.sqrt(size);
if(wakeSpeed>.7&&wakeAcc>=interval){wakeAcc=0;wakeIdle=0;
const inv=step>.001?1/step:0;
wake(px-dx*inv*size*.8,pz-dz*inv*size*.8,size,
clamp(.3+wakeSpeed*.05,.35,.8),dx*inv,dz*inv)}
else if(wakeSpeed<=.7&&wakeIdle>1.5){wakeIdle=0;
wake(px,pz,size*.55,.3)}}

let last={x:1e9,z:1e9,yaw:9},q=QUALITY.med,pending=[];
// normais escalam por qualidade: Baixo nem amostra (normalMap sai)
const setNormal=(mat,tex,base,k)=>{const want=k>0?tex:null;
if(mat.normalMap!==want){mat.normalMap=want;mat.needsUpdate=true}
mat.normalScale.setScalar(base*k)};
function setQuality(name,gfx){q=gfx?.q||QUALITY[name];patches.clear();last.x=1e9;
windAmpU.value=name=='low'?.55:name=='med'?.85:1; // balanço reduz, não some
// etapa4: detalhe/amassado/esteira por perfil — Baixo contido de verdade
detailU.value=gfx?([.3,.85,1.2][gfx.water]??1):(name=='low'?.3:name=='high'?1.2:1);
trampleU.value=name=='low'?.45:name=='high'?1.15:1;
wakeCap=WAKE_CAP[name]||WAKE_CAP.med;wakeMesh.count=wakeCap;wakeHead%=wakeCap;
for(let i=wakeCap;i<WAKE_CAP.high;i++){wakes[i]=null;wakeFade.setX(i,0)}
wakeFade.needsUpdate=true;
const vq=VOLCANO_Q[name]||VOLCANO_Q.med,partK=gfx?.particles??1;
smokePts.geometry.setDrawRange(0,Math.round(vq.smoke*partK));
emberPts.geometry.setDrawRange(0,Math.round(vq.embers*partK));
const k=NORMAL_SCALE[name]??1;
setNormal(ground,groundNormal,.5,k);setNormal(vegMat,vegNormal,.8,k);
setNormal(rockMat,groundNormal,.85,k);
printCap=PRINT.cap[name]||PRINT.cap.med;printLife=PRINT.life[name]||PRINT.life.med;
aoQ=AO_QUALITY[name]||AO_QUALITY.med;aoMat.uniforms.uStrength.value=aoQ.strength;
reflQ=gfx?REFLECT[['low','med','high'][gfx.water]]||REFLECT.med:REFLECT[name]||REFLECT.med;reflU.value=reflQ.env;
streakMat.uniforms.uStrength.value=reflQ.strength;sssU.value=(SSS[name]||SSS.med).leaf;
for(const[m,k]of envMats)m.envMapIntensity=(ENV_INTENSITY[name]??ENV_INTENSITY.med)*k;
printHead%=printCap;
for(let i=printCap;i<PRINT.cap.high;i++)printFade.setX(i,0);
printFade.needsUpdate=true}
function refill(px,pz,yaw){const aoList=[],streakList=[];
const fx=Math.sin(yaw),fz=Math.cos(yaw);
// corta o que está atrás da câmera (com folga)
const seen=(x,z,d,r)=>d<r||((x-px)*fx+(z-pz)*fz)/d>.2;
for(const k of[...SOLID_KINDS,...PROP_KINDS])for(const m of[...near[k],...farM[k]])m.count=0
for(const c of chunks){if(Math.abs(c.x-px)>q.far+CS||Math.abs(c.z-pz)>q.far+CS)continue;
for(const o of c.solids){const d=Math.hypot(o.x-px,o.z-pz);if(d>q.far||!seen(o.x,o.z,d,38))continue;
putSolid(d<q.lod?near:farM,o,o.y-(o.kind=='fallen'?.15:.05));
if(d<aoQ.reach){const a=aoFor(o.kind,o.s);aoList.push([d,o.x,o.z,o.rot,a.r,a.rz,a.strength])}
if(reflQ.streaks&&d<reflQ.reach)streakCandidate(streakList,d,o)}
for(const o of c.props){const d=Math.hypot(o.x-px,o.z-pz);if(d>q.far||!seen(o.x,o.z,d,o.landmark?90:38))continue;
putSolid(d<q.lod||o.landmark?near:farM,o,o.y-.08);
if(d<aoQ.reach&&!o.hidden){const a=aoFor(o.kind,o.s);aoList.push([d,o.x,o.z,o.rot,a.r,a.rz,a.strength])}
if(reflQ.streaks&&d<reflQ.reach&&!o.hidden)streakCandidate(streakList,d,o)}}
for(const o of caveRocks)if(Math.hypot(o.x-px,o.z-pz)<q.far)putSolid(near,o,o.y,1.9);
for(const k of[...SOLID_KINDS,...PROP_KINDS])for(const m of[...near[k],...farM[k]])flush(m)
for(const k of PLANT_KINDS)plantM[k].count=0;
const R=q.plants,i0=Math.floor((px-R)/PATCH),i1=Math.floor((px+R)/PATCH),j0=Math.floor((pz-R)/PATCH),j1=Math.floor((pz+R)/PATCH);
pending=[];
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i+','+j;if(!patches.has(k)||patches.get(k).step!==q.step){pending.push([i,j]);continue}
for(const o of patches.get(k).list){const d=Math.hypot(o.x-px,o.z-pz);if(d>R||!seen(o.x,o.z,d,16))continue;
const fade=Math.min(1,(R-d)/8+.25);put(plantM[o.kind],o.x,o.y,o.z,o.rot,o.s*fade,o.s*fade,o.tint)}}
{const a=aoFor('bush',1);
for(const[bx,bz]of world.bushes){const d=Math.hypot(bx-px,bz-pz);
if(d<aoQ.reach&&seen(bx,bz,d,20))aoList.push([d,bx,bz,0,a.r,1,a.strength])}
for(const c of world.caves){const d=Math.hypot(c.x-px,c.z-pz);if(d>aoQ.reach+30)continue;
const yaw=Math.atan2(-c.dz,c.dx);
for(const[sd,st]of[[-3,.5],[1.5,.62],[6,.7],[11,.66]]){
const x=c.x+c.dx*sd,z=c.z+c.dz*sd,dd=Math.hypot(x-px,z-pz);
if(dd<aoQ.reach)aoList.push([dd,x,z,yaw,c.w+2.6,.72,st,sd>0?c.floor+.03:null])}}
if(reflQ.streaks)for(const[mx,mz,kind,ms]of STREAK_MARKS){
const d=Math.hypot(mx-px,mz-pz);
if(d<reflQ.reach)streakCandidate(streakList,d,{x:mx,z:mz,kind,s:ms})}
fillStreaks(streakList);
fillAO(aoList)}
for(const k of PLANT_KINDS)flush(plantM[k]);
if(patches.size>90)for(const[k,p]of patches)if(Math.hypot(p.x-px,p.z-pz)>R+PATCH*3)patches.delete(k)}

function update(px,pz,yaw,bushState,dt=0,opts){playerU.value.set(px,pz);updatePrints(dt);
emitWake(px,pz,dt,opts);updateWakes(dt);
if(uni.env?.value&&water.uniforms.uEnv.value!==uni.env.value)water.uniforms.uEnv.value=uni.env.value;
// carregamento progressivo: poucos blocos novos por quadro
let budget=last.x>1e8?400:2;
const sorted=chunks.map(c=>[Math.hypot(c.x-px,c.z-pz),c]).sort((a,b)=>a[0]-b[0]);
for(const[d,c]of sorted){const lod=d<q.terrain[0]?0:d<q.terrain[1]?1:2,
// overhaul: bloco cujo ponto mais perto ja passou do fim da nevoa nao
// desenha (antes ia ate view+CS, ~15% de draw calls so de nevoa)
visible=d<q.view+CS*.72;
if(c.mesh)c.mesh.visible=visible;if(c.wm)c.wm.visible=visible;if(!visible)continue;
if(c.water===undefined){c.water=waterChunk(c.ci,c.cj);if(c.water){c.wm=new T.Mesh(c.water,water);c.wm.renderOrder=1;root.add(c.wm)}}
if(c.lod!==lod){if(!c.geo[lod]){if(budget<=0&&c.mesh)continue;if(budget<=-3)continue;c.geo[lod]=chunkGeometry(c.ci,c.cj,STEPS[lod]);budget--}
if(!c.mesh){c.mesh=new T.Mesh(c.geo[lod],ground);c.mesh.receiveShadow=true;root.add(c.mesh)}else c.mesh.geometry=c.geo[lod];c.lod=lod}}
// descarta a malha detalhada de blocos distantes
for(const[d,c]of sorted)if(d>q.terrain[0]+CS*2&&c.geo[0]&&c.lod!==0){c.geo[0].dispose();c.geo[0]=null}
const moved=Math.hypot(px-last.x,pz-last.z)>5||Math.abs(Math.atan2(Math.sin(yaw-last.yaw),Math.cos(yaw-last.yaw)))>.25;
if(pending.length){const first=last.x>1e8;for(let n=first?99:1;n&&pending.length;n--){const[i,j]=pending.shift();patch(i,j,q.step)}if(!pending.length)last.x=1e9}
if(moved||last.x>1e8){last={x:px,z:pz,yaw};refill(px,pz,yaw)}
food.count=0;world.bushes.forEach(([x,z],i)=>{const n=bushState[i]??100;if(n>0&&Math.hypot(x-px,z-pz)<q.far){const s=.35+n/150;put(food,x,H(x,z),z,i,s,s,(i*.37)%1)}});flush(food)}
return{update,setQuality,stamp,wake,prints:()=>({cap:printCap,alive:prints.filter(p=>p&&p.age<=p.life).length}),
wakes:()=>({cap:wakeCap,alive:wakes.filter(Boolean).length,tris:wakeCap*40,calls:1}),
stats:()=>({near:Object.values(near).flat().reduce((s,m)=>s+m.count,0),far:Object.values(farM).flat().reduce((s,m)=>s+m.count,0),plants:Object.values(plantM).reduce((s,m)=>s+m.count,0),ao:aoMesh.count,streaks:streakMesh.count,wakes:wakes.filter(Boolean).length,
pools:[...Object.values(near).flat(),...Object.values(farM).flat(),...Object.values(plantM)].filter(m=>m.count>0).length})}}
