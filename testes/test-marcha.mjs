import assert from 'node:assert/strict';
import {trackSpeed,syncPhase,CLIPS,SPECIES} from '../js/pose.js';
import {readFileSync} from 'node:fs';
// alvo a 6 m/s atualizado a cada 5 quadros: velocidade estável
const s={},v=[];let x=0;for(let i=0;i<120;i++){if(i%5==0)x=i/60*6;v.push(trackSpeed(s,x,0,1/60))}
for(const q of v.slice(10))assert.ok(Math.abs(q-6)<1e-6);
for(let i=0;i<20;i++)trackSpeed(s,x,0,1/60);assert.equal(s.v,0);
assert.ok(Math.abs(syncPhase(.9,.2,.4)-.1)<1e-9);
// os seis FBX têm os seis clipes
for(const n of SPECIES){const b=readFileSync(new URL(`../models/${n}.fbx`,import.meta.url)).toString('latin1');
for(const c of CLIPS)assert.ok(b.includes('_'+c),n+' sem '+c)}
// auditoria 1.8.1: polo anatomico estavel e ganho por pata no gait.js
// (o polo tirado do joelho atual virava o joelho dos quadrupedes)
const gait=readFileSync(new URL('../js/gait.js',import.meta.url),'utf8');
assert.ok(gait.includes("l.front?-1:1"),'polo anatomico cotovelo/joelho');
assert.ok(gait.includes('target/Math.max'),'ganho por pata');
assert.ok(gait.includes('!QUAD[k]'),'bipede sem IK desnecessario/plantar so bipede');
console.log('marcha ok');
