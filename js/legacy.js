// Objetivo de longo prazo, sem DOM: feitos com níveis e a linhagem.
// Depois de completar a cadeia de 7 missões e virar Ancião, o jogador põe um
// ovo num ninho e recomeça como filhote (de qualquer espécie), levando feitos
// e um bônus pequeno. Meta final: criar as 6 espécies até Ancião.
// Campos novos no jogador (gen, anc, rec) são opcionais: save antigo vale.
import {LANDMARKS} from './world.js';
export const PLACES=[...LANDMARKS.filter(l=>l.n!='Clareira do Ninho'),
{n:'Arco de Pedra',x:10,z:-35},{n:'Cristais do Lago',x:66,z:42}];
export const ELDER=75,MAX_BONUS=5,SPECIES_COUNT=6,NEST_RANGE=14;
export const fillLegacy=p=>{p.gen??=0;p.anc??=[];p.rec??={};
for(const k of['eat','kill','night','nest','alpha'])p.rec[k]??=0;p.rec.places??=[];return p};
export const damageBonus=p=>1+.05*Math.min(p.gen||0,MAX_BONUS);
export const growthBonus=p=>1+.1*Math.min(p.gen||0,MAX_BONUS);
// espécies já levadas até Ancião nesta linhagem (conta a atual se já chegou)
export const raised=p=>[...new Set([...(p.anc||[]),...(p.g>=ELDER?[p.k]:[])])];
export const isLegend=p=>raised(p).length>=SPECIES_COUNT;
export const canLay=p=>!!p&&p.h>0&&p.g>=ELDER&&(p.qch||0)>=1;
export const FEATS=[
{id:'places',n:'Cartógrafo',d:'Lugares da ilha visitados',tiers:[4,9,PLACES.length],val:p=>p.rec.places.length},
{id:'eat',n:'Barriga cheia',d:'Porções comidas',tiers:[10,50,150],val:p=>p.rec.eat},
{id:'kill',n:'Força bruta',d:'Animais derrubados',tiers:[3,15,50],val:p=>p.rec.kill},
{id:'night',n:'Coruja da ilha',d:'Noites sobrevividas',tiers:[2,7,20],val:p=>p.rec.night},
{id:'nest',n:'Guardião',d:'Ninhos defendidos',tiers:[1,3,8],val:p=>p.rec.nest},
{id:'alpha',n:'Acima do alfa',d:'Predadores alfa derrubados',tiers:[1,3,6],val:p=>p.rec.alpha},
{id:'line',n:'Linhagem da ilha',d:'Espécies levadas a Ancião',tiers:[1,3,SPECIES_COUNT],val:p=>raised(p).length}];
export function featList(p){fillLegacy(p);return FEATS.map(f=>{const v=f.val(p),level=f.tiers.filter(t=>v>=t).length;
return{id:f.id,n:f.n,d:f.d,value:v,level,max:f.tiers.length,next:f.tiers[Math.min(level,f.tiers.length-1)]}})}
export const featScore=p=>featList(p).reduce((s,f)=>s+f.level,0);
export const FEAT_MAX=FEATS.reduce((s,f)=>s+f.tiers.length,0);
// lugares e noites contam sozinhos, a cada tick do anfitrião
export function trackLegacy(p,time){fillLegacy(p);
for(const l of PLACES)if(!p.rec.places.includes(l.n)&&Math.hypot(p.x-l.x,p.z-l.z)<38)p.rec.places.push(l.n);
if(time<.23||time>.77)p.nsaw=1;
else if(p.nsaw&&time>=.27&&time<.45){p.nsaw=0;p.rec.night++}}
