// Protocolo anfitrião/convidado, sem DOM nem PeerJS (testável no Node)
export const TIMEOUT=6000,MAXQ=20,SAVE_TTL=216e5,ACTIONS=['atk','use','rest','call','jump','tut','abil','egg0','egg1','egg2','egg3','egg4','egg5','egg6','egg7','egg8'];
export const fresh=(v,now=Date.now())=>!!v&&Number.isFinite(v.at)&&now-v.at>=0&&now-v.at<SAVE_TTL;
export function Host({getW,join,action,maxSpeed,valid=()=>true,validY=()=>true,limit=920,paused=()=>false,token=null,done=0,now=Date.now}){
let lastI=0,last=now(),credit=0;const full=p=>maxSpeed(p)*.6+2;
const h={token,done,seen:0,ep:now(),n:0,
online:()=>now()-h.seen<TIMEOUT,
accept(t){if(h.token&&h.token!==t)return false;h.token=t;return true},
bye(){h.seen=0},
resume(){last=now()},
receive(m,reply){const W=getW();if(!m||!W)return;h.seen=now();
if(m.t=='oi'){W.p[1]??=join(m);const p=W.p[1];p.tp++;last=now();credit=full(p);return reply({t:'ok',p,ep:h.ep,seed:W.seed,v:W.v})}
const p=W.p[1];if(!p||paused())return;
if(m.t=='i'){if(!(m.n>lastI))return;lastI=m.n;if(p.h<=0||m.tp!==p.tp)return;
const dt=Math.max(0,Math.min(1,(now()-last)/1000));last=now();credit=Math.min(full(p),credit+maxSpeed(p)*dt*1.15);
if(![m.x,m.z,m.r].every(Number.isFinite))return;
const d=Math.hypot(m.x-p.x,m.z-p.z);
const yOk=m.y===undefined||(Number.isFinite(m.y)&&m.y>-25&&m.y<245&&validY(m.y,p));
if(d<=credit&&Math.abs(m.x)<limit&&Math.abs(m.z)<limit&&valid(m.x,m.z,p)&&yOk){credit-=d;p.x=m.x;p.z=m.z;p.r=Math.atan2(Math.sin(m.r),Math.cos(m.r));p.run=!!m.run&&p.e>1;if(d>.1)p.rest=0;
if(m.y!==undefined){p.y=m.y;p.vy=Number.isFinite(m.vy)?Math.max(-12,Math.min(12,m.vy)):0;p.air=m.air?1:0;
if(Number.isFinite(m.br))p.br=Math.max(0,Math.min(100,m.br))}
p.vert=Number.isFinite(m.vert)?Math.max(-1,Math.min(1,m.vert)):0}else p.tp++}
if(m.t=='a'&&Array.isArray(m.q))for(const[id,a]of m.q.slice(0,MAXQ))if(Number.isFinite(id)&&id>h.done){h.done=id;if(ACTIONS.includes(a))action(p,a)}},
snapshot:()=>{const W=getW();
// snapshot enxuto: o convidado só desenha/ouve — a IA interna do anfitrião
// (fome, rota, alvo, biomas de origem…) não viaja; o save local guarda tudo
const slim=a=>{const o={k:a.k,x:a.x,z:a.z,r:a.r,h:a.h,m:a.m,act:a.act,rest:a.rest,run:a.run,
kind:a.kind,ac:a.ac,hurt:a.hurt,jump:a.jump,jc:a.jc,s:a.s,y:a.y,vy:a.vy,air:a.air,br:a.br,sc:a.sc};
if(a.alfa)o.alfa=1;if(a.call)o.call=a.call;
if(a.to)o.to={x:Math.round(a.to.x*10)/10,z:Math.round(a.to.z*10)/10};return o};
return{t:'s',ep:h.ep,n:++h.n,ack:h.done,paused:paused(),w:W?.a?{...W,a:W.a.map(slim)}:W}}};return h}
export function Guest({now=Date.now}={}){
let id=0;const next=()=>id=Math.max(now(),id+1);const g={ep:0,n:0,q:[],seen:0,
act(a){if(g.q.length>=MAXQ)return false;g.q.push([next(),a]);return true},
move:p=>({t:'i',n:next(),tp:p.tp,x:p.x,z:p.z,r:p.r,run:!!p.run,y:p.y,vy:p.vy,air:p.air,br:p.br,vert:p.vert||0}),
pending:()=>g.q.length?{t:'a',q:g.q.slice()}:null,
receive(m){if(m.ep<g.ep)return null;if(m.ep>g.ep){g.ep=m.ep;g.n=0}
if(m.t=='s'){if(m.n<=g.n)return null;g.n=m.n;g.q=g.q.filter(x=>x[0]>m.ack)}g.seen=now();return m}};return g}
