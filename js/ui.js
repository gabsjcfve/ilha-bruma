const $=i=>document.getElementById(i);
export const cfg={dist:1,sens:1,size:1,dead:.1,vol:.8,volAmb:.8,volDino:.9,volFx:.9,volUi:.7};
try{Object.assign(cfg,JSON.parse(localStorage['bruma-cfg']))}catch{}
const apply=()=>document.documentElement.style.setProperty('--s',cfg.size);
export function initUI(quality,setQuality,volume){
for(const b of document.querySelectorAll('#bt button')){const i={sair:'🚪',share:'✉️',call:'📣',map:'🗺️',cfg:'⚙️',rest:'💤',use:'🍖',run:'🏃',atk:'🦷',faro:'👃',jump:'⬆️'}[b.dataset.a];b.innerHTML=`<span>${i}</span>${b.textContent}`}
const p=$('cfg');p.innerHTML=[['vol','Volume geral (0 desliga)',0,1],['volAmb','Ambiente',0,1],['volDino','Dinossauros',0,1],['volFx','Efeitos',0,1],['volUi','Interface',0,1],['dist','Distância da câmera',.7,1.6],['sens','Sensibilidade da câmera',.4,2],['size','Tamanho dos controles',.85,1.15],['dead','Zona morta do joystick',0,.3]].map(([k,n,a,b])=>`<label>${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step=".05" value="${cfg[k]}"></label>`).join('')+'<label>Gráficos<select id="q2"><option value="low">Baixo</option><option value="med">Médio</option><option value="high">Alto</option></select></label><button id="fs">⛶ Tela cheia</button> <button id="ok">Fechar</button>';
p.oninput=e=>{const k=e.target.dataset.k;if(!k)return;cfg[k]=+e.target.value;apply();volume();try{localStorage['bruma-cfg']=JSON.stringify(cfg)}catch{}};
$('q2').value=quality();$('q2').onchange=e=>setQuality(e.target.value);$('fs').hidden=!document.documentElement.requestFullscreen;$('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();$('ok').onclick=()=>p.style.display='none';apply()}
export const toggleCfg=()=>{const s=$('cfg').style;s.display=s.display=='block'?'none':'block'};
