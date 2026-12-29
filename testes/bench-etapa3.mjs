// Benchmark Etapa 3: geracao do mundo + custo da simulacao (IA inclusa).
// Uso: node testes/bench-etapa3.mjs [pasta-do-jogo]  (padrao: esta copia)
// Rodar na copia antiga e na nova, mesmos numeros de passos/seed.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||new URL('..',import.meta.url).pathname);
const {createWorld,SEED}=await import(pathToFileURL(root+'/js/world.js'));
const {newW,sim}=await import(pathToFileURL(root+'/js/sim.js'));
let t0=performance.now();const world=createWorld(SEED);
const genMs=performance.now()-t0;
const W=newW(world,0);
// aquecimento + medida: 1800 passos de 1/30 (60 s de jogo)
for(let i=0;i<120;i++)sim(W,world,1/30,true,()=>.42);
t0=performance.now();
for(let i=0;i<1800;i++)sim(W,world,1/30,true,()=>.42);
const simMs=performance.now()-t0;
console.log(JSON.stringify({root,genMs:+genMs.toFixed(1),
 simTotalMs:+simMs.toFixed(1),simPerStepMs:+(simMs/1800).toFixed(3),
 animals:W.a.length},null,1));
