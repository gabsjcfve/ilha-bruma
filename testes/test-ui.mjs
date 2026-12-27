// Fase 4: ícones próprios e dados do menu (lógica pura, sem DOM).
import {icon,ICON_NAMES,SPECIES_INFO} from '../js/icons.js';
import {SP} from '../js/rules.js';
let n=0;const ok=(c,m)=>{if(!c)throw Error(m);console.log('ok',++n,m)};
const need=['sair','share','call','map','cfg','rest','use','run','atk','faro','jump','full','inst','solo','criar','entrar','retomar','fechar','vida','fome','sede','energia','folego','cresc','corpo'];
ok(need.every(k=>ICON_NAMES.includes(k)),'todos os ícones de ação/HUD/menu existem');
ok(need.every(k=>icon(k).startsWith('<svg')&&icon(k).includes('viewBox="0 0 24 24"')),'ícone é SVG inline 24x24');
ok(need.every(k=>!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(icon(k))),'nenhum emoji nos ícones');
ok(icon('inexistente').includes('<svg'),'ícone desconhecido não quebra');
ok(SPECIES_INFO.length==6&&SP.length==6,'seis espécies no menu e nas regras');
ok(SPECIES_INFO.every(s=>s.n&&s.dieta&&s.desc&&s.tag),'nome, dieta, descrição e apelido de cada espécie');
ok(SPECIES_INFO.every(s=>[s.vel,s.forca,s.vida].every(v=>v>=1&&v<=5)),'atributos do menu entre 1 e 5');
ok(SPECIES_INFO.filter(s=>s.dieta=='Carnívoro').length==SP.filter(s=>s.meat).length,'dieta do menu bate com as regras');
console.log('interface ok —',n,'verificações');
