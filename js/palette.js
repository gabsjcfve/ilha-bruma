// Direção de arte da Ilha Bruma: paleta viva low-poly (dados puros, testáveis no Node).
// Fase 2 (visual): cores chapadas e legíveis no celular, sem realismo.
export const TERRAIN={sea:0x9db38a,beach:0xf2d492,swamp:0x5d7a3a,river:0x5da24a,mountain:0x8d8fa3,
rocky:0xb08968,plain:0x74b843,jungle:0x3f7a34,forest:0x4f9438,clearing:0x63b03c,cave:0x5a5148,trail:0xc2a06b};
export const FOLIAGE={bark:0x7a5a3e,bark2:0x8f7050,dark:0x5d4630,leaf:0x58a83c,leaf2:0x3e8a3a,
leaf3:0x86c93f,dry:0xb39a55,stone:0x9a958c,moss:0x5da244};
// tint multiplicativo + brilho próprio por espécie (índice = pose.js SPECIES):
// Velociraptor, Parasaurolophus, Triceratops, Trex, Stegosaurus, Apatosaurus
export const SPECIES_STYLE=[
{tint:[1.6,1.25,.85],emissive:0x40200a}, // raptor quente, destaca do verde
{tint:[.8,1.15,1.55],emissive:0x0a2c40},  // para azul-céu
{tint:[1.55,1.2,.7],emissive:0x402a06},  // trike âmbar
{tint:[1.65,.9,.7],emissive:0x421206},  // trex ferrugem
{tint:[.95,1.35,.85],emissive:0x123a16},  // stego verde-vivo
{tint:[.88,1.05,1.55],emissive:0x102244}]; // apato azul-ardósia
// céu por horário: noite legível, amanhecer rosado, meio-dia azul vivo, pôr do sol laranja/roxo
export const SKY={
night:{zen:0x14264d,hor:0x2c4066},dawn:{zen:0x5a6fb8,hor:0xffb37a},
day:{zen:0x2f7fd0,hor:0xbfe6f2},dusk:{zen:0x5a4a9e,hor:0xff9a4d}};
export function mixHex(a,b,t){const m=(s)=>(a>>s&255)+(((b>>s&255)-(a>>s&255))*t);
return (Math.round(m(16))<<16)|(Math.round(m(8))<<8)|Math.round(m(0))}
// time: 0..1 (0.25 amanhecer, 0.5 meio-dia, 0.75 pôr do sol)
export function skyAt(time){const t=((time%1)+1)%1;
const keys=[[0,'night'],[.19,'night'],[.25,'dawn'],[.34,'day'],[.66,'day'],[.75,'dusk'],[.83,'night'],[1,'night']];
for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const[t0,a]=keys[i-1],[t1,b]=keys[i],k=t1>t0?(t-t0)/(t1-t0):0;
return{zen:mixHex(SKY[a].zen,SKY[b].zen,k),hor:mixHex(SKY[a].hor,SKY[b].hor,k)}}
return{zen:SKY.night.zen,hor:SKY.night.hor}}
export const saturation=hex=>{const r=hex>>16&255,g=hex>>8&255,b=hex&255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);
return mx? (mx-mn)/mx:0};
