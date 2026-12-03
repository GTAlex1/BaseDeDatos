/* Cálculos potencialmente combinatorios fuera del hilo de la interfaz. */
importScripts('normalizacion-core.js'+self.location.search);
function props(U,F,D,withKeys=false){
 const rows=D.map(R=>{
  const I=NZ.info(R,NZ.project(R,F));
  return {nf:I.nf,keys:withKeys?I.ks:undefined};
 });
 return {
  ll:NZ.lossless(U,F,D),pp:NZ.preserved(F,D),
  mn:rows.reduce((n,r)=>Math.min(n,r.nf),3),rows
 };
}
self.onmessage=({data:{U,F,D,mode}})=>{
 try{
  NZ.setBudget(180000);
  const info=NZ.info(U,F);
  const cover=mode==='auto'?NZ.minCover(U,F):null;
  self.postMessage({info,cover});
  if(mode==='auto'){
   const d3=NZ.synth(U,F);
   self.postMessage({d3,p3:props(U,F,d3,true)});
   const db=NZ.bcnf(U,F);
   self.postMessage({db,pb:props(U,F,db,true)});
  }else if(D.length)self.postMessage({checks:props(U,F,D)});
  self.postMessage({done:true});
 }catch(e){
  self.postMessage({done:true,error:e.message==='presupuesto'?'limit':'worker'});
 }
};
