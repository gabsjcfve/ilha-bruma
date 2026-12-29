// Fase 4: ícones próprios e dados do menu (lógica pura, sem DOM).
// Melhorias-2 item 5: invariantes da interface (menu/HUD) nos arquivos.
import {readFileSync} from 'node:fs';
import {icon,ICON_NAMES,SPECIES_INFO} from '../js/icons.js';
import {SP} from '../js/rules.js';
let n=0;const ok=(c,m)=>{if(!c)throw Error(m);console.log('ok',++n,m)};
const need=['sair','share','call','map','cfg','rest','use','run','atk','faro','jump','full','inst','solo','criar','entrar','retomar','fechar','vida','fome','sede','energia','folego','cresc','corpo'];
ok(need.every(k=>ICON_NAMES.includes(k)),'todos os ícones de ação/HUD/menu existem');
ok(need.every(k=>icon(k).startsWith('<svg')&&icon(k).includes('viewBox="0 0 24 24"')),'ícone é SVG inline 24x24');
ok(need.every(k=>!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(icon(k))),'nenhum emoji nos ícones');
ok(icon('inexistente').includes('<svg'),'ícone desconhecido não quebra');
ok(SPECIES_INFO.length==9&&SP.length==9,'nove espécies no menu e nas regras');
ok(SPECIES_INFO.every(s=>s.n&&s.dieta&&s.desc&&s.tag),'nome, dieta, descrição e apelido de cada espécie');
ok(SPECIES_INFO.every(s=>[s.vel,s.forca,s.vida].every(v=>v>=1&&v<=5)),'atributos do menu entre 1 e 5');
ok(SPECIES_INFO.filter(s=>s.dieta=='Carnívoro').length==SP.filter(s=>s.meat).length,'dieta do menu bate com as regras');
const ler=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=ler('index.html'),css=ler('css/ui.css'),ui=ler('js/ui.js'),game=ler('js/game.js');
ok(html.includes('viewport-fit=cover'),'viewport cobre o notch (viewport-fit=cover)');
ok(/<button id="quest"[^>]*aria-expanded="false"/.test(html),'objetivo é botão expansível (aria-expanded)');
ok(css.includes('[hidden]{display:none!important}'),'hidden vence display dos botões (Retomar/Instalar)');
ok(['--sat','--sab','--sal','--sar'].every(v=>css.includes(`env(safe-area-inset` )&&css.includes(v)),'áreas seguras definidas e usadas');
ok(css.includes('min-height:44px'),'alvo de toque mínimo de 44px');
ok(css.includes('100dvh'),'menu usa altura dinâmica (barra do navegador não empurra)');
ok(/@media\(orientation:portrait\)/.test(css)&&/@media\(orientation:landscape\) and \(max-height:560px\)/.test(css),'layouts próprios de retrato e paisagem');
ok(/#quest \.q-main\{-webkit-line-clamp:1\}/.test(css),'objetivo compacto em 1 linha com reticências (1.11.1)');
ok(/#quest small\{[^}]*-webkit-line-clamp:1/.test(css),'evento em 1 linha com reticências');
ok(css.includes('#quest.open .q-main'),'tocar expande objetivo/evento por completo');
ok(ui.includes("quest.classList.toggle('open')")&&ui.includes('aria-expanded'),'toque alterna expansão do objetivo');
ok(game.includes('el.title=full')&&game.includes("setAttribute('aria-label',full"),'texto completo do objetivo no title/aria-label');
ok(game.includes("classList.toggle('trunc'"),'setinha só aparece quando o texto cortou');
ok(game.includes('st-title')&&game.includes('!solo?'),'painel resumido: título claro e sala só no multiplayer');
ok(css.includes('#panel{')&&css.includes('pointer-events:none'),'painel não bloqueia arrastar a câmera');
ok(ui.includes('d.title=s.desc'),'descrição da espécie completa acessível (title)');
// tarefa 5: painel compacto expansível, resto só ao mudar/baixar, sem cortes
ok(/<button id="panel-more"[^>]*aria-expanded="false"/.test(html),'painel tem setinha de expandir (aria-expanded)');
ok(ui.includes("p.classList.toggle('open')")&&css.includes('#panel.open #panel-more'),'toque expande/recolhe o painel');
ok(css.includes('#panel-more{')&&css.includes('width:44px;height:44px'),'setinha é alvo de toque de 44px');
ok(game.includes('const showExtra=aberto;'),'detalhe do painel só expandido no toque, sem flash automático (1.11.1)');
ok(game.includes("['vida','Vida'")&&game.includes("['fome','Fome'")&&game.includes("['sede','Sede'")&&game.includes("['energia','Energia'"),'vida, fome, sede e energia sempre visíveis em barras finas');
ok(html.includes('id="notice"')&&html.includes('id="bottom"'),'aviso único e faixa inferior única no DOM (1.11.1)');
ok(game.includes('mostraPrompt')&&game.includes('fh?.catchable||terrWarn||foundT<=0'),'prioridade do aviso: peixe ao alcance > territorio > toast > cardume (etapa5)');
ok(!game.includes('Cardume por perto! Chegue perto'),'toast de cardume duplicado removido');
ok(html.includes('id="bt-more"')&&html.includes('id="bt-sec"'),'secundários agrupados no menu Mais');
ok(ui.includes('btSec.hidden')&&ui.includes('fechaMais'),'menu Mais abre/fecha e fecha ao escolher');
ok(css.includes('#quest:not(.open) .q-ev:not(.urgent){display:none}'),'evento não urgente só no objetivo expandido');
ok(!css.includes('#bt .lbl{max-width:100%;overflow:hidden'),'rótulo de botão sem reticências (Comer/Beber inteiro)');
ok(ui.includes("'Comer<br>Beber'"),'Comer/Beber em duas linhas, sem corte');
ok(!/#bars \.mini label\{[^}]*overflow:hidden/.test(css),'mini sem corte (p/ Jovem inteiro)');
ok(game.includes('--panelh')&&css.includes('var(--panelh'),'aviso retrato abaixo do painel, sem sobrepor');
// tarefa 6: identidade de bruma — silhuetas SVG + faixas de nevoa no menu,
// titulo claro com contraste >= 4,5:1 sobre o topo escuro do fundo
ok(/<svg class="menu-art" aria-hidden="true"/.test(html),'silhuetas de selva em SVG inline decorativo');
ok(css.includes('#menu::before')&&css.includes('bruma-deriva'),'faixas de névoa em camadas derivando');
ok(css.includes('prefers-reduced-motion'),'névoa respeita movimento reduzido');
const lum=h=>{const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)
 .map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const contraste=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
// pior caso atras do titulo: o tom mais claro do topo do gradiente (#123b33)
ok(contraste('f4f7e8','123b33')>=4.5&&contraste('bfe3c0','123b33')>=4.5&&contraste('d7e6cf','123b33')>=4.5,
 'título, Bruma e subtítulo com contraste >= 4,5:1 no pior fundo');
ok(css.includes('.brand{')&&css.includes('color:#f4f7e8')&&css.includes('.brand h1 span{color:#bfe3c0}'),
 'cores do título são as medidas no contraste');
const atmo=ler('js/atmosphere.js');
ok(atmo.includes('Math.abs(W.time-.285)/.115)*.72'),'bruma da manhã reforçada (pico e janela)');
ok(atmo.includes('mist.material.opacity=Math.min(.2,.08+dawn*.09+mood.thick*.07+lakeMist*.07)')&&atmo.includes('lakeMistAt(W.time)*mood.mist'),'camadas baixas de bruma acompanham amanhecer, bioma e lago (etapa4)');
// tarefa 7: mapa útil desde o começo — zoom no explorado, contorno apagado
// sem bioma, marco só depois de descoberto, escala em metros
const mapa=ler('js/map.js');
ok(mapa.includes('targetView')&&mapa.includes('clamp(Math.max(x1-x0,z1-z0)*1.35,420,HALF*2)'),
 'mapa dá zoom na área explorada (janela mínima 420 m, máxima a ilha)');
ok(mapa.includes("o.fillStyle='rgba(168,205,175,.13)'")&&!mapa.includes('COL[world.biome(x,z)];o.'),
 'contorno da ilha é vulto apagado, sem cor de bioma');
ok(mapa.includes('if(found.has(l.n))'),'marco só aparece depois de descoberto');
ok(mapa.includes("esc+' m'")&&mapa.includes('grade de 100 m'),'mapa tem barra de escala e grade de distância');
console.log('interface ok —',n,'verificações');
