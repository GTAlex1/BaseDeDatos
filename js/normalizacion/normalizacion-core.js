/* Normalización: algoritmos puros (sin DOM). */
const NZ=(()=>{
 const sp=s=>String(s).split(/[,\s]+/).map(x=>x.trim()).filter(Boolean);
 // Devuelve todas las líneas con un error de sintaxis para no calcular con dependencias incompletas.
 const parseDependencies=(text)=>{
  const F=[],invalid=[];
  String(text).split(/\r?\n/).forEach((line,i)=>{
   if(!line.trim())return;
   const sides=line.split(/(?<!-)->|→/);
   if(sides.length!==2||sides.some(s=>/[<>=⇒↔]/.test(s))){invalid.push(i+1);return}
   const [L,R]=sides.map(sp);
   if(!L.length||!R.length){invalid.push(i+1);return}
   F.push([L,R]);
  });
  return {F,invalid};
 };
 let budget=Infinity;
 const setBudget=n=>{budget=n};
 const tick=()=>{if(--budget<0)throw new Error('presupuesto')};
 function* subsets(R,n=R.length,picked=[]){
  if(!n){if(picked.length)yield [...picked].reverse();return}
  yield* subsets(R,n-1,picked);
  picked.push(R[n-1]);yield* subsets(R,n-1,picked);picked.pop();
 }
 const closure=(X,F)=>{tick();const c=new Set(X);let ch=true;while(ch){ch=false;for(const[l,r]of F)if(l.every(a=>c.has(a)))r.forEach(a=>{if(!c.has(a)){c.add(a);ch=true}})}return c};
 const csteps=(X,F)=>{const c=new Set(X),st=[];let ch=true;while(ch){ch=false;for(const[l,r]of F)if(l.every(a=>c.has(a))&&r.some(a=>!c.has(a))){const add=r.filter(a=>!c.has(a));add.forEach(a=>c.add(a));st.push([l,add]);ch=true}}return{c:[...c],st}};
 const sing=F=>F.flatMap(([l,r])=>r.map(a=>[l,[a]]));
 const keysOf=(U,F)=>{
  // Los atributos que ningún determinante produce son obligatorios.
  const produced=new Set(),determinants=new Set();
  for(const [l,r] of F)for(const a of r)if(!l.includes(a)){produced.add(a);l.forEach(x=>determinants.add(x))}
  const required=U.filter(a=>!produced.has(a)),base=closure(required,F);
  if(U.every(a=>base.has(a)))return [required];
  // Un atributo que solo aparece a la derecha no puede ayudar a obtener los demás.
  const candidates=U.filter(a=>!base.has(a)&&determinants.has(a)),keys=[],parts=[];
  const covers=C=>U.every(a=>C.has(a));
  for(let size=1;size<=candidates.length;size++){
   const visit=(i,remaining,C)=>{
    tick();
    if(parts.some(k=>k.every(a=>chosen.has(a))))return;
    if(!remaining){
     if(covers(C)){if(keys.length>=1500)throw new Error('presupuesto');const k=[...chosen];parts.push(k);keys.push(U.filter(a=>k.includes(a)))}
     return;
    }
    for(let j=i;j<=candidates.length-remaining;j++){
     const a=candidates[j];if(C.has(a))continue;
     chosen.add(a);visit(j+1,remaining-1,closure(chosen,F));chosen.delete(a);
    }
   };
   const chosen=new Set(required);visit(0,size,base);
  }
  return keys;
 };
 /* nf: 0=1FN, 1=2FN, 2=3FN, 3=FNBC */
 const info=(U,F)=>{const ks=keysOf(U,F),prime=new Set(ks.flat()),part=[],tr=[],bc=[];
  sing(F).filter(([l,[a]])=>!l.includes(a)).forEach(([l,[a]])=>{
   if(closure(l,F).size<U.length){bc.push([l,a]);if(!prime.has(a))tr.push([l,a])}
   if(!prime.has(a)&&ks.some(k=>l.length<k.length&&l.every(x=>k.includes(x))))part.push([l,a])});
  return{ks,prime,part,tr,bc,nf:part.length?0:tr.length?1:bc.length?2:3}};
 const minCover=(U,F)=>{let G=sing(F).filter(([l,[a]])=>!l.includes(a));
  G=G.map(([l,r])=>{let L=[...l];for(const b of [...L]){if(L.length>1){const L2=L.filter(x=>x!=b);if(closure(L2,G).has(r[0]))L=L2}}return[L,r]});
  const seen=new Set();G=G.filter(([l,r])=>{const k=[...l].sort()+'>'+r;if(seen.has(k))return false;seen.add(k);return true});
  for(let i=G.length-1;i>=0;i--){const H=G.filter((_,j)=>j!=i);if(closure(G[i][0],H).has(G[i][1][0]))G=H}
  return G};
 const synth=(U,F)=>{const m=new Map();minCover(U,F).forEach(([l,[a]])=>{const k=[...l].sort().join(',');if(!m.has(k))m.set(k,new Set(l));m.get(k).add(a)});
  let R=[...m.values()].map(s=>U.filter(x=>s.has(x)));const ks=keysOf(U,F);
  if(!R.some(r=>ks.some(k=>k.every(x=>r.includes(x)))))R.push(ks[0]);
  return R.filter((r,i)=>!R.some((s,j)=>j!=i&&r.every(x=>s.includes(x))&&(s.length>r.length||j<i)))};
 const bcnf=(U,F,R=U)=>{
  const attrs=new Set(R);
  const split=X=>{
   const C=[...closure(X,F)].filter(a=>attrs.has(a));
   return C.length>X.length&&C.length<R.length?[
    R.filter(a=>C.includes(a)),R.filter(a=>!C.includes(a)||X.includes(a))
   ]:null;
  };
  let parts;
  for(const [l] of F)if(l.every(a=>attrs.has(a))&&(parts=split(l)))break;
  // Para una proyección puede haber dependencias inducidas que no estaban explícitas.
  if(!parts&&R!==U)for(const X of subsets(R))if(X.length<R.length&&(parts=split(X)))break;
  return parts?parts.flatMap(r=>bcnf(U,F,r)):[R];
 };
 const project=(R,F)=>{
  const attrs=new Set(R);
  if(F.every(([l,r])=>l.every(a=>attrs.has(a))&&r.every(a=>attrs.has(a))))return F;
  const result=[];
  for(const X of subsets(R)){
   const Y=[...closure(X,F)].filter(a=>attrs.has(a)&&!X.includes(a));
   if(Y.length)result.push([X,Y]);
   if(result.length>=24000)throw new Error('presupuesto');
  }
  return result;
 };
 const nfOf=(R,F)=>info(R,project(R,F)).nf;
 const lossless=(U,F,D)=>{const T=D.map((r,i)=>U.map((a,j)=>r.includes(a)?'a'+j:'b'+i+'_'+j));let ch=true;
  while(ch){ch=false;for(const[l,r]of sing(F)){const L=l.map(a=>U.indexOf(a)),y=U.indexOf(r[0]);
   for(let i=0;i<T.length;i++)for(let k=i+1;k<T.length;k++){tick();if(L.every(c=>T[i][c]==T[k][c])&&T[i][y]!=T[k][y]){
    const v=T[i][y][0]=='a'?T[i][y]:T[k][y],o=T[i][y]==v?T[k][y]:T[i][y];T.forEach(t=>{if(t[y]==o)t[y]=v});ch=true}}}}
  return T.some(t=>t.every((c,j)=>c=='a'+j))};
 const preserved=(F,D)=>sing(F).every(([l,[a]])=>{const Z=new Set(l);let ch=true;
  while(ch){ch=false;for(const R of D){closure([...Z].filter(x=>R.includes(x)),F).forEach(x=>{if(R.includes(x)&&!Z.has(x)){Z.add(x);ch=true}})}}
  return Z.has(a)});
 return{setBudget,sp,parseDependencies,closure,csteps,sing,keysOf,info,minCover,synth,bcnf,project,nfOf,lossless,preserved}})();
if(typeof module!=='undefined')module.exports=NZ;
