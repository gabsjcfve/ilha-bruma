// Protocolo anfitrião/convidados, sem DOM nem transporte (testável no Node)
// 2.7.0: transporte = relay WSS/MQTT (js/relay.js); snapshot unico p/ os
// dois convidados (ack por slot em ack[1]/ack[2]), sem P2P.
// 2.5.1: sala p/ 3 pessoas — anfitrião (slot 0) + 2 convidados (slots 1 e 2),
// em estrela: cada convidado fala só com o anfitrião, que simula o mundo e
// manda o mesmo snapshot p/ os dois (ack/crédito/seen são por convidado).
// O slot é reservado pelo token do aparelho: quem cai volta p/ o próprio
// dinossauro; um 4º aparelho recebe "cheio". Chamadas sem slot = slot 1
// (compatível com os testes e o fluxo antigo de um convidado).
export const TIMEOUT=6000,MAXQ=20,SAVE_TTL=216e5,MAX_PLAYERS=3,ACTIONS=['atk','use','rest','call','jump','tut','abil','swap0','swap1','swap2','swap3','swap4','swap5','swap6','swap7','swap8','egg0','egg1','egg2','egg3','egg4','egg5','egg6','egg7','egg8'];
export const fresh=(v,now=Date.now())=>!!v&&Number.isFinite(v.at)&&now-v.at>=0&&now-v.at<SAVE_TTL;
export function Host({getW,join,action,maxSpeed,valid=()=>true,validY=()=>true,limit=920,paused=()=>false,token=null,tokens=null,done=0,dones=null,now=Date.now}){
const full=p=>maxSpeed(p)*.6+2;
const sess=[null,
 {token:tokens?.[1]??token,done:dones?.[1]??done,seen:0,lastI:0,last:now(),credit:0},
 {token:tokens?.[2]??null,done:dones?.[2]??0,seen:0,lastI:0,last:now(),credit:0}];
const h={seen:0,ep:now(),n:0,
get token(){return sess[1].token},get done(){return sess[1].done},
get tokens(){return[null,sess[1].token,sess[2].token]},
get dones(){return[0,sess[1].done,sess[2].done]},
online(slot){return slot?sess[slot]&&now()-sess[slot].seen<TIMEOUT
 :sess.slice(1).some(s=>now()-s.seen<TIMEOUT)},
// devolve o slot (1 ou 2) do aparelho, ou false se a sala já tem 3 pessoas
accept(t){if(!t)return 1;
for(let i=1;i<MAX_PLAYERS;i++)if(sess[i].token===t)return i;
for(let i=1;i<MAX_PLAYERS;i++)if(!sess[i].token){sess[i].token=t;return i}
return false},
bye(slot=1){if(sess[slot])sess[slot].seen=0},
resume(){for(const s of sess.slice(1))s.last=now()},
receive(m,reply,slot=1){const W=getW(),s=sess[slot];if(!m||!W||!s)return;s.seen=now();h.seen=now();
if(m.t=='oi'){while(W.p.length<MAX_PLAYERS)W.p.push(null);
W.p[slot]??=join(m,slot);const p=W.p[slot];if(!p)return;p.tp=(p.tp||0)+1;s.last=now();s.credit=full(p);
return reply({t:'ok',me:slot,p,ep:h.ep,seed:W.seed,v:W.v})}
const p=W.p[slot];if(!p||paused())return;
if(m.t=='i'){if(!(m.n>s.lastI))return;s.lastI=m.n;if(p.h<=0||m.tp!==p.tp)return;
const dt=Math.max(0,Math.min(1,(now()-s.last)/1000));s.last=now();s.credit=Math.min(full(p),s.credit+maxSpeed(p)*dt*1.15);
if(![m.x,m.z,m.r].every(Number.isFinite))return;
const d=Math.hypot(m.x-p.x,m.z-p.z);
const yOk=m.y===undefined||(Number.isFinite(m.y)&&m.y>-25&&m.y<245&&validY(m.y,p));
if(d<=s.credit&&Math.abs(m.x)<limit&&Math.abs(m.z)<limit&&valid(m.x,m.z,p)&&yOk){s.credit-=d;p.x=m.x;p.z=m.z;p.r=Math.atan2(Math.sin(m.r),Math.cos(m.r));p.run=!!m.run&&p.e>1;if(d>.1)p.rest=0;
if(m.y!==undefined){p.y=m.y;p.vy=Number.isFinite(m.vy)?Math.max(-12,Math.min(12,m.vy)):0;p.air=m.air?1:0;
if(Number.isFinite(m.br))p.br=Math.max(0,Math.min(100,m.br))}
p.vert=Number.isFinite(m.vert)?Math.max(-1,Math.min(1,m.vert)):0}else p.tp++}
if(m.t=='a'&&Array.isArray(m.q))for(const[id,a]of m.q.slice(0,MAXQ))if(Number.isFinite(id)&&id>s.done){s.done=id;if(ACTIONS.includes(a))action(p,a)}},
snapshot(){const W=getW();
// snapshot enxuto: o convidado só desenha/ouve — a IA interna do anfitrião
// (fome, rota, alvo, biomas de origem…) não viaja; o save local guarda tudo
const slim=a=>{const o={k:a.k,x:a.x,z:a.z,r:a.r,h:a.h,m:a.m,act:a.act,rest:a.rest,run:a.run,
kind:a.kind,ac:a.ac,hurt:a.hurt,jump:a.jump,jc:a.jc,s:a.s,y:a.y,vy:a.vy,air:a.air,br:a.br,sc:a.sc};
if(a.alfa)o.alfa=1;if(a.call)o.call=a.call;
if(a.to)o.to={x:Math.round(a.to.x*10)/10,z:Math.round(a.to.z*10)/10};return o};
return{t:'s',ep:h.ep,n:++h.n,ack:[0,sess[1].done,sess[2].done],paused:paused(),w:W?.a?{...W,a:W.a.map(slim)}:W}}};return h}
export function Guest({now=Date.now}={}){
let id=0;const next=()=>id=Math.max(now(),id+1);const g={ep:0,n:0,q:[],seen:0,me:0,
act(a){if(g.q.length>=MAXQ)return false;g.q.push([next(),a]);return true},
move:p=>({t:'i',n:next(),tp:p.tp,x:p.x,z:p.z,r:p.r,run:!!p.run,y:p.y,vy:p.vy,air:p.air,br:p.br,vert:p.vert||0}),
pending:()=>g.q.length?{t:'a',q:g.q.slice()}:null,
receive(m){if(m.ep<g.ep)return null;if(m.ep>g.ep){g.ep=m.ep;g.n=0}
if(m.me)g.me=m.me;
if(m.t=='s'){if(m.n<=g.n)return null;g.n=m.n;const ack=Array.isArray(m.ack)?(m.ack[g.me]??0):m.ack;g.q=g.q.filter(x=>x[0]>ack)}g.seen=now();return m}};return g}
