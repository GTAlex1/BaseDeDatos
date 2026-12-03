/* Copia de elementos del editor de BD. Las asociaciones se añaden aparte. */
(()=>{
 const MIME='application/x-diagramadb-element';
 const supported=new Set(['ent','rel','attr','rattr','note','tbl','ncell']);
 let clipboard=null,timer;
 const toast=document.createElement('div');
 toast.className='copy-status';toast.setAttribute('role','status');
 document.body.appendChild(toast);
 function say(text){clearTimeout(timer);toast.textContent=text;timer=setTimeout(()=>toast.textContent='',2100)}
 const clean=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\W+/g,'_').toLowerCase();
 function copyName(name,values){
  const taken=new Set(values.map(clean)),base=String(name??'').trim()||'Elemento';
  for(let i=1;;i++){
   const suffix=i===1?' copia':' copia '+i;
   const candidate=base.slice(0,48-suffix.length).replace(/[\uD800-\uDBFF]$/u,'').trimEnd()+suffix;
   if(!taken.has(clean(candidate)))return candidate;
  }
 }
 function shift(value,siblings){
  let x=Number(value.x)||0,y=Number(value.y)||0;
  const r=cv.getBoundingClientRect(),bx=VB.x+r.width/VB.k,by=VB.y+r.height/VB.k;
  if(x+34< VB.x||x+34>bx||y+34< VB.y||y+34>by){const p=spot(0);x=p.x;y=p.y}
  let step=1;
  while(siblings.some(n=>Math.abs(n.x-x-34*step)<8&&Math.abs(n.y-y-34*step)<8))step++;
  value.x=x+34*step;value.y=y+34*step;
  do{value.id=uid()}while(lookupPick('ent',value.id)||lookupPick('rel',value.id)||lookupPick('note',value.id)||lookupPick('tbl',value.id)||lookupPick('arrow',value.id)||lookupPick('card',value.id));
 }
 const snapshot=(k,id,i)=>{const value=lookupPick(k,id,i);return supported.has(k)&&value?{k,id,view:S.tab,value:structuredClone(value)}:null};
 function insert(source){
  if(source.view!==S.tab)return false;
  const {k,id}=source,E=S.er,R=S.rel,value=structuredClone(source.value);let at=NaN,newId=value.id;
  if(['ent','rel','tbl','note'].includes(k)){
   const list=k==='ent'?E.ents:k==='rel'?E.rels:k==='note'?(S.tab==='rel'?(R.notes??=[]):E.notes):R.tabs;
   if(k!=='note')value.name=copyName(value.name,(k==='tbl'?list:E.ents.concat(E.rels)).map(n=>n.name));
   shift(value,list);newId=value.id;
   if(k==='note'&&value.t&&!(S.tab==='rel'?tab(value.t):find('ent',value.t)||find('rel',value.t)))value.t=null;
   if(k==='tbl')value.rows.forEach(row=>row.k=row.k.filter(flag=>flag!=='FK'));
   list.push(value);
  }else if(k==='attr'||k==='rattr'){
   const owner=find(k==='attr'?'ent':'rel',id);if(!owner)return false;
   value.n=copyName(value.n,owner.attrs.map(a=>a.n));
   if(['key','alt','part'].includes(value.k))value.k='attr';
   at=owner.attrs.push(value)-1;newId=id;
  }else if(k==='ncell'){
   const owner=tab(id);if(!owner)return false;
   value.n=copyName(value.n,owner.rows.map(a=>a.n));value.k=value.k.filter(flag=>!['PK','FK','UQ'].includes(flag));
   at=owner.rows.push(value)-1;newId=id;
  }else return false;
  picked={k,id:newId,i:at,value};
  S.sel=['ent','rel','tbl','note'].includes(k)?newId:null;
  draw();say('Elemento duplicado.');return true;
 }
 duplicateMenu=(k,id,i)=>{
  if(!supported.has(k)||!lookupPick(k,id,i))return null;
  return ['Duplicar',()=>{const source=snapshot(k,id,i);if(source)insert(source)},false,{icon:'+'}];
 };
 const allowed=e=>!e.defaultPrevented&&!D&&$('#dlg').style.display!=='flex'&&
  !e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false])');
 document.addEventListener('copy',e=>{
  if(!allowed(e)||!e.clipboardData||!picked||String(getSelection()).trim())return;
  if(lookupPick(picked.k,picked.id,picked.i)!==picked.value)return;
  const source=snapshot(picked.k,picked.id,picked.i);if(!source)return;
  try{
   const token=uid()+uid();
   e.clipboardData.setData(MIME,token);
   clipboard={token,source};e.preventDefault();say('Elemento copiado. Pulsa Ctrl+V para pegarlo.');
  }catch{/* Si no se admite el formato, deja la copia habitual intacta. */}
 });
 document.addEventListener('paste',e=>{
  if(!allowed(e)||!clipboard||!e.clipboardData||e.clipboardData.getData(MIME)!==clipboard.token)return;
  if(insert(clipboard.source))e.preventDefault();
  else say('Pega en la misma vista y, si es un atributo o campo, conserva su elemento original.');
 });
})();
