import a from 'node:assert/strict';
import {createWorld,groundY} from '../js/world.js';
const w=createWorld();let n=0;
for(let x=-790;x<790;x+=2)for(let z=-790;z<790;z+=2){const l=w.level(x,z);if(l<=0||w.depth(x,z)<=0)continue;
for(const[i,j]of[[2,0],[-2,0],[0,2],[0,-2]])if(w.level(x+i,z+j)<-50&&w.H(x+i,z+j)<l-.4){n++;break}}
a.ok(n<6,'água acima da margem: '+n);
a.equal(groundY(x=>x,{x:5,z:0,r:1,kind:'rock'}),4);a.equal(groundY(x=>x*9,{x:0,z:0,r:1,kind:'rock'}),-1.4);
console.log('terreno ok; pontos de água suspensa:',n)
// exploração: todo marco é alcançável a pé a partir do ninho
const G=6,seen=new Set(),q=[[0,-18]],key=(x,z)=>x+','+z;seen.add(key(0,-18));
while(q.length){const[x,z]=q.pop();for(const[i,j]of[[G,0],[-G,0],[0,G],[0,-G]]){const X=x+i,Z=z+j;if(!seen.has(key(X,Z))&&w.passable(X,Z,4.5)){seen.add(key(X,Z));q.push([X,Z])}}}
const {LANDMARKS}=await import('../js/world.js');
const fora=LANDMARKS.filter(m=>![...seen].some(s=>{const[x,z]=s.split(',');return Math.hypot(x-m.x,z-m.z)<60})).map(m=>m.n);
a.deepEqual(fora,[],'marcos inalcançáveis: '+fora);console.log('exploração ok:',seen.size*G*G,'m² caminháveis')
