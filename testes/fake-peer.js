// Substituto local do PeerJS (só para teste entre duas abas)
window.Peer=class{constructor(id,opts){this.opts=opts;this.disconnected=false;this.destroyed=false;this.id=id||Math.random().toString(36).slice(2);this.h={};this.conns={};this.ch=new BroadcastChannel('fp');
this.ch.onmessage=({data:m})=>{if(m.to!==this.id)return;if(m.t=='con'){const c=this.mk(m.from,m.cid,m.meta);this.h.connection?.(c);c.send0('ack');setTimeout(()=>c.up(),10)}
else{const c=this.conns[m.cid];if(!c)return;if(m.t=='ack')c.up();else if(m.t=='data')c.h.data?.(m.d);else c.open=false}};setTimeout(()=>this.h.open?.(),50)}
mk(to,cid,metadata){const ch=this.ch,from=this.id,c={h:{},metadata,open:false,on(e,f){this.h[e]=f},up(){this.open=true;this.h.open?.()},send0(t,d){ch.postMessage({t,to,from,cid,d})},send(d){this.send0('data',d)},close(){this.open=false;this.send0('close')}};return this.conns[cid]=c}
connect(to,o){const cid=Math.random().toString(36),c=this.mk(to,cid);this.ch.postMessage({t:'con',to,from:this.id,cid,meta:o.metadata});return c}
on(e,f){this.h[e]=f}destroy(){this.destroyed=true;this.ch.close()}reconnect(){this.disconnected=false;setTimeout(()=>this.h.open?.(),30)}}
