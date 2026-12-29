import a from 'node:assert/strict';
import {waterY} from '../js/world.js';
const n=5,WL=new Float32Array(25).fill(-99);WL[6]=4;WL[8]=2;
a.equal(waterY(WL,n,1,1,2),4);a.equal(waterY(WL,n,2,2,2),-99);a.equal(waterY(WL,n,3,3,2),2);
console.log('água ok')
