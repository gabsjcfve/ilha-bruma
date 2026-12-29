// Tela do Legado: linhagem, feitos e o ovo (objetivo de longo prazo).
import {featList,featScore,FEAT_MAX,raised,canLay,isLegend,fillLegacy,SPECIES_COUNT,MAX_BONUS,ELDER} from './legacy.js';
import {SP} from './rules.js';
export function createLegacyUI({onLay}){
const el=document.createElement('div');el.id='legacy';el.setAttribute('role','dialog');el.setAttribute('aria-label','Legado');document.getElementById('hud').appendChild(el);
let get=null;
function render(){const{p,atNest}=get(),ready=canLay(p);fillLegacy(p);const r=raised(p),gen=p.gen||0;
const need=[[p.g>=ELDER,'Virar Ancião ('+Math.floor(Math.min(p.g,ELDER))+'/'+ELDER+'%)'],[(p.qch||0)>=1,'Completar as 7 missões ('+((p.qch||0)>=1?7:p.qs||0)+'/7)'],[atNest,'Estar num ninho']];
el.innerHTML=`<h2>Legado</h2><p><b>Geração ${gen+1}</b>${isLegend(p)?' · <b>Lenda da Ilha</b>':''} · espécies criadas ${r.length}/${SPECIES_COUNT}<br>`+
`Bônus: +${Math.min(gen,MAX_BONUS)*5}% de dano, +${Math.min(gen,MAX_BONUS)*10}% de crescimento</p>`+
`<h3>Pôr um ovo</h3><p>Recomeça como filhote da espécie que você escolher. Feitos e linhagem ficam. Meta: criar as 6 espécies.</p>`+
`<ul>${need.map(([ok,t])=>`<li class="${ok?'ok':''}">${ok?'✓':'○'} ${t}</li>`).join('')}</ul>`+
`<div class="eggs">${SP.map((s,k)=>`<button type="button" data-egg="${k}" ${ready&&atNest?'':'disabled'}>${s.n}${r.includes(k)?' ✓':''}</button>`).join('')}</div>`+
`<h3>Feitos ${featScore(p)}/${FEAT_MAX}</h3>`+featList(p).map(f=>`<div class="feat"><span>${f.n} <small>${f.d}</small></span><em>${f.level==f.max?'completo':Math.min(f.value,f.next)+'/'+f.next}</em><i><b style="width:${Math.min(100,f.value/f.next*100)}%"></b></i></div>`).join('')+
`<button type="button" class="close">Fechar</button>`}
el.onclick=e=>{if(e.target.closest('.close'))return api.close();const b=e.target.closest('[data-egg]');
if(b&&!b.disabled&&confirm('Pôr o ovo e recomeçar como filhote de '+SP[+b.dataset.egg].n+'?')){onLay(+b.dataset.egg);api.close()}};
const api={open(source){get=source;render();el.style.display='block';el.scrollTop=0},close(){el.style.display='none'},
get isOpen(){return el.style.display=='block'}};return api}
