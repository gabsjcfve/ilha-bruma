// Clima decidido só pelo anfitrião e enviado dentro do estado oficial (sem DOM).
// 2.0: gust = rajada visual (frentes de vento na vegetação/chuva, lida
// pela atmosphere via gustAt); bolt = intervalo médio do relâmpago (s).
export const WEATHER={
limpo:{n:'Tempo limpo',cloud:.15,rain:0,fog:0,wind:.25,gust:.35},
nublado:{n:'Nublado',cloud:.7,rain:0,fog:.1,wind:.45,gust:.5},
neblina:{n:'Neblina',cloud:.55,rain:0,fog:1,wind:.1,gust:.12},
chuva:{n:'Chuva leve',cloud:.8,rain:.35,fog:.25,wind:.4,gust:.55},
forte:{n:'Chuva intensa',cloud:.95,rain:.75,fog:.4,wind:.65,gust:.8},
tempestade:{n:'Tempestade',cloud:1,rain:1,fog:.45,wind:1,gust:1,bolt:9},
vento:{n:'Ventania',cloud:.4,rain:0,fog:0,wind:.9,gust:1}};
// próximos climas possíveis: a chuva sempre chega e vai embora aos poucos
const NEXT={limpo:['limpo','nublado','nublado','neblina','vento'],nublado:['limpo','chuva','chuva','neblina','vento'],neblina:['limpo','nublado'],
chuva:['nublado','nublado','forte'],forte:['chuva','chuva','tempestade'],tempestade:['forte'],vento:['limpo','nublado']};
export const newWeather=()=>({wx:'limpo',next:90,bolt:0,wet:0,cloud:.15,rain:0,fog:0,wind:.25});
export function stepWeather(W,dt,rnd=Math.random){
if((W.next-=dt)<=0){const o=NEXT[W.wx];W.wx=o[Math.floor(rnd()*o.length)];W.next=70+rnd()*110}
const t=WEATHER[W.wx];for(const k of['cloud','rain','fog','wind']){const d=t[k]-W[k],m=dt/35;W[k]+=Math.max(-m,Math.min(m,d))}
W.wet=Math.max(0,Math.min(1,W.wet+dt*(W.rain>.05?W.rain/45:-1/120)));
if(t.bolt&&W.rain>.75&&rnd()<dt/t.bolt)W.bolt++}
