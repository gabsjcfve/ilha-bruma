// Interface: ícones próprios (js/icons.js), menu de espécies e ajustes.
// Fase 4: sem emojis; volumes/gráficos da 1.2 preservados.
import {icon,SPECIES_INFO} from './icons.js';
const $=i=>document.getElementById(i);
export const cfg={dist:1,sens:1,size:1,dead:.1,vol:.8,volAmb:.8,volDino:.9,volFx:.9,volUi:.7,volMusic:.55,fp:0,gfx:null,diag:0};
try{Object.assign(cfg,JSON.parse(localStorage['bruma-cfg']))}catch{}
const apply=()=>document.documentElement.style.setProperty('--s',cfg.size);
const label=(id,ic,text)=>{const b=$(id);if(b)b.innerHTML=icon(ic)+`<span>${text}</span>`};
// menu: cartões de espécie sincronizados com o <select id=sp> (fonte do jogo)
export function initSpeciesMenu(onPick){
const sel=$('sp'),cards=$('sp-cards');if(!sel||!cards)return;
cards.innerHTML=SPECIES_INFO.map((s,i)=>
`<button type="button" class="sp-card" role="option" data-k="${i}" aria-label="${s.n}, ${s.dieta}">${s.n}<small>${s.dieta}</small></button>`).join('');
const stat=(n,v)=>`<div><b>${n}</b><i><em style="width:${v*20}%"></em></i></div>`;
function pick(k,fire=true){k=((k%9)+9)%9;sel.value=String(k);const s=SPECIES_INFO[k];
$('sp-name').textContent=s.n;$('sp-tag').textContent=s.tag;const d=$('sp-desc');d.textContent=s.desc;d.title=s.desc;
const chip=$('sp-dieta');chip.textContent=s.dieta;chip.classList.toggle('herb',s.dieta=='Herbívoro');
$('sp-stats').innerHTML=stat('Velocidade',s.vel)+stat('Força',s.forca)+stat('Vida',s.vida);
for(const c of cards.children){const on=+c.dataset.k==k;c.classList.toggle('sel',on);c.setAttribute('aria-selected',on)}
if(fire)onPick?.(k)}
cards.onclick=e=>{const c=e.target.closest('.sp-card');if(c)pick(+c.dataset.k)};
$('sp-prev').onclick=()=>pick(+sel.value-1);
$('sp-next').onclick=()=>pick(+sel.value+1);
pick(+sel.value||0,false);
return pick}
export function initUI(quality,setQuality,volume){
for(const b of document.querySelectorAll('#bt button[data-a]'))
 b.innerHTML=icon(b.dataset.a)+`<span class="lbl">${b.dataset.a=='use'?'Comer<br>Beber':b.textContent}</span>`;
// 1.11.1: ações secundárias (Chamar/Faro/Descansar/1ª pessoa/Centro/
// Convidar/Sair) moram no menu "Mais"; escolher uma fecha o menu
const btMore=$('bt-more'),btSec=$('bt-sec');
if(btMore&&btSec){btMore.innerHTML=icon('mais')+'<span class="lbl">Mais</span>';
 const fechaMais=()=>{btSec.hidden=true;btMore.classList.remove('on');
  btMore.setAttribute('aria-expanded','false')};
 btMore.onclick=()=>{const abre=btSec.hidden;btSec.hidden=!abre;
  btMore.classList.toggle('on',abre);btMore.setAttribute('aria-expanded',String(abre))};
 btSec.addEventListener('click',e=>{if(e.target.closest('button'))fechaMais()})}
// painel de estado: tocar na setinha expande/recolhe os detalhes (tarefa 5)
const pm=$('panel-more');if(pm)pm.onclick=()=>{const p=$('panel');
 p.classList.toggle('open');pm.setAttribute('aria-expanded',p.classList.contains('open'))};
label('solo','solo','Jogar sozinho (com bots)');
label('continuar','retomar','Continuar solo');
label('criar','criar','Criar sala (até 3)');
label('entrar','entrar','Entrar na sala');
label('retomar','retomar','Retomar minha sala salva (6 h)');
label('inst','inst','Instalar app');
// objetivo/evento: tocar expande o texto completo, tocar de novo recolhe (item 5)
const quest=$('quest');if(quest)quest.onclick=()=>{quest.classList.toggle('open');quest.setAttribute('aria-expanded',quest.classList.contains('open'))};
const tela=$('tela');if(tela)tela.innerHTML=icon('full');
const p=$('cfg');p.innerHTML=`<h2>${icon('cfg')}Ajustes</h2>`+
[['vol','Volume geral (0 desliga)',0,1],['volAmb','Ambiente',0,1],['volDino','Dinossauros',0,1],['volFx','Efeitos',0,1],['volUi','Interface',0,1],['volMusic','Música',0,1],['dist','Distância da câmera',.5,2.2],['sens','Sensibilidade da câmera',.4,2],['size','Tamanho dos controles',.85,1.15],['dead','Zona morta do joystick',0,.3]].map(([k,n,a,b])=>`<label>${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step=".05" value="${cfg[k]}"></label>`).join('')+
`<label>Primeira pessoa<select id="qfp"><option value="0">Desligada (3ª pessoa)</option><option value="1">Ligada</option></select></label><p class="cfg-help">Câmera: arraste a tela p/ girar 360°, pinça ou roda p/ zoom, toque duplo ou botão Centro p/ recentralizar. Voo/nado: segure Subir/Descer (teclas Espaço/X). 1ª pessoa: botão ou tecla V.</p><label>Gráficos<select id="q2"><option value="low">Baixo</option><option value="med">Médio</option><option value="high">Alto</option><option value="auto">Automático</option><option value="custom">Personalizado</option></select></label><div id="gfx-custom" hidden>`+
[['view','Distância de visão (m)',120,420,10],['vegetation','Vegetação',.3,1.3,.05],['particles','Partículas',.2,1.6,.05],['fog','Névoa',.5,1.6,.05],['resolution','Resolução',.6,2,.05]].map(([k,n,a,b,st])=>`<label>${n}<input type="range" data-g="${k}" min="${a}" max="${b}" step="${st}"></label>`).join('')+
`<label>Sombras<select data-g="shadow"><option value="0">Desligadas</option><option value="512">Leves</option><option value="1024">Médias</option><option value="2048">Altas</option></select></label><label>Água<select data-g="water"><option value="0">Simples</option><option value="1">Reflexo</option><option value="2">Reflexo + brilhos</option></select></label><label>Limite de FPS<select data-g="fpsCap"><option value="30">30</option><option value="45">45</option><option value="60">60</option><option value="0">Sem limite</option></select></label></div><label>Diagnóstico de desempenho<select id="qdiag"><option value="0">Desligado</option><option value="1">Ligado</option></select></label><div class="cfg-foot"><button id="bt-legacy">Legado e feitos</button><button id="bt-tut">Rever tutorial</button></div><div class="cfg-foot"><button id="bt-perf">Medir desempenho (10 min)</button><button id="bt-report">Último relatório</button></div><div class="cfg-foot"><button id="fs">${icon('full')}Tela cheia</button><button id="ok">${icon('fechar')}Fechar</button></div>`;
const saveCfg=()=>{try{localStorage['bruma-cfg']=JSON.stringify(cfg)}catch{}};
const syncGfx=()=>{const c=cfg.gfx||{};$('gfx-custom').hidden=quality()!='custom';
 for(const el of p.querySelectorAll('[data-g]'))if(c[el.dataset.g]!==undefined)el.value=c[el.dataset.g]};
p.oninput=e=>{const g=e.target.dataset.g;
 if(g){cfg.gfx={...(cfg.gfx||{}),[g]:+e.target.value};saveCfg();setQuality('custom');return}
 const k=e.target.dataset.k;if(!k)return;cfg[k]=+e.target.value;apply();volume();saveCfg()};
$('q2').value=quality();$('q2').onchange=e=>{setQuality(e.target.value);syncGfx()};syncGfx();
$('qdiag').value=String(cfg.diag?1:0);$('qdiag').onchange=e=>{cfg.diag=+e.target.value;saveCfg();
 const d=document.getElementById('diag');if(d)d.hidden=!cfg.diag};
$('qfp').value=String(cfg.fp?1:0);$('qfp').onchange=e=>{cfg.fp=+e.target.value;try{localStorage['bruma-cfg']=JSON.stringify(cfg)}catch{}};
$('fs').hidden=!document.documentElement.requestFullscreen;
$('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
$('ok').onclick=()=>p.style.display='none';apply()}
export const toggleCfg=()=>{const s=$('cfg').style;s.display=s.display=='block'?'none':'block'};
