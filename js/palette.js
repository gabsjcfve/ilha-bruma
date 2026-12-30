// Direção de arte da Ilha Bruma: paleta viva low-poly (dados puros, testáveis no Node).
// Fase 2 (visual): cores chapadas e legíveis no celular, sem realismo.
export const TERRAIN={sea:0x9db38a,beach:0xf2d492,swamp:0x5d7a3a,river:0x5da24a,mountain:0x8d8fa3,
rocky:0xb08968,plain:0x74b843,jungle:0x3f7a34,forest:0x4f9438,clearing:0x63b03c,cave:0x5a5148,canyon:0xb45a38,fernwood:0x2e7a3e,reef:0xe8d9a0,
// Legibilidade tarefa 2: trilha era laranja saturada (sat .45) e engolia o
// raptor/T-Rex quentes; vira terra batida clara e dessaturada (sat .24,
// mesmo brilho) — o dinossauro quente passa a ser a coisa saturada da cena.
trail:0xb8a58c};
export const FOLIAGE={bark:0x7a5a3e,bark2:0x8f7050,dark:0x5d4630,leaf:0x58a83c,leaf2:0x3e8a3a,
leaf3:0x86c93f,dry:0xb39a55,stone:0x9a958c,moss:0x5da244};
// Pintura forte por espécie (índice = pose.js SPECIES): Velociraptor,
// Parasaurolophus, Triceratops, Trex, Stegosaurus, Apatosaurus.
// Os FBX Quaternius (CC0) têm materiais chapados por nome (Brown, LightBrown,
// Black, Red, Purple, DarkBrown…): pintamos por papel, sem textura externa.
// rim = luz de borda barata no shader (models.js); mark = faixas/manchas
// procedurais no dorso; emissive baixo só para não apagar na sombra.
export const SPECIES_STYLE=[
{body:0xd96a26,light:0xf2d49b,dark:0x7a3b16,accent:0xc93b2e,rim:0xffe9c4,mark:0x5f2d12,emissive:0x1c0d03,rimStrength:.85,markStrength:.42,markFreq:26,markKind:0}, // raptor laranja, faixas
{body:0x3577c8,light:0xbfe3f2,dark:0x1d4e79,accent:0xff7a45,rim:0xbfe6ff,mark:0x173f66,emissive:0x04101e,rimStrength:.82,markStrength:.34,markFreq:20,markKind:0}, // para azul, crista coral
{body:0x9350b8,light:0xf2dfae,dark:0x5b3578,accent:0xc98a2d,rim:0xe6c8ff,mark:0x4a2a66,emissive:0x12081e,rimStrength:.82,markStrength:.3,markFreq:15,markKind:1,roles:{purple:'body',brown:'accent'}}, // trike roxo (Purple é o corpo), chifres ocre, manchas
{body:0xb34a2e,light:0xe8b07a,dark:0x6e2a18,accent:0xd92b2b,rim:0xffdcc0,mark:0x571f10,emissive:0x1c0703,rimStrength:.84,markStrength:.38,markFreq:17,markKind:0}, // trex ferrugem, faixas
{body:0x4da653,light:0xd8e6a3,dark:0x2c6e3e,accent:0xe07b2a,rim:0xd8ffb0,mark:0x245c31,emissive:0x061806,rimStrength:.82,markStrength:.3,markFreq:13,markKind:1,roles:{darkbrown:'body',brown:'accent'}}, // stego verde (DarkBrown é o corpo), placas laranja (Brown)
{body:0x5b84b8,light:0xc9d9ea,dark:0x33506e,accent:0x4fae4a,rim:0xcfe4ff,mark:0x2a4258,emissive:0x050d18,rimStrength:.8,markStrength:.28,markFreq:11,markKind:1}, // apato azul-ardósia, manchas
{body:0x8c8a2c,light:0xf0d58a,dark:0x55501a,accent:0xd9531e,rim:0xffe9b0,mark:0x4a4712,emissive:0x141203,rimStrength:.84,markStrength:.34,markFreq:14,markKind:0}, // espinossauro oliva, vela laranja
{body:0xc99a2e,light:0xf6e3b0,dark:0x7a5618,accent:0xd0342c,rim:0xfff0c0,mark:0x6e4a10,emissive:0x1a1002,rimStrength:.85,markStrength:.3,markFreq:18,markKind:0}, // pterodáctilo dourado, crista vermelha
{body:0x1f9a92,light:0xc4ece2,dark:0x125a58,accent:0xc9464f,rim:0xc8fff4,mark:0x0d4442,emissive:0x02140f,rimStrength:.84,markStrength:.3,markFreq:13,markKind:1}]; // plesiossauro turquesa
// papel do material do FBX pelo nome (puro, testável): olhos/garras pretos,
// boca/crista/gola no destaque, barriga clara, resto corpo.
export function materialRole(style,name=''){
 const n=String(name).toLowerCase().replace(/[^a-z]/g,'');
 if(style?.roles?.[n])return style.roles[n];
 if(n.includes('black'))return'black';
 if(n.includes('red')||n.includes('purple'))return'accent';
 if(n.includes('dark'))return'dark';
 if(n.includes('light')||n=='material')return'light';
 return'body'}
export const speciesPaint=(k,name)=>{const st=SPECIES_STYLE[k],role=materialRole(st,name);
 return{role,color:role=='black'?0x17110c:st[role]}};
// céu por horário: noite legível, amanhecer rosado, meio-dia azul vivo, pôr do sol laranja/roxo
// Legibilidade tarefa 1: noite/entardecer medidos em captura estavam com
// 88%/49% de pixels quase pretos no chão — o céu (que também é a cor do
// hemisfério e do envMap) sobe de luminância mantendo o matiz: noite
// continua azulada, entardecer continua laranja/roxo.
export const SKY={
night:{zen:0x1a3060,mid:0x264072,hor:0x3a5284,ground:0x263c2c},
dawn:{zen:0x5a6fb8,mid:0xd98a8a,hor:0xffb37a,ground:0x6f5838},
day:{zen:0x2f7fd0,mid:0x6fb6e8,hor:0xbfe6f2,ground:0x4a6a34},
dusk:{zen:0x5c5cae,mid:0xda6f8c,hor:0xffab52,ground:0x7d5f3a}};
export function mixHex(a,b,t){const m=(s)=>(a>>s&255)+(((b>>s&255)-(a>>s&255))*t);
return (Math.round(m(16))<<16)|(Math.round(m(8))<<8)|Math.round(m(0))}
// time: 0..1 (0.25 amanhecer, 0.5 meio-dia, 0.75 pôr do sol)
// Etapa 4: interpolacao com smoothstep (antes linear) — amanhecer/
// entardecer graduais: a cor "segura" perto de cada chave e atravessa
// sem quina no meio; extremos identicos aos de antes (legibilidade
// noite/crepusculo da 1.6.0 intacta, so o caminho entre chaves muda).
export function skyAt(time){const t=((time%1)+1)%1;
const keys=[[0,'night'],[.19,'night'],[.255,'dawn'],[.33,'day'],[.63,'day'],[.735,'dusk'],[.82,'night'],[1,'night']];
for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const[t0,a]=keys[i-1],[t1,b]=keys[i],r=t1>t0?(t-t0)/(t1-t0):0,k=r*r*(3-2*r);
const o={};for(const f of['zen','mid','hor','ground'])o[f]=mixHex(SKY[a][f],SKY[b][f],k);return o}
return{...SKY.night}}
// Etapa 4: bruma sobre a agua ao amanhecer (0..1) — pico logo apos o
// nascer do sol (.29), janela suave e assimetrica (sobe devagar no
// pre-amanhecer, dissipa ate ~.42); zero a noite/meio-dia/entardecer.
// atmosphere.js usa p/ engrossar a nevoa so perto de lago/rio/pantano
// (mood.mist) e pousar as camadas baixas de bruma sobre a lamina.
export function lakeMistAt(time){const t=((time%1)+1)%1;
const d=t<.29?(.29-t)/.085:(t-.29)/.13;
const k=Math.max(0,1-d);return k*k*(3-2*k)}
// Etapa 4: molhado VISUAL (pocas/brilho no chao, scenery via uWet)
// a partir do molhado oficial: curva que faz a poca aparecer cedo na
// chuva e demorar a sumir, modulada pelo bioma (pantano/lago encharcam,
// canion/pedra escoam). 0 seco sem chuva; teto 1 (sem estourar brilho).
export function wetVisual(wet=0,rain=0,moodWet=1){
const w=Math.max(0,Math.min(1,wet)),r=Math.max(0,Math.min(1,rain));
return Math.max(0,Math.min(1,(Math.pow(w,.68)+r*.16)*moodWet))}
// Etapa 4: envelope do relampago (idade em s desde a descarga) —
// clarão principal, vale e repique mais fraco, como raio de verdade;
// atmosphere.js deriva flash/opacidade do traco daqui (sem custo novo).
export function lightningAt(age){
if(age<0||age>.42)return 0;
const pulse=(c,w,a)=>{const d=(age-c)/w;return a*Math.exp(-d*d)};
return Math.min(1,pulse(.015,.035,1)+pulse(.13,.045,.62)+pulse(.26,.07,.3))}
export const saturation=hex=>{const r=hex>>16&255,g=hex>>8&255,b=hex&255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);
return mx? (mx-mn)/mx:0};
// Vegetação baixa modelada (melhorias-2 item 2): teto de altura local por
// tipo (antes da escala .65–1,4 de world.plants) e encolhimento perto do
// jogador, para nunca tapar o dinossauro — nem o filhote (olho ~0,9 m).
// shrink = fração da altura mantida colado no jogador (1 = não encolhe);
// o shader em scenery.js interpola com smoothstep(1,4 → 6 m), igual aqui.
export const PLANT_SCALE_MAX=1.4;
export const VEG={
grass:{maxH:.58,shrink:.45,blades:12},
flower:{maxH:.72,shrink:.5,petals:6,heads:4},
fern:{maxH:.68,shrink:.55,fronds:15},
bush:{maxH:.88,shrink:.55,layers:5},
broad:{maxH:.82,shrink:.6,leaves:7},
reeds:{maxH:1.9,shrink:.55},
shore:{maxH:.5,shrink:.6},
food:{maxH:1.15,shrink:.7,layers:5},
lily:{maxH:.22,shrink:1},roots:{maxH:.5,shrink:1},litter:{maxH:.08,shrink:1},
twigs:{maxH:.25,shrink:1},pebbles:{maxH:.3,shrink:1},
// 2.0: cogumelos (sombra úmida/caverna) e broto pré-histórico enrolado
mushroom:{maxH:.42,shrink:.6},sprout:{maxH:.55,shrink:.55}};
export const FLOWER_COLORS=[0xff5f9e,0xffd23e,0xa855f7,0xff7a45,0xffffff];
export const GRASS_COLORS=[0x7fbf3a,0x9ccf4a,0x5da83e,0xb5d95e,0x6cb84a];
export function vegNearFactor(kind,d){const m=VEG[kind];if(!m||m.shrink>=1)return 1;
const t=Math.min(1,Math.max(0,(d-1.4)/4.6)),s=t*t*(3-2*t);
return m.shrink+(1-m.shrink)*s}
export const vegWorldHeight=(kind,scale=PLANT_SCALE_MAX,d=1e9)=>
VEG[kind].maxH*scale*vegNearFactor(kind,d);
// Mundo modelado (melhorias-2 item 3): variantes de silhueta por tipo de
// sólido (geometrias em js/flora.js), cor/escala por bioma e água.
// Tudo puro e determinístico: a variante sai do tint já gerado pela seed,
// sem mudar posição, colisão nem distribuição dos sólidos existentes.
export const SOLID_VARIANTS={tall:3,tall2:3,ancient:2,small:3,palm:3,araucaria:2,
swamp:2,dead:2,fallen:2,cycad:2,rock:3,rock2:2,spire:2,bones:2,nest:2};
export const variantOf=(kind,tint=0)=>{const n=SOLID_VARIANTS[kind]||1;
return Math.min(n-1,Math.floor(((tint%1)+1)%1*n))};
// multiplicador RGB da instância: mata escura/azulada, planície dourada,
// pântano musgoso, serra fria, praia clara; pedra ganha tom quente/frio.
const BIOME_TINT={jungle:[.82,1.02,.8],forest:[.95,1.05,.88],clearing:[1.08,1.1,.82],
plain:[1.18,1.08,.72],river:[.92,1.08,.95],swamp:[.78,.95,.68],mountain:[.88,.98,1.08],
rocky:[1.12,1,.85],beach:[1.2,1.12,.9],cave:[.8,.82,.9],sea:[1,1,1],
// 2.0: cânion/samambaias/recife não tinham tint (caíam no neutro)
canyon:[1.22,.92,.72],fernwood:[.8,1.06,.82],reef:[1.14,1.1,.88]};
// 2.0 — vulcão (visual sobre a mesma geografia): centro da cratera e
// raio de influência da rocha escura/cinza; scenery.js pinta terreno,
// sólidos e fendas de lava a partir daqui, sem tocar no relevo.
export const VOLCANO={x:-370,z:300,r:150,basalt:0x3d3833,ash:0x6e675e,
lava:0xff5a1e,lavaHot:0xffc23e,smoke:0x8a8d90};
// quanto o ponto está sob influência vulcânica (0 longe, 1 na cratera)
export function volcanoK(x,z){const d=Math.sqrt((x-VOLCANO.x)**2+(z-VOLCANO.z)**2);
const t=Math.min(1,Math.max(0,(VOLCANO.r-d)/90));return t*t*(3-2*t)}
// 2.0 — identidade de bioma p/ atmosfera: cor da névoa (misturada por
// cima do horizonte), densidade local extra, dossel (quanto o sol
// direto é filtrado) e rebote do chão. atmosphere.js interpola suave
// entre biomas; valores contidos p/ não quebrar a leitura noturna.
// Etapa 4 aprofunda sem trocar os campos antigos:
//  tint/tintK — cor propria da luz (sol/hemisferio/reflexo de poca),
//    aplicada escalada pelo dia (a noite nao muda: legibilidade 1.6.0);
//  mist — quanto a bruma baixa/de lago pega aqui (pantano/lago altos);
//  wet — propensao a poca/brilho molhado (wetVisual);
//  windK — abrigo/exposicao ao vento (mata abafa, serra/praia/canion
//    canalizam) p/ rajada visual e vento audivel (audio.js).
export const BIOME_MOOD={
sea:{fog:0x9fc4d8,thick:0,canopy:1,ground:0x3a5a6a,tint:0xbfe0f2,tintK:.16,mist:.55,wet:1,windK:1.25},
beach:{fog:0xf2e2b8,thick:.04,canopy:1,ground:0x8a7a4a,tint:0xffe9c0,tintK:.2,mist:.3,wet:.8,windK:1.2},
swamp:{fog:0x7d9a5e,thick:.6,canopy:.9,ground:0x3d5230,tint:0xcfe0a0,tintK:.22,mist:1,wet:1.18,windK:.5},
river:{fog:0xa8c8b0,thick:.25,canopy:.94,ground:0x46683a,tint:0xc8ecd8,tintK:.18,mist:1,wet:1.12,windK:.75},
mountain:{fog:0xb8c4dc,thick:.2,canopy:1,ground:0x5a6070,tint:0xd4e2ff,tintK:.24,mist:.45,wet:.6,windK:1.35},
rocky:{fog:0xd8c0a0,thick:.1,canopy:1,ground:0x7a6248,tint:0xf2d8b0,tintK:.18,mist:.2,wet:.55,windK:1.1},
plain:{fog:0xd8e4a8,thick:.05,canopy:1,ground:0x6a7a3a,tint:0xfff2c0,tintK:.16,mist:.35,wet:.85,windK:1.05},
jungle:{fog:0x5d8a68,thick:.24,canopy:.8,ground:0x33502e,tint:0xb8e0a0,tintK:.26,mist:.6,wet:1.05,windK:.5},
forest:{fog:0x86b088,thick:.14,canopy:.9,ground:0x40603a,tint:0xd8f0b8,tintK:.2,mist:.5,wet:.95,windK:.65},
clearing:{fog:0xcfe4b0,thick:.06,canopy:.97,ground:0x5a7a3e,tint:0xfff6cc,tintK:.15,mist:.4,wet:.9,windK:.9},
cave:{fog:0x020304,thick:1,canopy:.1,ground:0x2a2622,tint:0xffc890,tintK:0,mist:0,wet:.7,windK:.15},
canyon:{fog:0xe0a878,thick:.16,canopy:1,ground:0x8a5638,tint:0xffc490,tintK:.28,mist:.15,wet:.5,windK:1.15},
fernwood:{fog:0x6da878,thick:.26,canopy:.82,ground:0x2e5234,tint:0xa8e8b0,tintK:.26,mist:.7,wet:1.08,windK:.5},
reef:{fog:0xa8dcd8,thick:.08,canopy:1,ground:0x7a8a6a,tint:0xc8f4ec,tintK:.18,mist:.4,wet:.85,windK:1.2}};
// vulcao nao e bioma do world.js: e overlay por proximidade
// (volcanoK) sobre o bioma de baixo — cinza quente, ar seco e abafado.
export const VOLCANO_MOOD={fog:0x9a8a7c,thick:.34,canopy:.96,ground:0x4a3c34,
tint:0xffb088,tintK:.3,mist:.1,wet:.35,windK:.85};
export const biomeMood=b=>BIOME_MOOD[b]||BIOME_MOOD.forest;
// humor efetivo no ponto: bioma + overlay vulcanico (0..1). Puro:
// atmosphere.js interpola o resultado no tempo (transicao suave).
export function moodAt(biome,volc=0){const m=biomeMood(biome),
k=Math.max(0,Math.min(1,volc));if(k<=0)return m;const v=VOLCANO_MOOD,
n=f=>m[f]+(v[f]-m[f])*k;
return{fog:mixHex(m.fog,v.fog,k),thick:n('thick'),canopy:n('canopy'),
ground:mixHex(m.ground,v.ground,k),tint:mixHex(m.tint,v.tint,k),
tintK:n('tintK'),mist:n('mist'),wet:n('wet'),windK:n('windK')}}
// 2.0 — rajada de vento (visual, local): soma de senos lentos gera
// frentes que atravessam a mata; 0 = calmaria, ~1 = rajada cheia.
// gustiness vem do clima (weather.js); wind é a média oficial.
export function gustAt(t,wind=.25,gustiness=.4){
const wave=.5+.5*Math.sin(t*.43+Math.sin(t*.17)*2.1)*Math.sin(t*.29+1.7);
const front=Math.pow(wave,2.2);
return Math.min(1.4,wind*(.55+gustiness*1.5*front))}
export function solidTint(kind,biome,tint=0){const b=BIOME_TINT[biome]||[1,1,1];
const v=((tint*7)%1),w=((tint*13)%1),rock=kind=='rock'||kind=='rock2'||kind=='spire';
const base=kind=='bones'||kind=='nest'?[.96+v*.1,.93+tint*.08,.86+w*.1]
:rock?[.82+v*.45,.8+tint*.32,.78+w*.36]:[.74+v*.5,.86+tint*.34,.68+w*.42];
return[base[0]*b[0],base[1]*b[1],base[2]*b[2]]}
// escala não uniforme + inclinação leve: mesma árvore, silhuetas distintas.
// Pedra/tronco caído/osso/ninho não inclinam (ficariam enterrados/flutuando).
export function solidShape(kind,tint=0){const a=((tint*5)%1),b=((tint*11)%1);
const flat=kind=='fallen'||kind=='bones'||kind=='nest';
return{w:.82+a*.42,h:.84+b*.48,lean:flat?0:(a-.5)*.07}}
// água: raso turquesa translúcido, fundo azul, pântano turvo, espuma branca
export const WATER={shallow:0x2fd4c4,mid:0x1595b8,deep:0x0b4f86,swamp:0x4a6428,
foam:0xffffff,alphaShallow:.5,alphaDeep:.94};
// Cinema item 1 — chão procedural: o terreno deixa de ser cor chapada.
// Cada vértice carrega pesos [lama, musgo, terra seca, pedra] calculados
// aqui (puro/testável) por bioma, altura, inclinação, proximidade da água
// e trilha; o shader em scenery.js mistura as cores com ruído em canvas
// (manchas grandes + grão fino), sem arquivo externo e sem ruído sujo:
// os pesos são tetos, o ruído decide onde cada material aparece.
// Tarefa 2: lama/areia molhada dessaturadas (sat .48/.53/.50 -> .36/.33/.31)
// com o mesmo brilho — terra nao compete mais em laranja com o jogador.
export const GROUND={mud:0x5c4a3a,mudDark:0x41362c,moss:0x4c8a3e,
stone:0x8d8a80,stoneWarm:0xa08a72,wetSand:0xa89478};
const clamp01=v=>v<0?0:v>1?1:v;
// nearWater: 0 longe, 1 na margem/submerso; ny: normal.y (1 = plano);
// noise: 0..1 determinístico do lugar (manchas), trail: 0/1
export function groundMix(biome,{h=5,ny=1,nearWater=0,trail=0,noise=.5}={}){
 let mud=0,moss=0,dirt=0,stone=0;const nw=clamp01(nearWater);
 if(biome=='swamp'){mud=.82;moss=.42;dirt=.12}
 else if(biome=='river'){mud=.22+nw*.72;moss=.4;dirt=.32}
 else if(biome=='jungle'){mud=.1+nw*.6;moss=.52;dirt=.34}
 else if(biome=='forest'){mud=nw*.55;moss=.48;dirt=.48}
 else if(biome=='clearing'){mud=nw*.5;moss=.22;dirt=.46}
 else if(biome=='plain'){mud=nw*.5;moss=.2;dirt=.68}
 else if(biome=='beach'){mud=nw*.55;dirt=.3;stone=.08}
 else if(biome=='mountain'){moss=.4;dirt=.24;stone=.42}
 else if(biome=='rocky'){moss=.14;dirt=.42;stone=.5}
 else if(biome=='cave'){mud=.22;dirt=.3;stone=.85}
 else if(biome=='canyon'){mud=.06;moss=.05;dirt=.55;stone=.6}
 else if(biome=='fernwood'){mud=.14+nw*.6;moss=.62;dirt=.3}
 else if(biome=='reef'){mud=nw*.5;dirt=.34;stone=.1}
 else if(biome=='sea'){mud=.7;moss=.2}
 // margem molhada sempre vira lama/areia molhada, mesmo fora do bioma rio
 mud=Math.max(mud,nw*nw*(biome=='beach'?.5:.9));
 // encosta expõe pedra e perde musgo/terra (musgo fica em degrau da serra)
 const slope=clamp01((.86-ny)/.34);
 stone=Math.max(stone,slope*.92);
 moss*=1-slope*.55;dirt*=1-slope*.6;mud*=1-slope*.75;
 if(biome=='mountain'&&ny>.5&&ny<.88)moss=Math.max(moss,.5*(1-slope*.4));
 // neve/pedra clara do topo: sem lama nem musgo
 if(h>78){const t=clamp01((h-78)/26);mud*=1-t;moss*=1-t;dirt*=1-t;stone=Math.max(stone,t*.7)}
 // manchas do lugar modulam sem apagar a identidade do bioma
 const m=.72+noise*.5;moss*=m;dirt*=m;
 // trilha é terra batida: terra cheia, um pouco de lama p/ molhar na chuva
 if(trail){dirt=1;mud=Math.max(mud,.3);moss*=.15;stone*=.3}
 return[clamp01(mud),clamp01(moss),clamp01(dirt),clamp01(stone)]}
// Cinema item 2 — normais procedurais e pegadas. Escala do mapa de normais
// por qualidade (0 no Baixo: nem amostra) e pool de pegadas (capacidade e
// vida em segundos): barato no celular, some com o tempo.
export const NORMAL_SCALE={low:0,med:.55,high:.9};
export const PRINT={cap:{low:70,med:130,high:200},life:{low:8,med:12,high:16}};
// força da pegada 0..1: lama/areia molhada marca forte, grama seca quase
// nada, pedra seca nada, água funda não mostra pegada.
export function printStrength(biome,{depth=0,wet=0,trail=0}={}){
 if(depth>=.5)return 0;
 let s=0;
 if(biome=='swamp')s=.95;
 else if(biome=='river')s=.8;
 else if(biome=='beach')s=.75;
 else if(biome=='jungle'||biome=='forest')s=.3+wet*.45;
 else if(biome=='plain'||biome=='clearing')s=.18+wet*.55;
 else if(biome=='mountain'||biome=='rocky')s=wet*.25;
 if(trail)s=Math.max(s,.5+wet*.4);
 if(depth>.02)s=Math.max(s,.9); // lama rasa / areia submersa
 return clamp01(s)}
// Cinema item 3 — rugosidade por superfície (0 = espelho, 1 = fosco).
// Lama molhada/água/pele úmida brilham; pedra seca/tronco/poeira foscos;
// garra/dente com brilho leve. Sem deixar tudo plástico: o seco fica
// fosco de verdade e o brilho vem do molhado (chuva, margem, mergulho).
export const SURFACE={groundDry:.95,groundWet:.34,mud:.3,wetSand:.42,water:.08,
bark:.92,leaf:.85,rockDry:.9,rockWet:.48,bone:.78,
dinoBody:.62,dinoLight:.7,dinoAccent:.5,claw:.26,eye:.1};
const ROUGH_DRY={ground:SURFACE.groundDry,mud:.55,wetSand:.7,bark:SURFACE.bark,
leaf:SURFACE.leaf,rock:SURFACE.rockDry,bone:SURFACE.bone,body:SURFACE.dinoBody,
light:SURFACE.dinoLight,accent:SURFACE.dinoAccent,black:SURFACE.claw,water:SURFACE.water};
const ROUGH_WET={ground:SURFACE.groundWet,mud:SURFACE.mud,wetSand:SURFACE.wetSand,
bark:.55,leaf:.5,rock:SURFACE.rockWet,bone:.55,body:.38,light:.45,
accent:.36,black:.16,water:SURFACE.water};
export function roughnessFor(role,wet=0){
 const dry=ROUGH_DRY[role]??0.9,wetR=ROUGH_WET[role]??0.5;
 return dry+(wetR-dry)*clamp01(wet)}
// Phong (dinossauros): expoente especular a partir da rugosidade e
// intensidade do brilho por papel/molhado (cor especular em cinza).
export const shininessFor=r=>Math.max(2,Math.min(160,Math.round(2/Math.pow(r,4)-2)));
const SPEC_DRY={body:.13,light:.1,accent:.26,black:.85};
const SPEC_WET={body:.42,light:.32,accent:.48,black:1};
export function specFor(role,wet=0){
 const dry=SPEC_DRY[role]??0.15,wetS=SPEC_WET[role]??0.4;
 return dry+(wetS-dry)*clamp01(wet)}
// Cinema item 4 — oclusão de ambiente barata (sem SSAO/pós-processamento:
// não há pipeline de pós no jogo e um passe de tela cheia + profundidade
// custaria mais que todo o resto no celular; contato se resolve com
// decalque instanciado + AO de vértice assado, custo ~zero por quadro).
// r = raio do decalque de contato (× escala do sólido), rz = achatamento
// do elipse (tronco caído/ossada são compridos), s = força 0..1.
export const AO_KIND={tall:{r:3.4,s:.5},tall2:{r:3.2,s:.5},ancient:{r:5.2,s:.55},
small:{r:2.2,s:.46},palm:{r:1.6,s:.38},araucaria:{r:2.6,s:.48},swamp:{r:2.8,s:.55},
dead:{r:1.5,s:.35},fallen:{r:3.6,s:.5,rz:.38},cycad:{r:1.9,s:.44},
rock:{r:2.6,s:.55},rock2:{r:1.5,s:.5},spire:{r:2.8,s:.52},
bones:{r:3.6,s:.42,rz:.55},nest:{r:2.4,s:.45,rz:.95},bush:{r:1.1,s:.4}};
export function aoFor(kind,scale=1){const a=AO_KIND[kind]||{r:1.6,s:.4};
return{r:a.r*scale,rz:a.rz??1,strength:a.s}}
// decalques por qualidade: Baixo mantém o mínimo que ancora a cena
// (lá não há shadow map, o contato é quem segura o objeto no chão)
export const AO_QUALITY={low:{cap:240,reach:46,strength:.85},
med:{cap:520,reach:80,strength:1},high:{cap:900,reach:115,strength:1.05}};
// AO de vértice do terreno: vale/fenda (vizinhos mais altos) escurece,
// topo/plano não; piso p/ não virar buraco preto
export function terrainAO(h,avg){
return Math.max(.55,Math.min(1,1-Math.max(0,avg-h)*.045))}
// AO de vértice da vegetação/pedra: base encostada no chão e face virada
// para baixo escurecem; topo e face para cima ficam limpos
export function vertexAO(y,ny,aoH=2.2){
const t=clamp01(y/aoH),g=.68+.32*(t*t*(3-2*t));
return g*(.8+.2*clamp01((ny+.7)/1.2))}
// contato do dinossauro: no chão firme e escuro; pulando, espalha e some
export function contactAO(air){const a=Math.max(0,air);
return{opacity:.8/(1+a*1.15),spread:1+Math.min(a,2.5)*.3}}
// Cinema item 5 — céu "HDRI" procedural de fim de tarde (sem arquivo
// externo): gradiente dourado + sol + nuvens no shader (atmosphere.js) e
// o mesmo gradiente pintado num canvas equirretangular pequeno que vira
// envMap leve (chão/vegetação/pedra) + cores do hemisfério. Respeita o
// ciclo inteiro: o fim de tarde é o momento de ouro, não uma trava.
// skyEnv aplica nuvem/chuva sobre skyAt e devolve também sol e força do
// ambiente; tudo puro/testável, repintado só quando o horário muda.
export const ENV_INTENSITY={low:.16,med:.28,high:.36};
export function goldenAt(time){const t=((time%1)+1)%1;
const d=Math.min(Math.abs(t-.715),Math.abs(t-.285));
return clamp01(1-d/.075)}
export function skyEnv(time,cloud=0,rain=0){
const t=((time%1)+1)%1,elev=Math.sin((t-.25)*6.2832);
const day=clamp01((elev+.08)/.35),dayS=day*day*(3-2*day);
const dusk=clamp01(1-Math.abs(elev)/.33)*(elev>-.18?1:0);
const c=skyAt(t),grey=0x9aa8b4,dark=1-rain*.22;
const adj=(hex,k)=>{const m=mixHex(hex,grey,cloud*k*dayS);
const r=Math.round((m>>16&255)*dark),g=Math.round((m>>8&255)*dark),b=Math.round((m&255)*dark);
return(r<<16)|(g<<8)|b};
const moon=elev<-.05;
return{zen:adj(c.zen,.65),mid:adj(c.mid,.68),hor:adj(c.hor,.7),
ground:adj(c.ground,.35),
sun:moon?0x8fa8d8:mixHex(0xfff0d0,0xf59a52,Math.max(dusk*.85,goldenAt(t)*.55)),
sunI:moon?.3*clamp01(-elev*3):dayS*(1-cloud*.8),
hemiSky:mixHex(adj(c.zen,.65),adj(c.hor,.7),.4),
golden:goldenAt(t)*(1-cloud*.75),day:dayS,dusk,moon}}
// paradas do gradiente equirretangular (v: 0 topo/zênite, .5 horizonte,
// 1 chão) p/ pintar o canvas do envMap — mesma paleta do céu visível
export function envStops(time,cloud=0,rain=0){const e=skyEnv(time,cloud,rain);
return[[0,e.zen],[.3,e.mid],[.47,e.hor],[.53,e.ground],[1,e.ground]]}
// Cinema item 6 — sombras suaves calibradas (PCFSoft já existia; o raio
// de blur do three não atua no PCFSoft, a borda suave vem do kernel dele
// + texel pequeno). Mapa/alcance/bias por qualidade: alcance menor que o
// antigo (±34/±48 m) = texel menor = borda menos serrilhada sem mapa
// maior; normalBias menor que os 0,16 antigos = sombra encostada no pé
// do tronco/dino (sem "flutuar"), com a faixa de profundidade apertada
// na atmosphere.js p/ não voltar a acne. Baixo segue sem shadow map
// (o contato do item 4 ancora a cena lá).
export const SHADOW={low:{map:0,extent:0,bias:0,normalBias:0},
med:{map:1024,extent:30,bias:-.0002,normalBias:.06},
high:{map:2048,extent:44,bias:-.00015,normalBias:.045}};
export const shadowTexel=q=>q&&q.map?2*q.extent/q.map:0;
// Cinema item 7 — reflexo planar BARATO e honesto (sem Reflector: o
// exemplo do three nao esta no CDN core e um plano de reflexao proprio
// renderizaria a cena 2x — inviavel a 30 fps no celular, mesmo no Alto
// em resolucao baixa). O que entra: (1) reflexo REAL do ceu procedural
// (envMap do item 5 amostrado na direcao refletida, distorcido pela
// ondulacao) com fresnel forte; (2) reflexo FALSO de silhuetas: borroes
// verticais escuros instanciados na agua sob arvores/pedras/marcos da
// margem, esticados p/ dentro do lago e tremendo com a ondulacao;
// (3) borrao do proprio dinossauro quando ele esta na agua, esticado
// p/ a camera. Poca da chuva ganha o mesmo ceu + brilho do sol.
// Baixo: so (1) mais fraco, sem borroes (agua atual melhorada).
export const REFLECT={low:{env:.55,streaks:0,reach:0,strength:.7},
med:{env:.85,streaks:140,reach:95,strength:1},
high:{env:1,streaks:260,reach:135,strength:1.12}};
// fresnel da agua (espelho do shader): rasante reflete, de cima ve o fundo
export function waterFresnel(viewDot){const d=clamp01(viewDot);
return .04+.96*Math.pow(1-d,5)}
// quanto do reflexo entra: fundo/pantano/turbidez abafam, raso mostra areia
export function reflectMix(viewDot,depth=2,turb=0,quality='med'){
const q=REFLECT[quality]||REFLECT.med;
const deep=.3+.7*clamp01(depth/.8);
return clamp01(waterFresnel(viewDot)*q.env*deep*(1-clamp01(turb)*.72))}
// borrao de silhueta por tipo de solido da margem (comprimento/largura
// em metros x escala, forca e cor base escura da copa/pedra/cristal)
export const STREAK_KIND={tall:{len:13,wid:3.4,s:.5,col:0x1d4020},
tall2:{len:12,wid:3.2,s:.5,col:0x1d4020},ancient:{len:17,wid:5,s:.55,col:0x24401e},
small:{len:8,wid:2.6,s:.44,col:0x2a4a22},palm:{len:10,wid:2.2,s:.4,col:0x2a5526},
araucaria:{len:12,wid:2.8,s:.46,col:0x1e4028},swamp:{len:10,wid:3,s:.5,col:0x24381c},
dead:{len:7,wid:1.4,s:.34,col:0x3a2c1e},fallen:{len:6,wid:2,s:.36,col:0x33261a},
cycad:{len:5,wid:2.2,s:.4,col:0x2a5526},rock:{len:7,wid:3,s:.42,col:0x3c3a34},
rock2:{len:5,wid:2.2,s:.38,col:0x3c3a34},spire:{len:11,wid:2.4,s:.44,col:0x4a463c},
bones:{len:6,wid:2.6,s:.34,col:0x554a38},nest:{len:5,wid:2.4,s:.32,col:0x3a301e},
crystal:{len:9,wid:2,s:.4,col:0x1e5a58}};
export function streakFor(kind,scale=1){const a=STREAK_KIND[kind]||STREAK_KIND.small;
return{len:a.len*Math.min(1.6,Math.max(.5,scale)),wid:a.wid*Math.min(1.6,Math.max(.5,scale)),
strength:a.s,col:a.col}}
// Cinema item 8 — dispersao de luz falsa (SSS): translucidez barata no
// contraluz. Folha e parte fina do dino (crista do para, placas do
// stego) acendem por dentro quando a camera olha p/ o sol atraves
// delas: emissivo calculado por angulo vista x sol + borda fina
// (fresnel invertido), sem passe extra nem material novo. Corpo grosso
// quase nao transluz (nao vira lampada); olho/garra nada.
export const SSS={low:{leaf:.45,dino:.4},med:{leaf:.85,dino:.8},high:{leaf:1.15,dino:1.05}};
// forca do destaque (accent) por especie: crista/placas finas transluzem,
// chifre/garra de destaque nao. Indice = pose.js SPECIES.
export const SSS_ACCENT=[.45,1,.5,.3,.95,.3];
export function sssFor(k,role){
if(role=='black')return 0;
if(role=='accent')return SSS_ACCENT[k]??0.4;
if(role=='light')return .32; // barriga/garganta fina
return .16} // corpo: so um respiro de luz na borda
// contraluz: cosViewSun = dot(dir p/ camera, -dir do sol); 1 = olhando
// direto p/ o sol atraves da folha, <=0 = sol atras da camera (sem SSS)
export function translucency(cosViewSun,thin=1){
const c=clamp01(cosViewSun);return c*c*c*clamp01(thin)}
// Cinema item 9 — particulas com peso e ambiente vivo (pool existente,
// teto por qualidade): poeira/terra a cada pisada conforme especie,
// crescimento e velocidade; respingo de lama correndo em lama/margem;
// folhas caindo perto de arvores e polen/esporos flutuando na luz.
// Nada tapa o caminho: emissao em anel ao redor, alfa baixo no polen.
export const PARTICLES={low:{cap:240,rate:.45,pollen:2,leaf:1.5},
med:{cap:480,rate:.75,pollen:5,leaf:4},high:{cap:900,rate:1,pollen:9,leaf:7}};
// superficie da pisada: agua rasa respinga, lama/margem espirra lama,
// resto levanta poeira (chuva molha o chao e vira lama leve)
export function stepSurface({depth=0,biome='',wet=0}={}){
if(depth>.08)return'splash';
if(depth>.01||biome=='swamp'||biome=='river'||wet>.55)return'mud';
return'dust'}
// tamanho da rajada da pisada: peso (comprimento x crescimento) e
// velocidade mandam; filhote andando quase nao levanta nada, gigante
// correndo levanta nuvem — com teto p/ nao tapar o dinossauro
export function stepBurst({len=3,growth=.6,speed=2,run=false,surface='dust'}={}){
const weight=Math.max(.25,len*growth);
const base=(run?4.5:2.2)+weight*.55+Math.max(0,speed-2)*.7;
const count=Math.round(Math.min(run?16:10,base)*(surface=='splash'?1.15:1));
return{type:surface,count,scale:Math.min(2.2,.45+weight*.16+(run?.25:0))}}
// polen so com luz e fora de caverna/praia/serra; folha so com arvore perto
export function ambientRates({biome='',day=0,nearTree=false,wind=.25}={},
quality='med'){const q=PARTICLES[quality]||PARTICLES.med;
const pollen=day>.35&&['clearing','forest','jungle','river','plain'].includes(biome)
?q.pollen*(0.4+day*.6):0;
const leaf=nearTree&&['forest','jungle','swamp','river','clearing'].includes(biome)
?q.leaf*(0.5+Math.min(1,wind)):0;
return{pollen,leaf}}
// Cinema item 10 — luz volumétrica FALSA: raios de sol atravessando a
// copa e a névoa sem pós-processamento. Planos aditivos suaves alinhados
// à direção do sol, ancorados em árvores reais (atmosphere.js), com
// bordas e base desvanecidas no shader para nunca tapar caminho nem
// dinossauro. Forte na hora de ouro, fraco ao meio-dia, some com
// nublado/chuva/noite/caverna. Baixo desligado (custo zero lá).
export const BEAMS={low:{count:0,strength:0,reach:0},
med:{count:7,strength:.8,reach:42},high:{count:11,strength:1,reach:52}};
const BEAM_BIOME={jungle:1,forest:.9,swamp:.75,river:.55,clearing:.35,
plain:.25,mountain:.3,rocky:.25,beach:.15,cave:0,sea:0};
// força 0..~1.1 do feixe: horário (dourado manda), clima e bioma
export function beamStrength({time=.5,cloud=0,rain=0,biome='forest',
quality='med',cave=0}={}){
const q=BEAMS[quality]||BEAMS.med;if(!q.count||cave>.5)return 0;
const env=skyEnv(time,cloud,rain);if(env.moon||env.day<.12)return 0;
const hour=.32+.95*env.golden+.35*env.dusk;
const sky=Math.pow(1-clamp01(cloud),1.6)*Math.pow(1-clamp01(rain),1.5);
return Math.min(1.1,env.day*hour*sky*(BEAM_BIOME[biome]??0)*q.strength*(1-cave))}
// alfa final do plano (aditivo): teto baixo de propósito — feixe é luz
// no ar, não parede; vários planos se somam no contraluz, então nem no
// melhor caso um plano passa de ~0,03 (medido em captura, item 10:
// 0,04+ ainda virava coluna sólida no contraluz da mata)
export const beamAlpha=s=>Math.min(.03,Math.max(0,s)*.03);
// Cinema item 11 — desfoque de movimento BARATO e sutil (sem passe de
// pos-processamento: afterimage/blur de tela cheia custaria um render
// target + passe extra e enjoa em terceira pessoa). O que entra:
// particulas alongadas na direcao do movimento (poeira/lama/respingo
// viram riscos atras das pernas/cauda), FOV que abre proporcional a
// velocidade (antes era liga/desliga 58->63), vinheta radial de
// velocidade nas bordas e, so no Alto, blur de borda via
// backdrop-filter mascarado (centro sempre nitido). Some parado e
// andando devagar; teto por qualidade. NAO e motion blur real: o
// cenario e o corpo do dinossauro nao borram — e sensacao de peso.
export const MOTION={low:{cap:.4,blur:0},med:{cap:.75,blur:0},
high:{cap:1,blur:3}};
// fator 0..1: velocidade relativa ao maximo correndo da especie;
// andar (sem correr) nunca passa de um respiro
export function motionFactor({speed=0,max=10,run=false,quality='med'}={}){
const q=MOTION[quality]||MOTION.med;
const rel=max>0?speed/max:0;
const t=clamp01((rel-.42)/.58),smooth=t*t*(3-2*t);
return Math.min(q.cap,smooth*(run?1:.25))}
export const fovFor=m=>58+5*clamp01(m);
export const speedVignette=m=>.34*clamp01(m);
// Cinema item 12 — correcao de cor cinematografica calibrada, sem
// passe de pos-processamento: exposicao do ACES existente varia com o
// horario (meio-dia contido p/ nao estourar a pele/areia, fim de tarde
// quente, noite levantada p/ continuar legivel), saturacao/contraste
// leves via filtro CSS no canvas (so Medio/Alto; Baixo sem filtro, a
// paleta viva das fases anteriores ja e a base), vinheta radial
// calibrada (mais fechada de dia, aberta a noite p/ nao esmagar) e
// calor extra no sol/hemisferio na hora de ouro (atmosphere.js).
export const GRADE={low:{sat:1.07,con:1.02},med:{sat:1.07,con:1.02}, // 2.5.2 cor igual p/ todos
high:{sat:1.07,con:1.02}}; // 2.5.4 Alto tambem: mesma tela p/ todos
// crepúsculo: sol rasante (elevação perto de 0) quase não ilumina o chão
// pelo difuso — é o momento mais escuro do jogo, mais que a noite com lua.
// twilightAt mede esse vale p/ exposição/hemisfério compensarem (tarefa 1).
export function twilightAt(time){
const elev=Math.sin((((time%1)+1)%1-.25)*6.2832);
return elev<=-.08?0:clamp01((.2-elev)/.25)}
export function gradeAt({time=.5,cloud=0,rain=0,quality='med',cave=0}={}){
const env=skyEnv(time,cloud,rain),q=GRADE[quality]||GRADE.med;
const night=env.moon?clamp01(-Math.sin((time-.25)*6.2832)*2.2):0;
let exposure=1.04+env.golden*.05+env.dusk*.05+twilightAt(time)*.3+night*.28
+clamp01(cloud)*.09+clamp01(rain)*.11;
if(cave>.5)exposure=1.14;
const saturation=q.sat*(1+env.golden*.045-night*.05-clamp01(rain)*.04);
const contrast=q.con*(1-night*.03);
const vignette=cave>.5?.42:.3+env.golden*.05-night*.09;
return{exposure:+exposure.toFixed(3),saturation:+saturation.toFixed(3),
contrast:+contrast.toFixed(3),vignette:+vignette.toFixed(3),
warm:env.golden,night}}
