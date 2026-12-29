// Mundo determinístico, sem DOM (testável no Node).
// Só usa + - * / , Math.sqrt, Math.floor e Math.imul: o resultado é idêntico no Android e no iPhone.
// Não usar Math.sin/cos/pow/hypot/random aqui.
// 1.10.0: mapa de 1,84 km (era 1,6 km), mesma seed, geografia nova nas bordas
export const SEED=20261,HALF=920,CELL=2,N=HALF*2/CELL+1;
// profundidade minima p/ o plesiossauro nadar: abaixo disso e margem/terra
// e ele nao entra (nem arrastando). O vau das trilhas tem 0,45 m e as
// selas entre celulas do canal caem a ~0,3 m na profundidade continua
// (nivel da celula vizinha x terreno interpolado): 0,25 m atravessa a
// rede inteira sem deixar sair p/ a margem seca.
export const SWIM_MIN=.25;
export const BIOMES={sea:'Mar',beach:'Praia',swamp:'Pântano Afogado',river:'Margens e águas',mountain:'Serra da Bruma',rocky:'Pedreiras do Leste',plain:'Planície dos Gigantes',jungle:'Mata Fechada',forest:'Floresta',clearing:'Clareira',cave:'Caverna',canyon:'Cânion Vermelho',fernwood:'Samambaias Gigantes',reef:'Recife Azul'};
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t,len=(x,z)=>Math.sqrt(x*x+z*z);
export function hash(a,b,c=0){let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function noise(s,x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=smooth(x-ix),fz=smooth(z-iz);
return mix(mix(hash(ix,iz,s),hash(ix+1,iz,s),fx),mix(hash(ix,iz+1,s),hash(ix+1,iz+1,s),fx),fz)}
const fbm=(s,x,z,o=3)=>{let v=0,a=.5,t=0;for(let i=0;i<o;i++){v+=noise(s+i,x,z)*a;t+=a;a*=.5;x*=2.03;z*=2.03}return v/t};
const region=(x,z,cx,cz,r)=>smooth(1-len(x-cx,z-cz)/r);

export const LAKES=[{n:'Lago Espelho',x:78,z:68,r:52,level:4,depth:7},{n:'Lago Alto',x:-180,z:-150,r:26,level:38,depth:5},{n:'Poço das Samambaias',x:-170,z:250,r:22,level:6,depth:3},{n:'Lagoa das Garças',x:470,z:60,r:38,level:7,depth:4},{n:'Lagoa do Vulcão',x:-370,z:300,r:14,level:48,depth:4},{n:'Lago do Planalto',x:620,z:500,r:30,level:24.5,depth:4},{n:'Lago do Cânion',x:590,z:-250,r:20,level:20,depth:3.5},{n:'Lago da Cratera',x:-640,z:-430,r:34,level:30,depth:6}];
// pontos: x, z, nível da água, meia largura
// Rede de agua navegavel (plesiossauro): Lago Alto -> queda -> Lago
// Espelho -> rio do sul/pantano -> mar; tributario do Poco das
// Samambaias desagua nesse rio; rio das Garcas liga a Lagoa das Garcas
// ao Espelho; corrego do Vulcao desce da Lagoa do Vulcao ao Poco; rio
// do oeste desagua no mar. As fozes avancam mar adentro: parar na linha
// da praia deixava um banco de areia raso (<0,35 m) fechando a boca e
// isolando rio e mar em componentes separados (medido em 3 seeds).
export const RIVERS=[
// queda em degraus: o salto unico 37->17 fazia o nivel cair ~2,5 m por
// celula e a profundidade continua sumia na fronteira (parede invisivel
// p/ quem nada); degraus de ~7 m mantem o corredor continuo
[[-180,-150,38,4],[-152,-130,37,4],[-149,-128,31,4.5],[-145,-124,24,5],[-140,-120,17,5],[-96,-98,12,5],[-36,-76,8,6],[24,-34,5,6],[58,30,4,7]],
[[105,95,4,7],[150,140,2.6,8],[200,200,1.4,9],[252,288,1.2,10],[310,362,.3,11],[380,460,0,15],[470,570,0,18],[545,655,0,20]],
[[-236,-160,46,2.5],[-292,-66,15,3],[-304,40,8,4],[-366,92,4,5],[-440,122,1,6],[-540,150,0,9],[-700,190,0,12],[-795,218,0,14]],
// tributario do Poco: niveis rebaixados (era 9->2,6, acima do terreno da
// planicie e acima do Poco, nivel 6): agora desce do Poco ao rio do sul
[[-170,250,6,4],[-118,244,5.6,3.5],[-60,235,5.2,3.5],[14,240,4.6,3.5],[84,198,4.2,3.5],[152,142,2.6,3.5]],
// rio das Garcas: da lagoa (nivel 7) ao Lago Espelho (nivel 4), meandrando
// pela mata do leste; o terreno fica 1-4 m acima do nivel (vale inciso)
[[470,60,7,6],[405,84,6.2,5],[335,52,5.6,5],[262,82,5.1,5],[192,58,4.7,5],[128,72,4.3,6],[92,66,4,7]],
// corrego do Vulcao: sai da lagoa da cratera (48) por uma ravina e desce
// ao Poco das Samambaias (6), como a queda do Lago Alto
[[-370,300,48,3.5],[-332,293,46,3],[-292,283,42,3.5],[-252,271,27,4],[-218,261,10,4.5],[-194,256,6.8,5.5],[-178,252,6.3,6],[-170,250,6,6]],
// rio do Planalto: do Lago do Planalto (24,5) ao mar do sudeste, em degraus
[[620,500,24.5,4],[655,565,20,4.5],[695,640,13,5],[735,725,6,6],[752,752,2.5,7],[772,782,0,10],[830,835,0,13]],
// rio do Canion: corta o Canion Vermelho e desagua no mar do leste
[[590,-250,20,5],[655,-282,15,7],[725,-315,9,8],[805,-350,3,9],[895,-388,0,13]],
// corrego do Veu: sai do Lago da Cratera (30), cai na Cachoeira do Veu
// e desagua no mar do noroeste
[[-640,-430,30,4],[-688,-398,24,4],[-725,-368,15,5],[-770,-328,7,6],[-830,-288,2,8],[-905,-252,0,12]]];
export const TRAILS=[
[[4,-20],[-10,-45],[-32,-76],[-70,-130],[-110,-175],[-150,-190]],
[[4,-20],[60,-40],[140,-70],[215,-130],[246,-146]],
[[4,-20],[-40,30],[-90,90],[-170,120],[-304,45],[-370,30]],
[[4,-20],[10,60],[30,150],[84,198],[170,215],[230,230]],
[[140,-70],[260,10],[360,50],[428,62]],
[[-170,120],[-260,220],[-290,270],[-332,296]],
[[30,150],[60,300],[100,420],[120,520]],
// trilhas novas (1.10.0): pontes de terra ate os lugares da borda
[[430,380],[520,460],[600,520],[640,560]],
[[430,150],[520,-60],[580,-200],[640,-270],[700,-300]],
[[-330,-80],[-450,-260],[-540,-360],[-600,-405],[-640,-430]],
[[-60,448],[-90,580],[-115,690],[-140,780]],
[[-480,-60],[-500,220],[-540,360],[-600,425],[-655,465]],
[[200,-400],[160,-560],[110,-680],[85,-770],[150,-765]]];
// boca (x,z), direção unitária para dentro, comprimento e meia largura
export const CAVES=[{n:'Gruta das Pedreiras',x:250,z:-148,dx:.8,dz:-.6,len:42,w:7},{n:'Fenda da Serra',x:-150,z:-196,dx:-.8,dz:-.6,len:36,w:6.5},{n:'Gruta do Véu',x:-652,z:-348,dx:-.55,dz:-.83,len:38,w:6}];
export const CLEARINGS=[[4,-20,30],[-200,60,24],[-90,190,28],[-60,-190,22],[150,-20,30],[-330,-80,20],[430,150,46],[90,450,34],[-480,-60,30],[690,600,42],[-140,790,40],[85,-785,30],[700,-255,36]];
export const LANDMARKS=[
{n:'Clareira do Ninho',x:4,z:-20},{n:'Lago Espelho',x:78,z:68},{n:'Queda da Bruma',x:-140,z:-120},{n:'Pico da Serra',x:-250,z:-220},
{n:'Gruta das Pedreiras',x:250,z:-148},{n:'Fenda da Serra',x:-150,z:-196},{n:'Árvore Anciã',x:-200,z:60},{n:'Coração do Pântano',x:232,z:232},
{n:'Penhascos do Norte',x:200,z:-400},{n:'Praia Longa',x:-60,z:448},
{n:'Lagoa das Garças',x:424,z:62},{n:'Campo das Flores',x:430,z:150},{n:'Vulcão Adormecido',x:-336,z:292},
{n:'Terras do Sul',x:90,z:450},{n:'Costa do Poente',x:-480,z:-60},
{n:'Planalto das Samambaias',x:690,z:600},{n:'Cânion Vermelho',x:700,z:-255},
{n:'Cratera do Véu',x:-612,z:-402},{n:'Cachoeira do Véu',x:-725,z:-368},
{n:'Gruta do Véu',x:-652,z:-348},{n:'Praia dos Ossos',x:-140,z:790},
{n:'Recife Azul',x:-578,z:412},{n:'Ilhotas Gêmeas',x:90,z:-785}];
export const SOLID_KINDS=['tall','tall2','ancient','small','palm','araucaria','swamp','dead','fallen','cycad','rock','rock2','spire'];
export const PROP_KINDS=['bones','nest'];
export const PLANT_KINDS=['fern','grass','bush','broad','reeds','lily','roots','litter','twigs','pebbles','shore','flower','mushroom','sprout'];

// altura da água num vértice da malha (passo s). Vértice seco usa o menor nível
// vizinho: o valor não depende do quadrado, então não abre fresta entre eles.
export function waterY(WL,n,i,j,s){if(WL[j*n+i]>-50)return WL[j*n+i];let y=1e9;
for(let b=-s;b<=s;b+=s)for(let a=-s;a<=s;a+=s){const x=i+a,z=j+b;if(x>=0&&z>=0&&x<n&&z<n&&WL[z*n+x]>-50)y=Math.min(y,WL[z*n+x])}
return y<1e9?y:-99}
// quads da lamina d'agua num bloco (i0,j0,sz celulas): bloco de 4 m fundo
// (>0,4 m nos 9 pontos) e de nivel uniforme vira 1 quad; a faixa de margem
// vira subquads de 2 m, a mesma grade do terreno. Quad de 4 m na margem
// interpolava a profundidade por cima do barranco entre os vertices e
// desenhava placa de agua sobre a terra (bug visto no aparelho, 1.8.4);
// a 2 m a profundidade interpolada e o terreno sao os mesmos triangulos,
// entao a borda cai exatamente onde o terreno cruza o nivel.
export function waterQuads(H0,WL,i0,j0,sz){const out=[];
const emit=(i,j,s)=>{const ks=[j*N+i,j*N+i+s,(j+s)*N+i,(j+s)*N+i+s];let top=-99;
for(const k of ks)if(WL[k]>-50)top=Math.max(top,WL[k]);
if(top<-50||ks.every(k=>H0[k]>top))return;out.push([i,j,s])};
for(let j=j0;j<j0+sz;j+=2)for(let i=i0;i<i0+sz;i+=2){
let deep=true,lv=null;
for(let b=0;b<=2&&deep;b++)for(let a=0;a<=2;a++){const k=(j+b)*N+i+a;
if(WL[k]<=-50||WL[k]-H0[k]<=.4){deep=false;break}
if(lv===null)lv=WL[k];else if(Math.abs(WL[k]-lv)>.01){deep=false;break}}
if(deep)emit(i,j,2);else{emit(i,j,1);emit(i+1,j,1);emit(i,j+1,1);emit(i+1,j+1,1)}}
return out}
// base de um sólido em encosta: afunda até o lado mais baixo (com limite, para
// pedra pequena não sumir e virar colisão invisível)
export function groundY(H,o){const r=Math.max(o.r,.5),c=H(o.x,o.z),max=o.kind=='spire'||o.kind=='ancient'?4:1.4;
return Math.max(c-max,Math.min(c,H(o.x+r,o.z),H(o.x-r,o.z),H(o.x,o.z+r),H(o.x,o.z-r)))}
function segDist(px,pz,a,b){const vx=b[0]-a[0],vz=b[1]-a[1],t=clamp(((px-a[0])*vx+(pz-a[1])*vz)/(vx*vx+vz*vz));return[len(px-a[0]-vx*t,pz-a[1]-vz*t),t]}
function lineDist(x,z,line){let best=1e9;for(let i=1;i<line.length;i++){const d=segDist(x,z,line[i-1],line[i])[0];if(d<best)best=d}return best}

export function createWorld(seed=SEED){
const H0=new Float32Array(N*N),WL=new Float32Array(N*N).fill(-99),TURB=new Uint8Array(N*N),TRAIL=new Uint8Array(N*N);
// relevo antes de rios, lagos e cavernas
function relief(x,z){
const wx=x+(fbm(seed+1,x/90,z/90)-.5)*60,wz=z+(fbm(seed+2,x/90,z/90)-.5)*60;
let h=4+fbm(seed+3,wx/140,wz/140,4)*16+(fbm(seed+4,wx/34,wz/34)-.5)*5-5;
const ridge=1-Math.abs(fbm(seed+5,wx/80,wz/80,4)*2-1);
const m=region(wx,wz,-250,-220,300);h+=m*m*(62+ridge*ridge*62);
const e=region(wx,wz,275,-130,190);if(e>0){const t=e*(12+ridge*24);h+=mix(t,Math.floor(t/6)*6+smooth((t%6)/6*2.2-1.2)*6,.8)}
const hills=region(wx,wz,-30,-280,210)+region(wx,wz,-300,240,180);h+=hills*ridge*ridge*22;
const vd=len(wx+370,wz-300);h+=smooth(1-vd/170)*58-smooth(1-vd/42)*24;
const south=region(wx,wz,120,540,170);h+=south*ridge*ridge*26;
const pl=region(x,z,30,170,210);h=mix(h,6+fbm(seed+6,x/60,z/60)*3,smooth(pl*1.8));
const sw=region(wx,wz,235,235,170);h=mix(h,1.25+(fbm(seed+7,x/15,z/15)-.5)*2.6,smooth(sw*2.2));
// costa: praias em quase toda a ilha, penhascos ao nordeste
const r=len(x,z*.98)/690+(fbm(seed+8,x/120,z/120,4)-.5)*.36;
const cliff=smooth((x+40)/120)*smooth((-z-230)/100);
// faixa de areia estreita (overhaul): a mistura antiga achatava um anel
// de ~120 m em volta da ilha inteira e a praia comia a floresta costeira
const beach=smooth((r-.79)/.07)*(1-cliff);h=mix(h,.9+(r<.88?(.88-r)*14:(.92-r)*4),beach);
h+=cliff*smooth((r-.62)/.2)*20;
h=mix(h,-13,smooth((r-mix(.9,.93,cliff))/mix(.16,.025,cliff)));
// ---- lugares novos da borda (1.10.0): lobos de terra sobre o mar,
// ligados por pontes de terra/vau (todo marco alcancavel a pe) ----
const lobe=(cx,cz,rr,top,flat=.5)=>{if(len(x-cx,z-cz)>rr*1.5)return;const d=len(x-cx,z-cz)/(rr*(.86+fbm(seed+31,x/70,z/70)*.28));
if(d<1.3){const prof=smooth((1.08-d)/.5);
const inner=top+(fbm(seed+32,x/46,z/46)-.5)*4;
h=Math.max(h,mix(-13,inner,prof))}};
const bridge=(ax,az,bx,bz,w,top)=>{const d=segDist(x,z,[ax,az],[bx,bz])[0];
if(d<w*2.2)h=Math.max(h,mix(-13,top+(fbm(seed+33,x/40,z/40)-.5)*2,smooth((w*1.35-d)/(w*.9))))};
lobe(640,540,235,27,.55);           // Planalto das Samambaias (SE)
lobe(700,-300,215,31,.5);           // Canion Vermelho (E)
lobe(-640,-430,205,45,.45);         // Cratera do Veu (NO)
lobe(-140,790,175,3.2,.6);          // Praia dos Ossos (S)
lobe(60,-800,92,7.5,.5);lobe(195,-758,70,5.5,.5); // Ilhotas Gemeas (N)
// degraus do canion: terraco avermelhado em patamares
{const c=region(x,z,700,-300,215);if(c>0&&h>3){const t=h;
h=mix(t,Math.floor(t/5)*5+smooth((t%5)/5*2.2-1.2)*5,.75*c)}}
// tigela da cratera: fundo plano onde fica o Lago da Cratera
{const d=len(x+640,z+430)/205;if(d<.62)h=mix(h,31.5,smooth((.55-d)/.22))}
// Recife Azul (SO): anel raso em volta de uma lagoa funda
{const d=len(x+660,z-470);
if(d<190){const ring=mix(-9,.9,smooth(1-Math.abs(d-108)/40));
h=Math.max(h,ring);
if(d<82)h=Math.min(h,mix(-6.5,h,smooth((d-58)/24)))}}
// canal do recife: abertura ao sul ligando a lagoa ao mar (rede de agua)
{const d=segDist(x,z,[-660,470],[-645,650])[0];
if(d<30)h=Math.min(h,mix(-4.5,h,smooth((d-13)/17)))}
// pontes de terra e vaus (largura, altura do topo)
bridge(430,380,610,525,52,15);
bridge(470,-150,640,-275,48,14);
bridge(-430,-290,-590,-400,44,17);
bridge(-70,540,-125,720,40,2.6);
bridge(-500,350,-592,438,34,1.1);
bridge(150,-590,92,-745,30,.9);bridge(92,-765,175,-752,26,.9);
return h}

const caves=CAVES.map(c=>({...c,floor:Math.max(3,relief(c.x,c.z))}));
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
const x=i*CELL-HALF,z=j*CELL-HALF,k=j*N+i;let h=relief(x,z),level=-99;
const qx=x+(fbm(seed+9,x/38,z/38)-.5)*18,qz=z+(fbm(seed+10,x/38,z/38)-.5)*18;
let trail=1e9;for(const t of TRAILS)trail=Math.min(trail,lineDist(qx,qz,t));
// rios: meandro menor que o das trilhas (overhaul) — com +-9 m o canal
// subia a encosta e o leito saia do nivel; +-4 m mantem a curva natural
// sem descolar leito, margem e linha central.
const rx=x+(fbm(seed+9,x/38,z/38)-.5)*8,rz=z+(fbm(seed+10,x/38,z/38)-.5)*8;
let best=1e9,bl=0,bw=0;
for(const r of RIVERS)for(let s=1;s<r.length;s++){const a=r[s-1],b=r[s],m=40;
if(rx<Math.min(a[0],b[0])-m||rx>Math.max(a[0],b[0])+m||rz<Math.min(a[1],b[1])-m||rz>Math.max(a[1],b[1])+m)continue;
const[d,t]=segDist(rx,rz,a,b),w=mix(a[3],b[3],t);if(d-w<best){best=d-w;bl=mix(a[2],b[2],t);bw=w}}
if(best<16){const d=best+bw;
if(best<0){const q=d/bw,bed=bl-.3-(.65+bw*.14)*(1-q*q);
h=Math.min(h,bed);if(h<bed-1.6)h=bed-1.6; // leito nao vira trincheira no fundo do mar
if(trail<5)h=Math.max(h,bl-.45)}
else{ // margem com perfil proprio (overhaul): a mistura antiga mal
// levantava terreno abaixo do nivel e a agua vazava pela margem.
// Agora o piso da margem sobe do leito ate bl+.9 em ~5 m e a imposicao
// some ate 16 m; perto da foz/pantano (bl baixo) o dique some junto,
// e na trilha o vau continua raso e atravessavel.
const top=bl+.9*smooth((bl-.3)/1.7);
let bank=mix(bl-.3,top,smooth(best/6));
if(trail<5)bank=Math.min(bank,bl+.15);
// face externa do dique desce em rampa (0,5/m): sem isso o piso imposto
// terminava em parede cinza de pedra onde o vale e bem mais baixo
let floor=bank-Math.max(0,best-5)*.5;
// na foz (bl perto de 0) o dique imposto virava um anel de areia a ~0 m
// em volta do canal e fechava a boca do rio p/ o mar: margem submersa
// pelo menos 0,5 m abaixo do nivel, p/ a rede sair nadando
if(bl<1)floor=Math.min(floor,bl-.5);
h=Math.max(h,mix(h,floor,1-smooth((best-8)/8)))}
if(best<2.5&&bl>0)level=bl}
// lagos
for(const l of LAKES){const d0=len(x-l.x,z-l.z);if(d0>l.r*2.2)continue;const d=d0/(l.r*(.82+fbm(seed+11,x/22,z/22)*.36));
if(d<1){h=Math.min(h,l.level-.35-l.depth*(1-d*d));level=l.level}
else if(d<1.7){if(best>7)h=mix(l.level-.35+Math.min((d-1)*5,1)*1.1,h,smooth((d-1)/.7));if(d<1.12)level=l.level;
// borda do lago com perfil proprio (overhaul): sem isso trechos da
// margem ficavam abaixo do nivel e a lamina d'agua terminava suspensa.
// Perto de rio (entrada/saida) nao impoe, para nao represar o canal:
// a folga era 2/4 m e o meandro do canal (+-4 m) fazia a borda levantar
// o leito bem na boca (corrego do Vulcao represado no Poco); 7 m abre
// o entalhe da entrada sem afrouxar o resto da margem.
if(best>7&&d<1.6){const rim=l.level-.1+.8*smooth((d-1)/.25);
h=Math.max(h,mix(h,rim,1-smooth((d-1.3)/.3)))}
// entalhe da boca: perto do canal o meandro desloca o leito e a margem
// imposta do rio levantava uma parede de 1 celula bem na entrada do
// lago; aqui o fundo fica pelo menos 0,5 m abaixo do nivel
if(best<7&&d<1.3){h=Math.min(h,l.level-.5);if(level<l.level)level=l.level}}}
// pântano alagado
if(region(x,z,235,235,170)>.28&&h<1.5){if(level<1.5){level=1.5;TURB[k]=1}}
if(region(x,z,235,235,170)>.2&&level>-99&&level<3)TURB[k]=1;
// cavernas: piso plano e paredes íngremes
for(const c of caves){const rx=x-c.x,rz=z-c.z,s=rx*c.dx+rz*c.dz,side=Math.abs(rz*c.dx-rx*c.dz);
if(s<-14||s>c.len+14||side>c.w+14)continue;
const out=Math.max(side-c.w,s-c.len);
if(out<=0){h=s<0?mix(c.floor,h,smooth(-s/14)):c.floor;level=-99}
else if(s>0){const wall=c.floor+13*smooth(out/4);h=mix(Math.max(h,wall),h,smooth((out-6)/8))}}
if(level<0&&h<0)level=0;
H0[k]=h;WL[k]=level;TRAIL[k]=trail<2.6&&level<-50?1:0}

// margens: terreno seco colado na água e pouco abaixo dela sobe até o nível
// (overhaul: mais passadas e alcance, fecha a borda suspensa da queda)
for(let pass=0;pass<5;pass++)for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;if(WL[k]>-50)continue;
// sem exigir H0[q]<l: celula de borda em canal ingreme tem nivel mas
// terreno acima dele, e era ela que deixava a margem vizinha suspensa
for(const q of[k-1,k+1,k-N,k+N]){const l=WL[q];if(l>0&&H0[k]<l-.1&&l-H0[k]<2.4)H0[k]=l-.05}}

const idx=(x,z)=>{const i=clamp(Math.floor((x+HALF)/CELL+.5),0,N-1),j=clamp(Math.floor((z+HALF)/CELL+.5),0,N-1);return j*N+i};
// altura pelos mesmos triângulos da malha mais detalhada
function H(x,z){const gx=clamp((x+HALF)/CELL,0,N-1.001),gz=clamp((z+HALF)/CELL,0,N-1.001),i=gx|0,j=gz|0,u=gx-i,v=gz-j,k=j*N+i;
const a=H0[k],b=H0[k+1],c=H0[k+N],d=H0[k+N+1];
return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const level=(x,z)=>WL[idx(x,z)];
const depth=(x,z)=>Math.max(0,level(x,z)-H(x,z));
// rede principal navegavel: componente (4-vizinhos) de celulas com
// profundidade>=SWIM_MIN que contem o Lago Espelho. Com as fozes abertas
// ela junta lagos, rios e mar; pocinhas de pantano e lagoas costeiras
// atras de banco de areia ficam fora e nao servem de spawn/resgate.
const NAV=new Uint8Array(N*N);
{const nav=k=>WL[k]>-50&&WL[k]-H0[k]>=SWIM_MIN,start=idx(LAKES[0].x,LAKES[0].z);
const stack=new Int32Array(N*N);let sp=0;if(nav(start)){NAV[start]=1;stack[sp++]=start}
while(sp>0){const c=stack[--sp],ci=c%N,cj=(c/N)|0;
for(const q of[c-1,c+1,c-N,c+N]){if(q<0||q>=N*N||NAV[q]||!nav(q))continue;
const qi=q%N;if(Math.abs(qi-ci)>1)continue;NAV[q]=1;stack[sp++]=q}}}
const inSwimNet=(x,z)=>NAV[idx(x,z)]===1;
// ponto navegavel da rede mais perto de (x,z): resgate de quem nasceu ou
// encalhou em terra. Varre caixas crescentes; so roda no encalhe.
function nearestSwim(x,z){for(let r=16;r<=2600;r*=2){let best=null,bd=1e18;
const i0=Math.max(0,Math.floor((x-r+HALF)/CELL)),i1=Math.min(N-1,Math.ceil((x+r+HALF)/CELL));
const j0=Math.max(0,Math.floor((z-r+HALF)/CELL)),j1=Math.min(N-1,Math.ceil((z+r+HALF)/CELL));
for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*N+i;
if(!NAV[k]||WL[k]-H0[k]<.5)continue;const px=i*CELL-HALF,pz=j*CELL-HALF,d=(px-x)*(px-x)+(pz-z)*(pz-z);
if(d<bd){bd=d;best=[px,pz]}}
if(best)return best}return[LAKES[0].x,LAKES[0].z]}
const slope=(x,z)=>len(H(x+2,z)-H(x-2,z),H(x,z+2)-H(x,z-2))/4;
const caveAt=(x,z)=>caves.find(c=>{const rx=x-c.x,rz=z-c.z,s=rx*c.dx+rz*c.dz;return s>1&&s<c.len+1&&Math.abs(rz*c.dx-rx*c.dz)<c.w+1});
const clearing=(x,z)=>CLEARINGS.some(([cx,cz,r])=>len(x-cx,z-cz)<r*(.75+noise(seed+12,x/9,z/9)*.5));
function biome(x,z){
if(caveAt(x,z))return'cave';const h=H(x,z),wl=level(x,z);
if(wl===0&&h<0)return'sea';
if(region(x,z,235,235,170)>.25&&h<9)return'swamp';
if(wl>h-.6&&wl>0)return'river';
for(const d of[[9,0],[-9,0],[0,9],[0,-9]]){const l=level(x+d[0],z+d[1]);if(l>0&&h<l+4)return'river'}
// praia e faixa costeira baixa (overhaul): h<3 longe do centro pintava
// areia e palmeira em baixada interior sem mar por perto
if(region(x,z,-660,470,175)>.18&&h<3.2)return'reef';
if(region(x,z,700,-300,215)>.22&&h>2.5)return'canyon';
if(region(x,z,640,540,235)>.26&&h>4)return'fernwood';
if(h<1.9&&len(x,z)>520)return'beach';
if(h>34||region(x,z,-250,-220,300)>.42)return'mountain';
if(region(x,z,275,-130,190)>.22)return'rocky';
if(clearing(x,z))return'clearing';
if(region(x,z,30,170,210)>.3)return'plain';
return fbm(seed+13,x/130,z/130)>.47||region(x,z,-220,80,230)>.2?'jungle':'forest'}

// sólidos (árvores e rochas): grade com deslocamento, sempre na mesma ordem
const solids=[],grid=new Map(),key=(i,j)=>(i+512)*1024+j+512,S=8;
const props=[];
const add=(o,list=solids)=>{list.push(o);if(o.r>0){const k=key(Math.floor(o.x/S),Math.floor(o.z/S));let a=grid.get(k);a||grid.set(k,a=[]);a.push(o)}return o};
const BASE={tall:.55,tall2:.6,ancient:1.9,small:.25,palm:.35,araucaria:.45,swamp:.7,dead:.45,fallen:.8,cycad:.45,rock:1.5,rock2:.8,spire:2};
const TABLE={jungle:[.82,[['tall',30],['tall2',24],['ancient',5],['small',22],['cycad',9],['fallen',6],['dead',2],['rock2',2]]],
forest:[.55,[['tall',22],['tall2',20],['small',34],['cycad',8],['fallen',6],['dead',4],['rock',3],['rock2',3]]],
swamp:[.42,[['swamp',60],['dead',20],['fallen',12],['small',8]]],
river:[.36,[['small',34],['palm',10],['cycad',22],['tall',14],['rock2',14],['fallen',6]]],
mountain:[.3,[['araucaria',34],['rock',30],['rock2',22],['spire',7],['dead',7]]],
rocky:[.34,[['rock',34],['rock2',30],['spire',12],['araucaria',14],['dead',10]]],
plain:[.05,[['small',30],['cycad',30],['rock',18],['dead',10],['araucaria',12]]],
beach:[.14,[['palm',62],['rock',18],['rock2',20]]],
clearing:[.03,[['rock2',50],['fallen',50]]],
canyon:[.3,[['rock',34],['spire',22],['rock2',26],['dead',10],['cycad',8]]],
fernwood:[.8,[['cycad',38],['tall2',26],['ancient',8],['small',18],['fallen',10]]],
reef:[.16,[['palm',44],['rock2',36],['rock',20]]]};
const nearTrail=(x,z)=>TRAIL[idx(x,z)]||TRAIL[idx(x+3,z)]||TRAIL[idx(x-3,z)]||TRAIL[idx(x,z+3)]||TRAIL[idx(x,z-3)];
const G=7,G2=Math.floor(905/G);
for(let j=-G2;j<G2;j++)for(let i=-G2;i<G2;i++){
const x=(i+.1+hash(i,j,seed+20)*.8)*G,z=(j+.1+hash(i,j,seed+21)*.8)*G,h=H(x,z),wl=level(x,z),b=biome(x,z),t=TABLE[b];
if(!t||nearTrail(x,z)||len(x+200,z-60)<14)continue;
const wet=wl-h;if(wet>(b=='swamp'?.8:-.2))continue;
// manchas: densidade varia para não parecer uma grade
if(hash(i,j,seed+22)>t[0]*(.45+noise(seed+23,x/28,z/28)*1.1))continue;
let pick=hash(i,j,seed+24)*t[1].reduce((s,e)=>s+e[1],0),kind=t[1][0][0];for(const[n,w]of t[1]){if((pick-=w)<=0){kind=n;break}}
// assentamento na agua por tipo (overhaul): arvore de pantano nasce na
// agua rasa, mas arbusto pequeno e tronco caido nao ficam afogados
const wetMax=kind=='swamp'||kind=='dead'?.55:kind=='fallen'?.35:kind=='small'?.15:-.2;
if(wet>wetMax)continue;
const sl=slope(x,z);if(sl>1.6)continue; // etapa2: pedra/espigao em parede flutuava
if(sl>.9&&!kind.startsWith('rock')&&kind!='spire')continue;
let s=.7+hash(i,j,seed+25)*.65;if(b=='fernwood'&&(kind=='cycad'||kind=='tall2')){s*=2.1; // samambaias gigantes
// etapa2: gigante pos-escala nao nasce com penhasco dentro do raio
if(slope(x+4,z)>1.2||slope(x-4,z)>1.2||slope(x,z+4)>1.2||slope(x,z-4)>1.2)continue}
add({x,z,kind,s,rot:hash(i,j,seed+26)*6.283,tint:hash(i,j,seed+27),r:BASE[kind]*s,b})}
// pontos únicos: Árvore Anciã, pedras na margem da cachoeira e paredes das cavernas
add({x:-200,z:60,kind:'ancient',s:2.1,rot:1,tint:.5,r:BASE.ancient*2.1,b:'clearing'});
[[-135,-108],[-148,-110],[-132,-126],[-126,-112]].forEach(([x,z],i)=>add({x,z,kind:'rock',s:1.6+i*.3,rot:i,tint:.3,r:2,b:'river'}));
for(const c of caves)for(let s=0;s<=c.len;s+=5)for(const side of[-1,1]){const d=(c.w+1.6)*side;
add({x:c.x+c.dx*s-c.dz*d,z:c.z+c.dz*s+c.dx*d,kind:'rock',s:1.5+hash(s,side,seed)*.7,rot:s,tint:.2,r:1.7,cave:true,b:'cave'})}

// cenário-marco (item 3): ossadas e ninhos procedurais, determinísticos.
// Colidem como os sólidos (mesma grade), mas fora de trilhas, marcos e
// bocas de caverna para nunca bloquear caminho nem objetivo.
const farFrom=(x,z,list,d)=>list.every(([a,b])=>len(x-a,z-b)>d);
const propSpot=(x,z)=>!nearTrail(x,z)&&depth(x,z)<.15&&slope(x,z)<.55&&
farFrom(x,z,LANDMARKS.map(l=>[l.x,l.z]),16)&&farFrom(x,z,CAVES.map(c=>[c.x,c.z]),26)&&
farFrom(x,z,TRAILS.flat(),9)&&nearby(x,z,7).length<2;
function scatterProps(kind,count,biomes,rBase,seedOff){let placed=0;
for(let n=0;placed<count&&n<6000;n++){const x=hash(n,3,seed+seedOff)*1700-850,z=hash(n,4,seed+seedOff)*1700-850,b=biome(x,z);
if(!biomes.includes(b)||!propSpot(x,z))continue;
if(b=='beach'&&hash(n,8,seed+seedOff)>.3)continue; // ossada é marco de planície/pedreira, não só de praia
const s=.85+hash(n,5,seed+seedOff)*.7;
add({x,z,kind,s,rot:hash(n,6,seed+seedOff)*6.283,tint:hash(n,7,seed+seedOff),r:rBase*s,b,prop:true},props);placed++}}
scatterProps('bones',40,['plain','rocky','beach','clearing','forest','canyon','reef'],2.1,60);
scatterProps('nest',28,['clearing','plain','forest','river','fernwood','reef'],1.15,70);
// marcos fixos: ossada gigante na Planície dos Gigantes e ninho junto à
// Clareira do Ninho (deslocados do centro: não tapam spawn nem objetivo)
add({x:58,z:202,kind:'bones',s:2.3,rot:.7,tint:.2,r:4.6,b:biome(58,202),prop:true,landmark:true},props);
add({x:-16,z:-40,kind:'nest',s:1.7,rot:2.1,tint:.6,r:1.9,b:biome(-16,-40),prop:true,landmark:true},props);
// Praia dos Ossos: cemiterio de ossadas; Ilhotas: ninhos; Planalto: ancia
for(let i=0;i<9;i++){const x=-190+hash(i,1,seed+80)*110,z=740+hash(i,2,seed+80)*95;
if(depth(x,z)<.15)add({x,z,kind:'bones',s:1.4+hash(i,3,seed+80)*1.6,rot:hash(i,4,seed+80)*6.283,tint:.25,r:3,b:biome(x,z),prop:true,landmark:i<3},props)}
add({x:70,z:-792,kind:'nest',s:1.6,rot:1,tint:.5,r:1.8,b:biome(70,-792),prop:true,landmark:true},props);
add({x:190,z:-748,kind:'nest',s:1.4,rot:3,tint:.4,r:1.6,b:biome(190,-748),prop:true},props);
// etapa2: ancia fora do canal do Rio do Planalto (bloqueava o nadador)
add({x:657,z:594,kind:'ancient',s:2.4,rot:.6,tint:.45,r:BASE.ancient*2.4,b:'fernwood'});
add({x:-612,z:-402,kind:'spire',s:2.2,rot:1.2,tint:.3,r:4.4,b:'mountain'});
// pilares do Arco de Pedra colidem (o desenho é do scenery, fora da trilha)
add({x:7,z:-34,kind:'lmrock',s:1,rot:0,tint:0,r:1.3,b:'river',prop:true,hidden:true},props);
add({x:14,z:-36,kind:'lmrock',s:1,rot:0,tint:0,r:1.3,b:'river',prop:true,hidden:true},props);

// arbustos comestíveis (estado oficial em W.b)
const bushes=[[18,-4],[-14,-34],[26,-38],[-22,-6]];
const edible={jungle:1,forest:1,plain:1,clearing:1,river:1,swamp:1,fernwood:1,canyon:1};
for(let n=0;bushes.length<300&&n<14000;n++){const x=hash(n,1,seed+30)*1700-850,z=hash(n,2,seed+30)*1700-850;
if(edible[biome(x,z)]&&depth(x,z)<.1&&slope(x,z)<.7)bushes.push([x,z])}

function nearby(x,z,r){const out=[],i0=Math.floor((x-r)/S),i1=Math.floor((x+r)/S),j0=Math.floor((z-r)/S),j1=Math.floor((z+r)/S);
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=grid.get(key(i,j));if(a)out.push(...a)}return out}
const body=l=>clamp(l*.12,.45,1.5),maxDepth=l=>.9+l*.13;
// pode ficar neste ponto? (usado pelo anfitrião para validar o convidado)
function passable(x,z,l=4.5,mode){if(Math.abs(x)>HALF-12||Math.abs(z)>HALF-12)return false;
if(mode=='fly')return true; // voa sobre água e sólidos
// nadador (plesiossauro) so existe em agua com profundidade minima:
// valida spawn, convidado na rede e qualquer teleporte
if(mode=='swim'&&depth(x,z)<SWIM_MIN)return false;
if(mode!='swim'&&depth(x,z)>maxDepth(l))return false;
return!nearby(x,z,6).some(o=>len(x-o.x,z-o.z)<o.r*.6)}
// move p em direção a (nx,nz) respeitando declive, água funda e sólidos
function move(p,nx,nz,l,mode){const R=body(l);
const attempt=(tx,tz)=>{if(mode!='fly')for(const o of nearby(tx,tz,R+5)){const dx=tx-o.x,dz=tz-o.z,d=len(dx,dz),min=o.r+R;if(d<min){const q=d>.001?min/d:0;tx=q?o.x+dx*q:o.x+min;tz=q?o.z+dz*q:o.z}}
if(Math.abs(tx)>HALF-12||Math.abs(tz)>HALF-12)return false;
const vx=tx-p.x,vz=tz-p.z,d=len(vx,vz);if(d<1e-4)return false;
// declive barra terrestre; nadador em agua funda sobe ate a queda
// (o leito da Queda da Bruma inclina >1,05) e quem barra a margem e a
// profundidade minima abaixo
const ax=p.x+vx/d*1.6,az=p.z+vz/d*1.6;if(mode!='fly'&&mode!='swim'&&(H(ax,az)-H(p.x,p.z))/1.6>1.05)return false;
const dp=depth(tx,tz),cur=depth(p.x,p.z);
if(mode=='swim'&&dp<SWIM_MIN&&!(cur<SWIM_MIN&&dp>cur))return false; // nao sai da agua; encalhado so anda p/ mais fundo
if(mode!='fly'&&mode!='swim'&&dp>maxDepth(l)&&dp>cur)return false;
if(mode!='fly'&&nearby(tx,tz,R+5).some(o=>len(tx-o.x,tz-o.z)<o.r+R*.5))return false;
p.x=tx;p.z=tz;return true};
return attempt(nx,nz)||attempt(nx,p.z)||attempt(p.x,nz)}
// água doce ao alcance da boca: null, 'agua' ou 'pantano'
function drink(x,z,r){for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])for(const f of[r,r*.5]){
const px=x+a*f,pz=z+b*f,k=idx(px,pz);if(WL[k]>0&&WL[k]-H(px,pz)>.05&&H(x,z)<WL[k]+2.5)return TURB[k]?'pantano':'agua'}return null}
function fingerprint(){let f=seed|0;const mixIn=v=>f=Math.imul(f^(v|0),16777619);
for(const o of solids){mixIn(o.x*100);mixIn(o.z*100);mixIn(SOLID_KINDS.indexOf(o.kind))}
for(const o of props){mixIn(o.x*100);mixIn(o.z*100);mixIn(PROP_KINDS.indexOf(o.kind)+3)}
for(const[x,z]of bushes){mixIn(x*100);mixIn(z*100)}for(let k=0;k<N*N;k+=97)mixIn(H0[k]*100);return(f>>>0).toString(16)}
// plantas decorativas de um bloco (sob demanda, sem colisão, mas iguais nos dois aparelhos)
// Etapa 4 (mundo visual): distribuição por bioma+altitude sem cara aleatória.
// Campos determinísticos (só noise/hash/smooth/clamp, sem sin/cos/random):
// grove = manchas de ~80 m (bosque denso x clareira), micro = tufos de
// ~17 m (agrupamento fino), alt = altitude, nearW = margem seca perto da
// água, edge = borda de trilha (só planta baixa e rala: corredor legível).
// Densidade média cai ~10% onde era tapete uniforme e sobe nos núcleos;
// escala cresce no núcleo do bosque e encolhe no alto/na trilha (teto 1,4
// e piso 0,65 preservados; shrink de palette.js continua mandando).
function plants(cx,cz,size,step){const out=[];const n=Math.floor(size/step);
for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=cx*1000+i,b=cz*1000+j,x=cx*size+(i+hash(a,b,seed+40))*step,z=cz*size+(j+hash(a,b,seed+41))*step;
if(Math.abs(x)>905||Math.abs(z)>905||TRAIL[idx(x,z)])continue;
const h=H(x,z),wl=level(x,z),wet=wl-h,q=hash(a,b,seed+42),p=noise(seed+43,x/13,z/13),biom=biome(x,z);let kind=null;
const grove=noise(seed+47,x/41,z/41),micro=noise(seed+48,x/8.5,z/8.5);
const alt=smooth((h-16)/26),hi=smooth((h-30)/18);
let nearW=wl>0;
if(!nearW)for(const d of[[9,0],[-9,0],[0,9],[0,-9]]){const l=level(x+d[0],z+d[1]);if(l>0&&h<l+4){nearW=true;break}}
const edge=nearTrail(x,z);
const meadow=clamp((grove-.25)*1.9,0,1),gap=clamp((.65-grove)*2.1,0,1);
if(biom=='cave'){ // boca da caverna: cogumelos e samambaia na sombra úmida
 if(q<.12)kind='mushroom';else if(q<.19)kind='fern';else continue}
else if(wet>0){ // dentro d'água: taboa em tufos na margem rasa, vitória-régia em manchas
 if(wl>0&&wet<.7&&q<.46*(.35+micro))kind='reeds';
 else if(wl>0&&wet<2.5&&q>.82&&micro>.45)kind='lily';
 else if(q>.97)kind='pebbles'}
else if(wet>-.7&&wl>0&&slope(x,z)<=1){ // margem: faixa de taboa, depois areia/folha larga
 const c1=.42*(.5+micro*.8),c2=c1+.16,c3=c2+.16*(.5+grove);
 kind=q<c1?'reeds':q<c2?'shore':q<c3?'broad':q<c3+.05?'flower':q<c3+.11?'grass':null}
else if(slope(x,z)>.85)kind=q<.13?'pebbles':q<.13+.04*alt?'shore':q<.16+.04*alt?'mushroom':null;
// mata: núcleo de bosque (samambaia/folha larga/serapilheira/cogumelo) e
// clareira interna (capim/flor); no alto a samambaia cede p/ capim e pedra
else if(biom=='jungle'){let c=clamp(.3*(.3+1.2*grove),.04,.44)*(1-.55*alt)+(nearW?.05:0);
 kind=q<c?'fern':q<(c+=.19*(.45+micro)+(nearW?.05:0))?'broad':q<(c+=.09)?'bush':
 q<(c+=.17*(1.15-grove*.5)+.1*alt)?'grass':q<(c+=.07*(.5+grove))?'litter':
 q<(c+=.03)?'roots':q<(c+=.03)?'twigs':q<(c+=.035*(.4+grove))?'mushroom':
 q<(c+=.03)?'sprout':q<c+.04*alt?'pebbles':null}
else if(biom=='forest'){let c=clamp(.24*(.25+1.3*grove),.03,.36)*(1-.5*alt)+(nearW?.04:0);
 kind=q<c?'fern':q<(c+=.1*(.5+micro))?'bush':q<(c+=.18*gap*(.5+micro))?'flower':
 q<(c+=.24)?'grass':q<(c+=.06*(.5+grove))?'litter':q<(c+=.03)?'twigs':
 q<(c+=.03)?'roots':q<(c+=.035*(.4+grove))?'mushroom':q<(c+=.03)?'sprout':
 q<c+.04*alt?'pebbles':null}
// campo aberto: capim contínuo, flor em manchas de prado, arbusto em moitas
else if(biom=='plain'){let c=.34*meadow+(nearW?.04:0);
 kind=q<c?'flower':q<(c+=.55)?'grass':q<(c+=.05*clamp((micro-.45)*2.4,0,1))?'bush':
 q<(c+=.025)?'sprout':q<(c+=.015)?'litter':q<c+.01?'twigs':null;
 if(kind=='grass'&&alt>.45&&micro>.55)kind='shore'} // planalto seco: tufo dourado
else if(biom=='clearing'){let c=.06+.3*meadow;
 kind=q<c?'flower':q<(c+=.6)?'grass':q<(c+=.04*(1-micro))?'fern':
 q<(c+=.03)?'sprout':q<c+.015?'bush':null}
// pântano: taboa em tufos, folha larga nos montículos secos, raiz exposta
else if(biom=='swamp'){let c=.34*(.35+1.1*micro);
 kind=q<c?'reeds':q<(c+=.15*(wet<-.5?1.3:.6))?'broad':q<(c+=.08)?'roots':
 q<(c+=.09*(.5+grove))?'fern':q<(c+=.05)?'mushroom':q<c+.05?'grass':null}
// margem de rio: samambaia/folha larga coladas na água, prado afastado dela
else if(biom=='river'){let c=.24*(.5+grove)+(nearW?.05:0);
 kind=q<c?'fern':q<(c+=.2*(nearW?1.25:.7))?'broad':q<(c+=nearW?.06:0)?'reeds':
 q<(c+=.03+.12*gap)?'flower':q<(c+=.16)?'grass':q<(c+=.05)?'pebbles':q<c+.04?'sprout':null}
// serra/pedreira por altitude: flor e arbusto embaixo, pedra e tufo seco no topo
else if(biom=='mountain'||biom=='rocky'){let c=.1+.12*hi;
 kind=q<c?'pebbles':q<(c+=(.18*p+(biom=='rocky'?.05:0))*(1-hi*.45))?'grass':
 q<(c+=.1*meadow*(1-hi*.75))?'flower':q<(c+=.06*hi)?'shore':
 q<(c+=(biom=='rocky'?.06:.03)*(1-hi*.6)*(micro>.5?1:.3))?'bush':q<c+.02*(1-alt)?'mushroom':null}
// praia: tufo de areia em manchas, folha larga só na linha de vegetação
else if(biom=='beach'){let c=.2*(.3+1.2*micro);
 kind=q<c?'shore':q<(c+=.1*clamp((grove-.45)*2.4,0,1))?'broad':
 q<(c+=.05*clamp((grove-.4)*2,0,1))?'grass':q<(c+=.04)?'pebbles':
 q<(c+=.035)?'twigs':q<c+.012?'flower':null}
// samambaias gigantes: mar de samambaia com clareiras de folha larga/flor
else if(biom=='fernwood'){let c=clamp(.52*(.55+.8*grove),.2,.68);
 kind=q<c?'fern':q<(c+=.15)?'broad':q<(c+=.1*(1.2-grove*.6))?'grass':
 q<(c+=.03+.1*gap)?'flower':q<(c+=.045)?'sprout':q<c+.035?'mushroom':null}
// cânion: pedra e tufo seco; verde só perto da água do rio
else if(biom=='canyon'){let c=.27*(.6+.7*micro)+.05*hi;
 kind=q<c?'pebbles':q<(c+=.14)?'shore':q<(c+=.07*(nearW?1:.25))?'bush':
 q<(c+=.04*(nearW?1.4:.6))?'grass':q<(c+=.03)?'twigs':q<c+(nearW?.015:0)?'flower':null}
else if(biom=='reef'){let c=.22*(.4+micro);
 kind=q<c?'shore':q<(c+=.1*grove)?'grass':q<(c+=.07)?'pebbles':
 q<(c+=.05*clamp((grove-.4)*2.2,0,1))?'broad':q<c+.03?'twigs':null}
// borda de trilha: nada alto encostado no caminho, só tapete baixo e ralo
if(kind&&edge&&kind!='reeds'&&kind!='lily'&&kind!='pebbles'&&kind!='litter'&&kind!='grass'&&kind!='shore')
 kind=q<.55?(biom=='beach'||biom=='canyon'||biom=='mountain'||biom=='rocky'||biom=='reef'?'shore':'grass'):null;
if(kind){let s=.65+hash(a,b,seed+44)*.75;
if(biom=='fernwood'&&kind=='fern')s=Math.min(1.4,s*1.3); // samambaia gigante também no chão
if(kind=='fern'||kind=='broad')s*=.85+.35*grove; // núcleo do bosque mais alto
else if(kind=='grass'||kind=='flower')s*=.9+.25*micro;
else if(kind=='reeds')s*=wet>0?1.12:.92;
else if(kind=='bush')s*=.88+.3*micro;
if(alt>.5&&(kind=='grass'||kind=='shore'||kind=='flower'))s*=1-.22*alt; // alto = baixo
if(edge)s*=.82;
s=clamp(s,.65,1.4);
out.push({x,z,kind,y:kind=='lily'?wl+.03:h,s,rot:hash(a,b,seed+45)*6.283,tint:hash(a,b,seed+46)})}}
return out}
return{seed,H0,WL,TURB,TRAIL,NAV,H,level,depth,slope,biome,caveAt,caves,solids,props,bushes,nearby,passable,move,drink,fingerprint,plants,maxDepth,body,inSwimNet,nearestSwim}}

// ponto livre determinado pelo gerador de aleatórios informado
// spawn do nadador: agua funda DENTRO da rede principal (nunca pocinha
// isolada de pantano/lagoa costeira, de onde nao sairia nadando)
export function waterSpot(world,rnd,away){for(let i=0;i<600;i++){const x=rnd()*1760-880,z=rnd()*1760-880;
if(world.depth(x,z)>.7&&world.inSwimNet(x,z)&&(!away||Math.sqrt(x*x+z*z)>away))return[x,z]}return[78,68]}
export function spot(world,rnd,biomes,away){for(let i=0;i<400;i++){const x=rnd()*1760-880,z=rnd()*1760-880;
if((!biomes||biomes.includes(world.biome(x,z)))&&world.depth(x,z)<.2&&world.slope(x,z)<.6&&world.passable(x,z,8)&&(!away||Math.sqrt(x*x+z*z)>away))return[x,z]}return[4,-20]}
