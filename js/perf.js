// Medidor de desempenho, para rodar no aparelho: FPS, travadas, queda ao
// longo do tempo (sinal de aquecimento), resolução adaptativa e bateria.
// O navegador não informa temperatura; o relatório diz isso.
export function createStats(){
let total=0,n=0,slow=0,jank=0;const hist=new Uint32Array(501),minutes=[];
return{add(ms,pr){if(!(ms>0))return;total+=ms;n++;if(ms>33.4)slow++;if(ms>100)jank++;
hist[Math.min(500,Math.round(ms))]++;
const m=minutes[(total-ms)/60000|0]??={ms:0,n:0,pr:0};m.ms+=ms;m.n++;m.pr+=pr},
get seconds(){return total/1000},
summary(){if(!n)return null;
// 1% low: FPS médio do 1% de quadros mais lentos
let left=Math.max(1,Math.ceil(n*.01)),sum=0,c=0;for(let i=500;i>=0&&left>0;i--){const t=Math.min(left,hist[i]);sum+=t*i;c+=t;left-=t}
const per=minutes.filter(Boolean).map(m=>({fps:1000*m.n/m.ms,pr:m.pr/m.n,s:m.ms/1000}));
const full=per.filter(m=>m.s>=30),first=full[0],lastM=full[full.length-1];
return{seconds:total/1000,fps:1000*n/total,low1:c&&sum?1000*c/sum:0,slowPct:100*slow/n,jank,minutes:per,
drop:full.length>1?100*(1-lastM.fps/first.fps):null,prDrop:full.length>1?100*(1-lastM.pr/first.pr):null}}}}
const f=(v,d=0)=>v.toFixed(d).replace('.',',');
export function report(s,info){if(!s)return'Sem amostras.';
const L=['RELATÓRIO DE DESEMPENHO — Ilha Bruma',
`Duração medida: ${f(s.seconds/60,1)} min`,
`FPS médio: ${f(s.fps)} · pior 1%: ${f(s.low1)}`,
`Quadros abaixo de 30 FPS: ${f(s.slowPct,1)}% · travadas (>100 ms): ${s.jank}`,
'Por minuto (FPS / escala de resolução): '+s.minutes.map(m=>f(m.fps)+'/'+f(m.pr,2)).join('  ')];
if(s.drop!==null)L.push(`Do primeiro ao último minuto: FPS ${s.drop>0?'caiu':'subiu'} ${f(Math.abs(s.drop))}% · resolução ${s.prDrop>0?'caiu':'subiu'} ${f(Math.abs(s.prDrop))}%`,
s.drop>15||s.prDrop>15?'Sinal: queda forte, possível redução por aquecimento.':'Sinal: sem queda forte (não prova que o aparelho não esquentou).');
else L.push('Curto demais para ver aquecimento: meça pelo menos 10 min.');
for(const[k,v]of Object.entries(info))L.push(k+': '+v);
L.push('Temperatura: o navegador não informa. Anote se o aparelho ficou morno ou quente.');
return L.join('\n')}

// --- 2.0: draw calls/triangulos por perfil (sem UI nova) ---
// Alimentar com renderer.info.render apos o render: drawStats.add(
// {calls:info.calls,tris:info.triangles},quality). summary() da media/pico
// por perfil p/ o relatorio e p/ comparar Baixo/Medio/Alto no aparelho.
export function createDrawStats(){const by={};
return{add(info,quality='med'){if(!info)return;
const q=by[quality]??={n:0,calls:0,tris:0,maxCalls:0,maxTris:0};
q.n++;q.calls+=info.calls||0;q.tris+=info.tris??info.triangles??0;
q.maxCalls=Math.max(q.maxCalls,info.calls||0);
q.maxTris=Math.max(q.maxTris,info.tris??info.triangles??0)},
summary(){const o={};for(const[k,q]of Object.entries(by))o[k]={
samples:q.n,calls:Math.round(q.calls/q.n),tris:Math.round(q.tris/q.n),
maxCalls:q.maxCalls,maxTris:q.maxTris};return o},
report(){const s=this.summary(),L=[];
for(const[k,v]of Object.entries(s))L.push(
`Desenho (${k}): ${v.calls} chamadas/quadro (pico ${v.maxCalls}), `+
`${(v.tris/1000).toFixed(0)}k triangulos (pico ${(v.maxTris/1000).toFixed(0)}k)`);
return L.join('\n')}}}
