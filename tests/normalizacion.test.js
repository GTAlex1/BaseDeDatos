const assert = require('node:assert/strict');
const { test } = require('node:test');
const NZ = require('../js/normalizacion/normalizacion-core.js');

const canon = keys => keys.map(k=>[...k].sort().join(',')).sort();
function brute(U,F){
 const keys=[];
 for(let m=0;m<2**U.length;m++){
  const X=U.filter((_,i)=>m&(1<<i));
  if(NZ.closure(X,F).size===U.length&&X.every(x=>NZ.closure(X.filter(a=>a!==x),F).size<U.length))keys.push(X);
 }
 return keys;
}
test('La poda devuelve las mismas claves que la búsqueda exhaustiva',()=>{
 let seed=1234567;
 const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/2**32*n)};
 const U=['A','B','C','D','E','F'];
 for(let i=0;i<100;i++){
  const F=Array.from({length:8},()=>[U.filter(()=>rnd(3)===0),[U[rnd(U.length)]]]);
  assert.deepEqual(canon(NZ.keysOf(U,F)),canon(brute(U,F)),JSON.stringify(F));
 }
});
test('Analiza un alquiler de 15 atributos y comprueba su descomposición',()=>{
 const U=['codAlquiler','fRecogida','fDevolucion','dniCliente','nomCliente','carnets','matricula','modelo','marca','plazas','precioDia','codOficinaRecogida','ciudadRecogida','codOficinaDevolucion','ciudadDevolucion'];
 const F=[
  [['codAlquiler'],['fRecogida','fDevolucion','dniCliente','matricula','codOficinaRecogida','codOficinaDevolucion']],
  [['dniCliente'],['nomCliente','carnets']],[['matricula'],['modelo']],
  [['modelo'],['marca','plazas','precioDia']],[['codOficinaRecogida'],['ciudadRecogida']],[['codOficinaDevolucion'],['ciudadDevolucion']]
 ];
 assert.deepEqual(NZ.keysOf(U,F),[['codAlquiler']]);
 assert.equal(NZ.info(U,F).nf,1);
 for(const D of [NZ.synth(U,F),NZ.bcnf(U,F)]){
  assert.ok(NZ.lossless(U,F,D));
  assert.ok(D.every(R=>NZ.nfOf(R,F)>=2));
 }
});
test('No se truncan las relaciones que superan los 31 atributos',()=>{
 const U=Array.from({length:40},(_,i)=>'A'+i),F=[[[U[0]],U.slice(1)]];
 assert.deepEqual(NZ.keysOf(U,F),[[U[0]]]);
 assert.deepEqual(NZ.bcnf(U,F),[U]);
 assert.equal(NZ.nfOf(U,F),3);
});


 test('dependencias: identifica las líneas inválidas, ignora las vacías y admite ambas flechas',()=>{
  const parsed=NZ.parseDependencies('A -> B\r\n\r\nA => C\r\nA, B → C\r\n -> C\r\nA -> \r\nA -> B -> C\r\nA B\r\nA => B -> C\r\n, -> B\r\nA-->B');
  assert.deepEqual(parsed,{F:[[['A'],['B']],[['A','B'],['C']]],invalid:[3,5,6,7,8,9,10,11]});
  assert.deepEqual(NZ.parseDependencies('  \n\t'),{F:[],invalid:[]});
 });
