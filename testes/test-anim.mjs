// Fase 3 (animações): crossfade, passo sem deslizar, curva, pulo e reações (lógica pura).
import assert from 'node:assert/strict';
import {CLIPS,pose,fadeTime,strideScale,bankAngle,jumpDuration,jumpHeight,jumpArc} from '../js/pose.js';
import {SP,P,action} from '../js/rules.js';
import {ACTIONS} from '../js/net.js';
let n=0;const ok=m=>console.log('ok',++n,m);
// Jump entra no contrato de clipes (existe nos 6 FBX)
assert.ok(CLIPS.includes('Jump')&&CLIPS.length==6);ok('Jump no contrato de clipes');
// crossfade por par: ataque/pulo rápidos, parar/morrer suaves, sem corte seco
assert.ok(fadeTime('Idle','Attack')<fadeTime('Walk','Idle'));
assert.ok(fadeTime('Run','Death')>=.45);
assert.ok(fadeTime('Walk','Run')>=.25&&fadeTime('Idle','Walk')>=.25);
assert.equal(fadeTime('Walk','Walk'),0);ok('crossfade por par de estados');
// passo casado: dobra a velocidade -> dobra o timeScale; filhote gira as pernas mais rápido
const walk=strideScale(3,4,'Walk',1),walk2=strideScale(6,4,'Walk',1);
assert.ok(Math.abs(walk2/walk-2)<.01);
assert.ok(strideScale(3,2,'Walk',1)>strideScale(3,8,'Walk',1));
assert.ok(strideScale(12,4,'Run',.8)>strideScale(6,4,'Run',.8));
assert.ok(strideScale(100,2,'Run',1)<=2.4&&strideScale(.1,20,'Walk',2)>=.55);
assert.equal(strideScale(0,4,'Walk',1),1);ok('timeScale do passo pela velocidade/tamanho, com limites');
// curva: inclina contra o giro, mais rápido inclina mais, gigante inclina menos
assert.ok(bankAngle(1,8)<0&&bankAngle(-1,8)>0);
assert.ok(Math.abs(bankAngle(1,12))>Math.abs(bankAngle(1,4)));
assert.ok(Math.abs(bankAngle(1,8,18))<Math.abs(bankAngle(1,8,3)));
assert.equal(bankAngle(0,10),0);assert.ok(Math.abs(bankAngle(9,20))<=.3);ok('inclinação na curva com teto');
// arco do pulo: sai do chão, pico no meio, pousa no zero; maior pula mais alto e demora mais
const d=jumpDuration(4.5);
assert.equal(jumpArc(0,4.5),0);assert.ok(jumpArc(d,4.5)<.01);
assert.ok(Math.abs(jumpArc(d/2,4.5)-jumpHeight(4.5))<.01);
assert.ok(jumpArc(d*.25,4.5)>0&&jumpArc(d*.25,4.5)<jumpHeight(4.5));
assert.ok(jumpDuration(20)>jumpDuration(4.5)&&jumpHeight(20)>jumpHeight(4.5));ok('arco do pulo parabólico');
// pose: pulo vence locomover, dano vence comer, comer/beber/descansar distintos
assert.equal(pose({h:10,jump:.4,jc:2,run:1},true).clip,'Jump');
assert.equal(pose({h:10,jump:.4,jc:2},true).key,2);
assert.equal(pose({h:0,jump:.4},true).clip,'Death');
assert.equal(pose({h:10,hurt:.3,act:1,kind:'eat'},false).fx,'hurt');
assert.equal(pose({h:10,act:1,kind:'eat'},false).fx,'eat');
assert.equal(pose({h:10,act:1,kind:'drink'},false).fx,'drink');
assert.equal(pose({h:10,rest:1},false).fx,'lie');
assert.equal(pose({h:10},true).clip,'Walk');ok('pose do pulo e das reações');
// ação de pulo nas regras: custa fôlego, não repete no ar, contador sincroniza
const env={drink:()=>null,bush:[],clear:()=>true},W={p:[],a:[],b:[]},p=P(0);p.e=50;
action(W,p,'jump',env);
assert.ok(p.jump>0&&p.jc==1&&p.e==44);
const left=p.jump;action(W,p,'jump',env);
assert.equal(p.jump,left);assert.equal(p.jc,1);
p.jump=0;p.e=3;action(W,p,'jump',env);assert.equal(p.jump,0);
assert.ok(ACTIONS.includes('jump'));ok('pulo nas regras e no protocolo');
// save antigo sem jump/jc não quebra a pose
assert.equal(pose({h:10,run:1},true).clip,'Run');ok('estado antigo sem jump continua válido');
console.log('animação ok —',n,'verificações');
