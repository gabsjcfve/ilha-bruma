export const SPECIES=['Velociraptor','Parasaurolophus','Triceratops','Trex','Stegosaurus','Apatosaurus'];
export const CLIPS=['Idle','Walk','Run','Attack','Death'];
export const clipFor=(names,s)=>names.find(n=>n.endsWith('_'+s));
// clip = animação do pacote; fx = efeito feito por código
export function pose(e,moving){
if(e.h<=0)return{clip:'Death',once:true};
if(e.act>0&&e.kind=='atk')return{clip:'Attack',once:true,key:e.ac};
const fx=e.hurt>0?'hurt':e.act>0&&(e.kind=='eat'||e.kind=='drink')?'bow':e.rest?'lie':'';
return{clip:moving&&!e.rest?(e.run?'Run':'Walk'):'Idle',fx}}
