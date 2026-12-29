// Dinossauros novos (espinossauro, pterodáctilo, plesiossauro): integração completa.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SPECIES,CLIPS,clipFor} from '../js/pose.js';
import {SP,modeOf,action,P} from '../js/rules.js';
import {TRAITS} from '../js/ai.js';
import {SPECIES_STYLE} from '../js/palette.js';
import {SPECIES_INFO} from '../js/icons.js';
import {VOICE} from '../js/audio.js';
import {SPECIES_COUNT,isLegend,raised} from '../js/legacy.js';
import {ACTIONS} from '../js/net.js';
import {createWorld} from '../js/world.js';
import {newW,FAUNA,VERSION} from '../js/sim.js';
let n=0;const ok=m=>console.log('ok',++n,m);
assert.equal(SPECIES.length,9);assert.equal(SP.length,9);assert.equal(TRAITS.length,9);
assert.equal(SPECIES_STYLE.length,9);assert.equal(SPECIES_INFO.length,9);assert.equal(VOICE.length,9);
ok('9 espécies em regras, IA, estilo, menu e voz');
// clipes e olhos: FBX sem material de olho modelado (LightIris/Black removidos)
// e sem bola preta por codigo em nenhuma especie (pedido do Gabriel 29/12/2026)
const modelsSrc=readFileSync(new URL('../js/models.js',import.meta.url),'utf8');
assert.ok(!modelsSrc.includes('addEyes')&&!modelsSrc.includes('bruma-eye'),'models.js sem olho por codigo');
for(const k of[6,7,8]){
  const b=readFileSync(new URL(`../models/${SPECIES[k]}.fbx`,import.meta.url)).toString('latin1');
  for(const c of CLIPS)assert.ok(b.includes(`_${c}`),SPECIES[k]+' sem '+c);
  assert.ok(!b.includes('LightIris'),SPECIES[k]+' ainda tem olho modelado');
}
ok('clipes Idle/Walk/Run/Attack/Death/Jump, sem olhos modelados nem por codigo');
// dieta e meio
assert.ok(SP[6].meat&&SP[7].meat&&SP[8].meat);
assert.equal(modeOf(7),'fly');assert.equal(modeOf(8),'swim');assert.equal(modeOf(6),undefined);
ok('três carnívoros; pterodáctilo voa, plesiossauro nada');
// habitats: fauna nova nasce no meio certo
const w=createWorld(20261);let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const W=newW(w,6,rnd);
for(const d of W.a){
  assert.ok(w.passable(d.x,d.z,Math.min(9,SP[d.k].len),modeOf(d.k)),SP[d.k].n+' nasceu preso');
  if(d.k==8)assert.ok(w.depth(d.x,d.z)>.5,'plesiossauro fora da água funda');
}
assert.ok(W.a.some(a=>a.k==6)&&W.a.filter(a=>a.k==7).length==4&&W.a.filter(a=>a.k==8).length==3);
ok('fauna nova nasce em habitat válido (plesiossauro em água funda)');
// movimento por meio: voa sobre água funda, nada nela, terrestre não
const fly={x:78,z:5},swim={x:78,z:20},land={x:78,z:5}; // nadador começa na água (só nada)
for(let i=0;i<300;i++){w.move(fly,fly.x,fly.z+.3,9,'fly');w.move(swim,swim.x,swim.z+.3,9,'swim');w.move(land,land.x,land.z+.3,4.5)}
assert.ok(w.depth(fly.x,fly.z)>1.5||fly.z>90,'voo atravessa água funda');
assert.ok(swim.z>land.z+10,'nado avança onde o terrestre para');
ok('voo e nado atravessam água funda; terrestre continua barrado');
// legado/ovo/protocolo
assert.equal(SPECIES_COUNT,9);
assert.ok(isLegend({...P(6),g:80,anc:[0,1,2,3,4,5,7,8]}));
for(const k of[6,7,8])assert.ok(ACTIONS.includes('egg'+k));
assert.equal(VERSION,13);
ok('legado de 9 espécies, ovos novos no protocolo v10');
// ataque das espécies novas causa dano
for(const k of[6,7,8]){
  const p=P(k);p.x=0;p.z=0;p.r=0;p.g=80;
  const prey={k:1,x:0,z:5,h:100,m:50,act:0,rest:0,run:0,kind:'',ac:0,hurt:0};
  const W2={p:[p,null],a:[prey],b:[]};
  action(W2,p,'atk',{drink:()=>null,bush:[],clear:()=>true,nest:()=>false,ok:()=>true});
  assert.ok(prey.h<100,SP[k].n+' não mordeu');
}
ok('mordida das três espécies novas funciona');
console.log('novos dinos ok —',n,'verificações');
