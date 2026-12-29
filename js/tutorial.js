// Tutorial do primeiro minuto: andar, beber, comer e atacar. Cada passo só
// avança quando o jogador faz a ação de verdade (lida do estado do jogo).
import {SP} from './rules.js';
export const WALK_GOAL=8,STEPS=['walk','drink','eat','atk'];
export const newTutorial=()=>({i:0,walked:0,x:null,z:null,ac:null});
// devolve o passo concluído neste quadro (ou null)
export function stepTutorial(t,p,pos){const step=STEPS[t.i];if(!step||p.h<=0)return null;let ok=false;
if(step=='walk'){if(t.x!==null){const d=Math.hypot(pos.x-t.x,pos.z-t.z);if(d<5)t.walked+=d}t.x=pos.x;t.z=pos.z;ok=t.walked>=WALK_GOAL}
if(step=='drink')ok=p.kind=='drink'&&p.act>0;
if(step=='eat')ok=p.kind=='eat'&&p.act>0;
if(step=='atk'){const ac=p.ac||0;if(t.ac===null)t.ac=ac;ok=ac>t.ac}
if(!ok)return null;t.i++;return step}
export const tutorialDone=t=>t.i>=STEPS.length;
export function tutorialText(step,k,touch=true){const meat=SP[k].meat,use=touch?'Comer/Beber':'Comer/Beber (tecla E)';
return{walk:['Andar',(touch?'Arraste o círculo à esquerda. Arraste a tela para girar a câmera.':'Use W A S D. Arraste o mouse para girar a câmera.')+(k==7?' Segure Subir para voar e Descer para pousar.':k==8?' Segure Descer para mergulhar e Subir para voltar.':'')],
drink:['Beber','Vá até a beira da água doce e toque em '+use+'.'],
eat:['Comer',k==8?'Nade até um cardume e toque em Atacar para pescar um peixe — ou coma uma carcaça com '+use+'.':k==6?'Ataque um peixe nos rios e lagos para pescar — ou coma uma carcaça com '+use+'.':meat?'Chegue perto da carcaça e toque em '+use+'.':'Encoste num arbusto com frutas e toque em '+use+'.'],
atk:['Atacar','Toque em Atacar'+(touch?'':' (tecla F)')+'. O anel no botão mostra a recarga.']}[step]}
export const HIGHLIGHT={walk:'#joy',drink:'[data-a=use]',eat:'[data-a=use]',atk:'[data-a=atk]'};
