// Etapa 6 — crescimento e sobrevivência, sem DOM (testável no Node).
// Estágios claramente diferentes (tamanho/aparência/força/resistência),
// estatísticas + histórico de vida, cores naturais e habilidade por
// espécie com recarga e limite. Campos novos no jogador são opcionais:
// save antigo ganha padrão em fillGrowth() sem perder crescimento.
export const STAGE_NAMES=['Filhote','Jovem','Adulto','Ancião'];
export const stageOf=g=>Math.min(3,Math.max(0,(g||0)/25|0));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// escala visual por crescimento: filhote bem menor que o adulto
// (antes .42→1,04; agora .34→1,08, com joelhos nos estágios)
const ANCHORS=[[0,.34],[25,.58],[50,.84],[75,1],[100,1.08]];
export function stageScale(g){
  g=cl(g||0,0,100);
  for(let i=1;i<ANCHORS.length;i++){
    const[g1,s1]=ANCHORS[i],[g0,s0]=ANCHORS[i-1];
    if(g<=g1)return s0+(s1-s0)*(g-g0)/(g1-g0);
  }
  return 1.08;
}
// força: filhote bate fraco, ancião bate forte (multiplica o dano base)
export const stagePower=g=>.55+cl(g||0,0,100)*.007;      // .55 → 1.25
// resistência: fração do dano que entra (filhote frágil, ancião duro)
export const stageResist=g=>1.25-cl(g||0,0,100)*.005;    // 1.25 → .75
// aparência por estágio (aplicada por código sobre os materiais clonados,
// FBX intacto): filhote claro e lavado, jovem vivo, adulto cheio,
// ancião acinzentado. sat/light são deslocamentos HSL.
export const STAGE_LOOK=[
  {sat:-.16,light:.07,nome:'pelagem clara de filhote'},
  {sat:.02,light:.02,nome:'cores vivas de jovem'},
  {sat:.06,light:0,nome:'cores cheias de adulto'},
  {sat:-.24,light:-.02,nome:'pelagem acinzentada de ancião'}];
// cores dentro do natural: 3 variantes discretas por indivíduo/linhagem
export const TINTS=[
  {n:'Natural',sat:0,light:0,hue:0},
  {n:'Clara',sat:-.06,light:.05,hue:.012},
  {n:'Escura',sat:.05,light:-.05,hue:-.012}];
export const tintOf=p=>TINTS[cl(p?.tint|0,0,2)]||TINTS[0];
// habilidade por espécie (índice = SP em rules.js). Desbloqueia no Jovem
// (25%), fica mais forte no Adulto e recarrega mais rápido no Ancião.
export const ABILITIES=[
  {id:'agilidade',n:'Agilidade',desc:'Arrancada rápida e fôlego de volta; o bando acompanha.',cd:18,cost:12},
  {id:'alerta',n:'Chamado de alerta',desc:'Avisa a manada: herbívoros fogem e o perigo aparece.',cd:25,cost:8},
  {id:'investida',n:'Investida',desc:'Carga frontal que derruba e afasta quem estiver na frente.',cd:20,cost:16},
  {id:'devastadora',n:'Mordida devastadora',desc:'Mordida enorme à frente, com sangramento e pavor.',cd:30,cost:20},
  {id:'cauda',n:'Defesa com a cauda',desc:'Varredura em volta: dano e empurrão em quem cercar.',cd:22,cost:14},
  {id:'resistencia',n:'Grande resistência',desc:'Pele dura por um tempo: metade do dano e cura leve.',cd:40,cost:10},
  {id:'caca-aquatica',n:'Caça aquática',desc:'Na água ou na margem: alcance de pesca e dano maiores.',cd:24,cost:12},
  {id:'reconhecimento',n:'Voo e reconhecimento',desc:'Do alto, enxerga cardumes e perigo de longe; fôlego de volta.',cd:26,cost:8},
  {id:'mergulho',n:'Mergulho e caça aquática',desc:'Fôlego de mergulho cheio e alcance de pesca maior.',cd:24,cost:12}];
export const ABILITY_UNLOCK=25; // % de crescimento (Jovem)
export function abilityState(p){
  const ab=ABILITIES[p?.k]||ABILITIES[0],g=p?.g||0;
  const level=g>=75?3:g>=50?2:g>=ABILITY_UNLOCK?1:0;
  const cdMax=ab.cd*(level>=3?.75:1);
  const cdLeft=Math.max(0,p?.abCd||0);
  return{ab,level,unlocked:level>0,cdMax,cdLeft,
    ready:level>0&&cdLeft<=0&&(p?.e??100)>=ab.cost,
    falta:Math.max(0,Math.ceil(ABILITY_UNLOCK-g))};
}
// estatísticas + histórico de vida (opcionais no save)
export function fillGrowth(p){
  if(!p)return p;
  p.stats??={};const s=p.stats;
  for(const k of['time','dist','fish','abil','deaths','stageUps'])s[k]??=0;
  p.hist??=[];if(!Array.isArray(p.hist))p.hist=[];
  if(!Number.isFinite(p.tint))p.tint=((p.k||0)+(p.gen||0))%3;
  p.abCd??=0;p.boostT??=0;p.shieldT??=0;p.revealT??=0;p.huntT??=0;
  return p;
}
export function recordHist(p,txt){
  fillGrowth(p);
  if(p.hist[p.hist.length-1]===txt)return;
  p.hist.push(txt);if(p.hist.length>12)p.hist.splice(0,p.hist.length-12);
}
export const fmtTime=s=>{s=Math.max(0,s|0);const h=s/3600|0,m=(s%3600)/60|0;
  return h?h+'h'+String(m).padStart(2,'0'):m+' min'};
export function statsLines(p){
  fillGrowth(p);const s=p.stats;
  return[['Tempo de vida',fmtTime(s.time)],
    ['Distância andada',s.dist>=1000?(s.dist/1000).toFixed(1).replace('.',',')+' km':Math.round(s.dist)+' m'],
    ['Peixes comidos',s.fish],['Habilidade usada',s.abil+'×'],
    ['Crescimentos de estágio',s.stageUps],['Mortes',s.deaths]];
}
