// Fase 3 + melhorias-2 item 4 (animações): crossfade, passada medida por
// espécie, marcha por velocidade, curva/declive, pulo, impacto e reações.
import assert from 'node:assert/strict';
import {CLIPS,pose,fadeTime,strideScale,strideFactor,STRIDE,gaitFor,bankAngle,jumpDuration,jumpHeight,jumpArc,jumpPhase,jumpSquash,hitstopFor,recoilFor,liftScaleFor} from '../js/pose.js';
import {SP,P,action,moveProfile} from '../js/rules.js';
import {ACTIONS} from '../js/net.js';
let n=0;const ok=m=>console.log('ok',++n,m);
// Jump entra no contrato de clipes (existe nos 6 FBX)
assert.ok(CLIPS.includes('Jump')&&CLIPS.length==6);ok('Jump no contrato de clipes');
// crossfade por par: ataque/pulo rápidos, parar/morrer suaves, sem corte seco
assert.ok(fadeTime('Idle','Attack')<fadeTime('Walk','Idle'));
assert.ok(fadeTime('Run','Death')>=.45);
assert.ok(fadeTime('Walk','Run')>=.25&&fadeTime('Idle','Walk')>=.25);
assert.equal(fadeTime('Walk','Walk'),0);
// pares novos: parar correndo derrapa mais devagar que parar andando;
// sair do pulo/ataque é mais rápido que entrar no repouso; morrer é o teto
assert.ok(fadeTime('Run','Idle')>fadeTime('Walk','Idle'));
assert.ok(fadeTime('Jump','Run')<fadeTime('Walk','Idle'));
assert.ok(fadeTime('Attack','Walk')<fadeTime('Idle','Walk'));
assert.ok(fadeTime('Idle','Death')>=fadeTime('Run','Idle'));ok('crossfade por par de estados');
// passo casado: dobra a velocidade -> dobra o timeScale; filhote gira as pernas mais rápido
const walk=strideScale(3,4,'Walk',1),walk2=strideScale(6,4,'Walk',1);
assert.ok(Math.abs(walk2/walk-2)<.01);
assert.ok(strideScale(3,2,'Walk',1)>strideScale(3,8,'Walk',1));
assert.ok(strideScale(12,4,'Run',.8)>strideScale(6,4,'Run',.8));
assert.ok(strideScale(100,2,'Run',1)<=3.2&&strideScale(.1,20,'Walk',2)>=.5);
assert.equal(strideScale(0,4,'Walk',1),1);ok('timeScale do passo pela velocidade/tamanho, com limites');
// passada medida nos FBX (item 4): distância/ciclo adulta por espécie,
// dentro de 5% do medido; apato anda pouco por ciclo p/ o tamanho, trex corre longe
const measured=[[4.12,3.48],[3.52,5.85],[4.37,5.46],[6.79,11.20],[4.26,5.33],[7.17,8.62],[3.51,7.41],[4.5,6.3],[4.5,6.5]]; // novos: autoral dos clipes criados
SP.forEach((sp,k)=>{assert.ok(Math.abs(strideFactor(k,'Walk')*sp.len-measured[k][0])<measured[k][0]*.05,sp.n+' Walk');
assert.ok(Math.abs(strideFactor(k,'Run')*sp.len-measured[k][1])<measured[k][1]*.05,sp.n+' Run')});
assert.equal(STRIDE.length,9);assert.ok(strideFactor(5,'Walk')<strideFactor(0,'Walk'));
assert.ok(strideFactor(3,'Run')>strideFactor(5,'Run'));ok('passada por espécie confere com a medição dos FBX');
// sem deslizar nas velocidades reais do jogo: timeScale × velocidade autoral
// = velocidade do corpo (animal andando/correndo e jogador adulto)
const clipDur=[[2.417,.542],[1.167,.542],[2.917,.792],[1.375,.917],[2.917,.792],[5.208,1.458],[2,.708],[1,.708],[1,.708]];
const aiSpeed=[[3,10],[2.5,8],[2,7],[2.5,9.5],[1.8,5.5],[1.5,4],[2.4,8.5],[4,11],[3,8]];
SP.forEach((sp,k)=>{for(const[clip,i]of[['Walk',0],['Run',1]]){
const v=aiSpeed[k][i],ts=strideScale(v,sp.len,clip,clipDur[k][i],k);
const footSpeed=ts*strideFactor(k,clip)*sp.len/clipDur[k][i];
assert.ok(Math.abs(footSpeed-v)/v<.02,`${sp.n} ${clip} pé ${footSpeed.toFixed(2)} vs corpo ${v}`)}});
ok('pé casa com o corpo nas velocidades da IA (sem deslizar)');
// marcha pela velocidade: animal andando fica no Walk, correndo vai p/ Run;
// jogador filhote (rápido p/ o tamanho) usa Run mesmo sem a bandeira correr
SP.forEach((sp,k)=>{assert.equal(gaitFor(aiSpeed[k][0],sp.len,k,clipDur[k][0],'Walk'),'Walk',sp.n+' andando');
assert.equal(gaitFor(aiSpeed[k][1],sp.len,k,clipDur[k][0],'Walk',1),'Run',sp.n+' correndo')});
assert.equal(gaitFor(6.3,4.5*.42,0,2.417,'Walk'),'Run'); // raptor filhote andando no jogo
assert.equal(gaitFor(1,4.5*.42,0,2.417,'Walk'),'Walk'); // joystick leve
// histerese: na fronteira mantém a marcha atual, sem oscilar
const auth=7*strideFactor(1,'Walk')/1.167;
assert.equal(gaitFor(auth*1.9,7,1,1.167,'Run'),'Run');
assert.equal(gaitFor(auth*1.9,7,1,1.167,'Walk'),'Walk');ok('marcha pela velocidade real, com histerese');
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
assert.ok(jumpDuration(20)>jumpDuration(4.5)&&jumpHeight(20)>jumpHeight(4.5));// arranque/pouso suaves: no primeiro décimo sobe menos que a parábola antiga
assert.ok(jumpArc(d*.9,4.5)<4*.1*.9*jumpHeight(4.5));
assert.ok(jumpArc(d*.1,4.5)<4*.9*.1*jumpHeight(4.5));
assert.equal(jumpPhase(d,4.5),0);assert.equal(jumpPhase(0,4.5),1);
assert.ok(jumpSquash(.07)<.95&&jumpSquash(.5)==1&&jumpSquash(.94)<.96);
assert.equal(jumpSquash(0),1);assert.equal(jumpSquash(1),1);ok('arco do pulo com antecipação e pouso');
// impacto: hitstop curto e só quando acerta; recuo maior no pequeno
assert.equal(hitstopFor(5,false),0);
assert.ok(hitstopFor(2,true)>=.05&&hitstopFor(20,true)<=.1);
assert.ok(hitstopFor(11,true)>hitstopFor(2,true));
assert.ok(recoilFor(2)>recoilFor(11)&&recoilFor(20)>=.035);ok('hitstop e recuo por tamanho');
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
// 2.0: custo do pulo por massa da especie/estagio (era 6 fixo)
assert.ok(p.jump>0&&p.jc==1&&p.e==50-moveProfile(0,0).jumpCost);
const left=p.jump;action(W,p,'jump',env);
assert.equal(p.jump,left);assert.equal(p.jc,1);
p.jump=0;p.e=3;action(W,p,'jump',env);assert.equal(p.jump,0);
assert.ok(ACTIONS.includes('jump'));ok('pulo nas regras e no protocolo');
// save antigo sem jump/jc não quebra a pose
assert.equal(pose({h:10,run:1},true).clip,'Run');ok('estado antigo sem jump continua válido');
// elevacao anti-penetracao: Idle/Ataque nao levantam o corpo inteiro
// (pes flutuavam), locomocao/morte/pulo mantem integral
assert.ok(liftScaleFor('Idle')<1&&liftScaleFor('Attack')<1);
assert.equal(liftScaleFor('Walk'),1);assert.equal(liftScaleFor('Run'),1);
assert.equal(liftScaleFor('Death'),1);assert.equal(liftScaleFor('Jump'),1);ok('elevacao por clipe sem pe flutuando');
console.log('animação ok —',n,'verificações');
